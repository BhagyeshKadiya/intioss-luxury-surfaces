"""
Genuine AI Semantic Surface Detection Provider (Phase 02 + Phase 03 Multi-Point Refinement).
Uses Apache-2.0 licensed IDEA-Research/grounding-dino-tiny + facebook/sam2.1-hiera-tiny.
Never downloads or loads non-commercial checkpoints.
"""

from __future__ import annotations

import base64
from dataclasses import dataclass
import hashlib
import io
import os
import threading
import time
from typing import Any

import cv2
import numpy as np
from PIL import Image, ImageOps

from app.core.config import Settings
from app.core.errors import CVServiceError, ErrorCode
from app.core.logging import configure_logging
from app.schemas.surfaces import (
    BoundingBox,
    DetectedSurfaceContract,
    EngineMetadata,
    ImageBounds,
    NormalizedPoint,
    Phase04GeometryInputContract,
    SurfaceDetectionResponse,
    SurfaceDiagnostics,
)
from app.services.segmentation.scene_context import classify_scene_context
from app.services.segmentation.mask_utils import (
    BoundedDetectionCache,
    CachedDetectionResult,
    CachedSurfaceArtifact,
    PrivateMaskAssetStore,
    compute_interior_selection_point,
    compute_mask_bbox,
    detect_transparent_glass_uncertainty,
    encode_mask_png_base64,
    refine_mask_edges_conservative,
    resolve_duplicate_surfaces,
    sample_negative_points,
    sample_positive_points,
    score_candidate_mask,
    subtract_protected_masks,
)
from app.services.segmentation.taxonomy import (
    APPLICATION_RULES,
    map_raw_label_to_taxonomy,
    normalize_use_case_key,
)

logger = configure_logging()

APPROVED_COMMERCIAL_MODELS = frozenset(
    {
        "IDEA-Research/grounding-dino-tiny",
        "facebook/sam2.1-hiera-tiny",
    }
)


@dataclass
class ProviderStatus:
    packages_installed: bool
    commercially_approved: bool
    weights_cached: bool
    model_initialized: bool
    inference_tested: bool
    detector_model_id: str
    segmentation_model_id: str
    device: str
    last_error: str | None = None


class GroundedSam2SegmentationProvider:
    """
    Singleton lazy-loaded semantic surface detection provider.
    Phase 03 upgrades:
    - Image embedding reuse via Sam2Model.get_image_embeddings()
    - Adaptive multi-point SAM 2.1 refinement (max 2 rounds, positive tonal/spatial + negative protected points)
    - Multi-factor heuristic candidate ranking (beyond raw SAM IoU)
    - Duplicate surface resolution & exclusive pixel ownership
    - Project-isolated bounded LRU+TTL cache (never leaks maskAssetId across projects)
    - In-flight deduplication for concurrent identical requests
    """

    def __init__(self) -> None:
        self._init_lock = threading.Lock()
        self._infer_lock = threading.Lock()
        self._inflight_lock = threading.Lock()
        self._inflight_events: dict[str, threading.Event] = {}
        self._detector_processor: Any = None
        self._detector_model: Any = None
        self._sam_processor: Any = None
        self._sam_model: Any = None
        self._initialized = False
        self._inference_tested = False
        self._last_error: str | None = None
        self._mask_store = PrivateMaskAssetStore(ttl_seconds=1800, max_entries=256)
        self._cache = BoundedDetectionCache(max_entries=32, ttl_seconds=1800)

    def configure_cache(self, max_entries: int, ttl_seconds: int) -> None:
        self._mask_store = PrivateMaskAssetStore(
            ttl_seconds=ttl_seconds, max_entries=max(max_entries * 8, 64)
        )
        self._cache = BoundedDetectionCache(
            max_entries=max_entries, ttl_seconds=ttl_seconds
        )

    def _check_packages(self) -> bool:
        try:
            import torch  # noqa: F401
            import transformers  # noqa: F401
            import safetensors  # noqa: F401

            return True
        except ImportError:
            return False

    def get_status(self, settings: Settings) -> ProviderStatus:
        installed = self._check_packages()
        approved = (
            settings.detector_model_id in APPROVED_COMMERCIAL_MODELS
            and settings.segmentation_model_id in APPROVED_COMMERCIAL_MODELS
        )
        cache_dir = settings.segmentation_cache_dir.strip()
        has_disk_cache = bool(
            cache_dir
            and os.path.isdir(cache_dir)
            and any(name.startswith("models--") for name in os.listdir(cache_dir))
        )
        return ProviderStatus(
            packages_installed=installed,
            commercially_approved=approved,
            weights_cached=self._initialized or has_disk_cache,
            model_initialized=self._initialized,
            inference_tested=self._inference_tested,
            detector_model_id=settings.detector_model_id,
            segmentation_model_id=settings.segmentation_model_id,
            device=settings.segmentation_device,
            last_error=self._last_error,
        )

    def load_model(self, settings: Settings) -> None:
        if self._initialized:
            return

        with self._init_lock:
            if self._initialized:
                return

            if (
                settings.detector_model_id not in APPROVED_COMMERCIAL_MODELS
                or settings.segmentation_model_id not in APPROVED_COMMERCIAL_MODELS
            ):
                raise CVServiceError(
                    ErrorCode.MODEL_LICENSE_NOT_APPROVED,
                    "Configured segmentation checkpoint is not in the commercially approved Apache-2.0 register.",
                    status_code=403,
                )

            if not self._check_packages():
                raise CVServiceError(
                    ErrorCode.MODEL_NOT_CONFIGURED,
                    "PyTorch / Transformers inference dependencies are not installed.",
                    status_code=503,
                )

            try:
                import torch
                from transformers import (
                    AutoModelForZeroShotObjectDetection,
                    AutoProcessor,
                    Sam2Model,
                    Sam2Processor,
                )

                torch.set_num_threads(max(1, min(settings.cpu_threads, os.cpu_count() or 4)))
                cache_dir = settings.segmentation_cache_dir.strip() or None

                self._detector_processor = AutoProcessor.from_pretrained(
                    settings.detector_model_id,
                    cache_dir=cache_dir,
                    trust_remote_code=False,
                )
                self._detector_model = AutoModelForZeroShotObjectDetection.from_pretrained(
                    settings.detector_model_id,
                    cache_dir=cache_dir,
                    trust_remote_code=False,
                )
                self._detector_model.to(settings.segmentation_device)
                self._detector_model.eval()

                self._sam_processor = Sam2Processor.from_pretrained(
                    settings.segmentation_model_id,
                    cache_dir=cache_dir,
                    trust_remote_code=False,
                )
                self._sam_model = Sam2Model.from_pretrained(
                    settings.segmentation_model_id,
                    cache_dir=cache_dir,
                    trust_remote_code=False,
                )
                self._sam_model.to(settings.segmentation_device)
                self._sam_model.eval()

                self._initialized = True
                self._last_error = None
            except CVServiceError:
                raise
            except Exception as exc:
                self._last_error = type(exc).__name__
                raise CVServiceError(
                    ErrorCode.MODEL_LOAD_FAILED,
                    f"Failed to initialize segmentation models ({type(exc).__name__}).",
                    status_code=503,
                )

    def release_resources(self) -> None:
        with self._init_lock:
            self._detector_model = None
            self._detector_processor = None
            self._sam_model = None
            self._sam_processor = None
            self._initialized = False

    def _materialize_response(
        self,
        cached: CachedDetectionResult,
        request_id: str,
        project_id: str,
        image_id: str,
        image_version: int,
        cache_hit: bool,
        elapsed_ms: int,
        include_diagnostics: bool = False,
        detector_boxes: list[dict[str, float | str]] | None = None,
        initial_mask_b64: str | None = None,
        refined_mask_b64: str | None = None,
    ) -> SurfaceDetectionResponse:
        """
        Builds a project-scoped SurfaceDetectionResponse from project-agnostic cached data,
        minting fresh PrivateMaskAssetStore IDs for the requesting projectId.
        """
        surfaces: list[DetectedSurfaceContract] = []
        for art in cached.surfaces:
            fresh_asset_id = self._mask_store.put(project_id, art.mask_png_bytes)
            png_b64 = base64.b64encode(art.mask_png_bytes).decode("ascii")
            bx, by, bw, bh = art.bbox
            sx, sy = art.selection_point
            surfaces.append(
                DetectedSurfaceContract(
                    surfaceId=art.surface_id,
                    surfaceType=art.surface_type,
                    rawLabel=art.raw_label,
                    maskAssetId=fresh_asset_id,
                    maskPngBase64=png_b64,
                    imageDimensions=ImageBounds(width=cached.width, height=cached.height),
                    boundingBox=BoundingBox(x=bx, y=by, width=bw, height=bh),
                    areaPixels=art.area_pixels,
                    areaRatio=art.area_ratio,
                    detectionMethod=art.detection_method,
                    modelId=art.model_id,
                    modelVersion=art.model_version,
                    confidence=art.confidence,
                    samIou=art.sam_iou,
                    heuristicQualityScore=art.heuristic_quality_score,
                    refinementRounds=art.refinement_rounds,
                    refinementStatus=art.refinement_status,
                    positivePointsCount=art.positive_points_count,
                    negativePointsCount=art.negative_points_count,
                    selectionPoint=NormalizedPoint(x=sx, y=sy),
                    protectedRegionsSubtracted=art.protected_regions_subtracted,
                    acceptanceStatus=art.acceptance_status,  # type: ignore[arg-type]
                    rejectionReason=art.rejection_reason,
                    sceneContextValid=art.scene_context_valid,
                    completenessIndicator=art.completeness_indicator,
                )
            )

        accepted_ids = [s.surfaceId for s in surfaces if s.acceptanceStatus == "accepted"]
        p04_contract = Phase04GeometryInputContract(acceptedSurfaceIds=accepted_ids)

        diagnostics = None
        if include_diagnostics:
            diagnostics = SurfaceDiagnostics(
                positivePoints=[NormalizedPoint(x=px, y=py) for px, py in cached.positive_points],
                negativePoints=[NormalizedPoint(x=px, y=py) for px, py in cached.negative_points],
                detectorBoxes=detector_boxes or [],
                initialMaskPngBase64=initial_mask_b64,
                refinedMaskPngBase64=refined_mask_b64,
                transparentGlassOverlap=cached.transparent_glass_overlap,
            )

        return SurfaceDetectionResponse(
            requestId=request_id,
            status=cached.status,  # type: ignore[arg-type]
            projectId=project_id,
            imageId=image_id,
            imageVersion=image_version,
            useCase=cached.use_case,
            engine=EngineMetadata(
                provider=cached.provider,
                detectorModel=cached.detector_model,
                segmentationModel=cached.segmentation_model,
                device=cached.device,
                modelVersion=cached.model_version,
                license=cached.license,
                cacheHit=cache_hit,
            ),
            image=ImageBounds(width=cached.width, height=cached.height),
            surfaces=surfaces,
            protectedMaskPngBase64=cached.protected_mask_png_base64,
            warnings=cached.warnings,
            customerMessage=cached.customer_message,
            processingTimeMs=elapsed_ms,
            stageTimingsMs=cached.stage_timings_ms,
            sceneContext=cached.scene_context,
            phase04GeometryContract=p04_contract,
            diagnostics=diagnostics,
        )

    def _run_sam_point_refinement(
        self,
        image_embeddings: Any,
        original_sizes: Any,
        box_xyxy: list[float],
        pos_points: list[tuple[int, int]],
        neg_points: list[tuple[int, int]],
        device: str,
    ) -> tuple[list[np.ndarray], list[float]]:
        """Runs SAM 2.1 mask decoder with reused image_embeddings and box + point prompts."""
        all_pts = [[float(px), float(py)] for px, py in pos_points] + [
            [float(px), float(py)] for px, py in neg_points
        ]
        all_lbls = [1] * len(pos_points) + [0] * len(neg_points)
        if not all_pts:
            return ([], [])

        prompt_inputs = self._sam_processor(
            input_boxes=[[box_xyxy]],
            input_points=[[all_pts]],
            input_labels=[[all_lbls]],
            original_sizes=original_sizes,
            return_tensors="pt",
        ).to(device)

        outputs = self._sam_model(
            image_embeddings=image_embeddings,
            input_boxes=prompt_inputs["input_boxes"],
            input_points=prompt_inputs["input_points"],
            input_labels=prompt_inputs["input_labels"],
            multimask_output=True,
        )
        post_masks = self._sam_processor.post_process_masks(
            outputs.pred_masks.cpu(),
            original_sizes,
        )[0]
        ious = outputs.iou_scores.cpu().numpy()[0, 0]
        masks = [(post_masks[0, k].numpy() > 0).astype(np.uint8) * 255 for k in range(post_masks.shape[1])]
        return (masks, [float(v) for v in ious])

    def detect_surfaces(
        self,
        raw_bytes: bytes,
        settings: Settings,
        request_id: str,
        project_id: str,
        image_id: str,
        image_version: int,
        use_case: str,
        requested_surface_types: list[str] | None = None,
        enable_refinement: bool = True,
        include_diagnostics: bool = False,
    ) -> SurfaceDetectionResponse:
        t0 = time.perf_counter()
        self.load_model(settings)

        norm_use_case = normalize_use_case_key(use_case)
        rule = APPLICATION_RULES[norm_use_case]
        req_types = tuple(sorted(requested_surface_types or list(rule.allowed_targets)))

        with Image.open(io.BytesIO(raw_bytes)) as src_img:
            exif = src_img.getexif()
            orientation_tag = exif.get(274, 1) if exif else 1
            normalized = ImageOps.exif_transpose(src_img)
            if normalized.mode != "RGB":
                normalized = normalized.convert("RGB")
            orig_w, orig_h = normalized.size

        img_hash = hashlib.sha256(raw_bytes).hexdigest()
        mode_tag = settings.refinement_version if enable_refinement else "p02-baseline"
        cache_key = (
            f"{img_hash}:{orientation_tag}:{norm_use_case}:{','.join(req_types)}:"
            f"{settings.detector_model_id}:{settings.segmentation_model_id}:"
            f"{settings.detector_threshold}:{settings.detector_text_threshold}:"
            f"{settings.prompt_config_version}:{settings.preprocessing_version}:"
            f"{mode_tag}:{settings.postprocessing_version}"
        )

        cached = self._cache.get(cache_key)
        if cached is not None:
            return self._materialize_response(
                cached=cached,
                request_id=request_id,
                project_id=project_id,
                image_id=image_id,
                image_version=image_version,
                cache_hit=True,
                elapsed_ms=int((time.perf_counter() - t0) * 1000),
                include_diagnostics=include_diagnostics,
            )

        # In-flight deduplication: if another thread is computing this exact cache_key, wait
        wait_event: threading.Event | None = None
        is_owner = False
        with self._inflight_lock:
            existing_event = self._inflight_events.get(cache_key)
            if existing_event is not None:
                wait_event = existing_event
            else:
                wait_event = threading.Event()
                self._inflight_events[cache_key] = wait_event
                is_owner = True

        if not is_owner:
            wait_event.wait(timeout=120.0)
            cached_after = self._cache.get(cache_key)
            if cached_after is not None:
                return self._materialize_response(
                    cached=cached_after,
                    request_id=request_id,
                    project_id=project_id,
                    image_id=image_id,
                    image_version=image_version,
                    cache_hit=True,
                    elapsed_ms=int((time.perf_counter() - t0) * 1000),
                    include_diagnostics=include_diagnostics,
                )

        # Aspect-ratio-preserving resize (max 1024px long edge for CPU latency)
        max_edge = 1024
        long_edge = max(orig_w, orig_h)
        if long_edge > max_edge:
            scale = max_edge / long_edge
            infer_w = max(64, round(orig_w * scale))
            infer_h = max(64, round(orig_h * scale))
            infer_img = normalized.resize((infer_w, infer_h), Image.Resampling.LANCZOS)
        else:
            infer_w, infer_h = orig_w, orig_h
            infer_img = normalized

        infer_gray = cv2.cvtColor(np.array(infer_img), cv2.COLOR_RGB2GRAY)

        try:
            import torch

            prompt_text = ". ".join(rule.detector_prompts) + "."
            stage_timings: dict[str, int] = {}

            with self._infer_lock, torch.inference_mode():
                # Stage 1: Grounding DINO detection
                t_dino0 = time.perf_counter()
                det_inputs = self._detector_processor(
                    images=infer_img,
                    text=prompt_text,
                    return_tensors="pt",
                ).to(settings.segmentation_device)
                det_outputs = self._detector_model(**det_inputs)
                det_results = self._detector_processor.post_process_grounded_object_detection(
                    det_outputs,
                    det_inputs.input_ids,
                    threshold=settings.detector_threshold,
                    text_threshold=settings.detector_text_threshold,
                    target_sizes=[(infer_h, infer_w)],
                )[0]
                stage_timings["groundingDinoMs"] = round((time.perf_counter() - t_dino0) * 1000)

                boxes = det_results["boxes"].cpu().numpy()
                scores = det_results["scores"].cpu().numpy()
                labels = det_results.get("text_labels") or det_results.get("labels") or []

                detector_box_logs: list[dict[str, float | str]] = [
                    {
                        "label": str(labels[i]),
                        "taxonomy": map_raw_label_to_taxonomy(str(labels[i])),
                        "score": round(float(scores[i]), 4),
                        "x0": round(float(boxes[i][0]) / infer_w, 4),
                        "y0": round(float(boxes[i][1]) / infer_h, 4),
                        "x1": round(float(boxes[i][2]) / infer_w, 4),
                        "y1": round(float(boxes[i][3]) / infer_h, 4),
                    }
                    for i in range(len(boxes))
                ]

                if len(boxes) == 0:
                    self._inference_tested = True
                    empty_payload = CachedDetectionResult(
                        status="no_surface_detected",
                        use_case=norm_use_case,
                        width=orig_w,
                        height=orig_h,
                        provider=settings.segmentation_provider,
                        detector_model=settings.detector_model_id,
                        segmentation_model=settings.segmentation_model_id,
                        device=settings.segmentation_device,
                        model_version="2.1-hiera-tiny",
                        license="Apache-2.0",
                        surfaces=[],
                        protected_mask_png_base64=None,
                        warnings=["NO_DETECTION_BOXES"],
                        customer_message="We couldn't reliably identify the selected surface. Please try another photograph or choose a different application.",
                        stage_timings_ms=stage_timings,
                        expires_at=time.time() + settings.cache_ttl_seconds,
                        scene_context="unsupported_or_ambiguous",
                    )
                    self._cache.put(cache_key, empty_payload)
                    return self._materialize_response(
                        cached=empty_payload,
                        request_id=request_id,
                        project_id=project_id,
                        image_id=image_id,
                        image_version=image_version,
                        cache_hit=False,
                        elapsed_ms=int((time.perf_counter() - t0) * 1000),
                        include_diagnostics=include_diagnostics,
                        detector_boxes=detector_box_logs,
                    )

                # Phase 03.1 Architectural Scene-Context Validation
                det_taxonomies = [map_raw_label_to_taxonomy(str(lbl)) for lbl in labels]
                scene_ctx = classify_scene_context(
                    detected_taxonomies=det_taxonomies,
                    raw_labels=[str(lbl) for lbl in labels],
                    scores=[float(s) for s in scores],
                    use_case=norm_use_case,
                )
                if enable_refinement and not scene_ctx.is_valid_for_use_case:
                    self._inference_tested = True
                    rejected_payload = CachedDetectionResult(
                        status="no_surface_detected",
                        use_case=norm_use_case,
                        width=orig_w,
                        height=orig_h,
                        provider=settings.segmentation_provider,
                        detector_model=settings.detector_model_id,
                        segmentation_model=settings.segmentation_model_id,
                        device=settings.segmentation_device,
                        model_version="2.1-hiera-tiny",
                        license="Apache-2.0",
                        surfaces=[],
                        protected_mask_png_base64=None,
                        warnings=[scene_ctx.rejection_reason or "INVALID_SCENE_CONTEXT"],
                        customer_message=(
                            f"This photograph appears to be '{scene_ctx.context.replace('_', ' ')}' "
                            f"and does not match the selected '{norm_use_case}' application."
                        ),
                        stage_timings_ms=stage_timings,
                        expires_at=time.time() + settings.cache_ttl_seconds,
                        scene_context=scene_ctx.context,
                    )
                    self._cache.put(cache_key, rejected_payload)
                    return self._materialize_response(
                        cached=rejected_payload,
                        request_id=request_id,
                        project_id=project_id,
                        image_id=image_id,
                        image_version=image_version,
                        cache_hit=False,
                        elapsed_ms=int((time.perf_counter() - t0) * 1000),
                        include_diagnostics=include_diagnostics,
                        detector_boxes=detector_box_logs,
                    )

                # Stage 2: SAM 2.1 Image Encoding (once per image!)
                t_enc0 = time.perf_counter()
                img_inputs = self._sam_processor(images=infer_img, return_tensors="pt").to(
                    settings.segmentation_device
                )
                image_embeddings = self._sam_model.get_image_embeddings(img_inputs["pixel_values"])
                stage_timings["samEncodeMs"] = round((time.perf_counter() - t_enc0) * 1000)

                # Stage 3: Initial Box Prompt Decoding
                t_dec0 = time.perf_counter()
                box_inputs = self._sam_processor(
                    input_boxes=[boxes.tolist()],
                    original_sizes=img_inputs["original_sizes"],
                    return_tensors="pt",
                ).to(settings.segmentation_device)
                sam_outputs = self._sam_model(
                    image_embeddings=image_embeddings,
                    input_boxes=box_inputs["input_boxes"],
                    multimask_output=True,
                )
                sam_masks = self._sam_processor.post_process_masks(
                    sam_outputs.pred_masks.cpu(),
                    img_inputs["original_sizes"],
                )[0]
                iou_scores = sam_outputs.iou_scores.cpu().numpy()[0]
                stage_timings["samDecodeMs"] = round((time.perf_counter() - t_dec0) * 1000)

                # Separate protected foreground objects first (in infer resolution for fast refinement)
                protected_infer = np.zeros((infer_h, infer_w), dtype=np.uint8)
                glass_infer = np.zeros((infer_h, infer_w), dtype=np.uint8)
                protected_labels_found: set[str] = set()
                target_items: list[dict[str, Any]] = []

                for idx, raw_lbl in enumerate(labels):
                    tax_label = map_raw_label_to_taxonomy(str(raw_lbl))
                    det_conf = float(scores[idx])
                    num_cands = sam_masks.shape[1]

                    if tax_label in rule.protected_classes:
                        best_k = int(np.argmax(iou_scores[idx])) if iou_scores.ndim > 1 else 0
                        m_inf = (sam_masks[idx, best_k].numpy() > 0).astype(np.uint8) * 255
                        # For transparent glass check, track glass separately
                        if tax_label == "glass":
                            glass_infer = np.maximum(glass_infer, m_inf)
                            # In bathroom shower scenes, transparent glass shouldn't blindly wipe out valid floor
                            if not rule.enable_transparent_glass_check:
                                protected_infer = np.maximum(protected_infer, m_inf)
                                protected_labels_found.add(tax_label)
                        else:
                            protected_infer = np.maximum(protected_infer, m_inf)
                            protected_labels_found.add(tax_label)
                    elif tax_label in rule.allowed_targets and (
                        not requested_surface_types or tax_label in req_types
                    ):
                        cands_for_box: list[tuple[np.ndarray, float]] = [
                            (
                                (sam_masks[idx, k].numpy() > 0).astype(np.uint8) * 255,
                                float(iou_scores[idx, k]) if iou_scores.ndim > 1 else float(iou_scores[idx]),
                            )
                            for k in range(num_cands)
                        ]
                        target_items.append(
                            {
                                "idx": idx,
                                "tax_label": tax_label,
                                "raw_label": str(raw_lbl),
                                "det_conf": det_conf,
                                "box": boxes[idx].tolist(),
                                "cands": cands_for_box,
                            }
                        )

                # Semantic-gated exterior grass / lawn / landscaping protection guard
                # Only runs in genuine exterior contexts (never indoor rooms with window greenery)
                # so indoor green marble, green tile, or green painted concrete floors are never excluded.
                if rule.use_case_id in ("flooring", "exterior-flooring"):
                    is_exterior_scene = scene_ctx.context in (
                        "building_exterior",
                        "open_terrace",
                        "outdoor_architectural_space",
                    )
                    has_indoor_furniture = bool(
                        {"rug", "bed"} & protected_labels_found
                    )
                    has_outdoor_semantics = bool(
                        {"sky", "tree", "grass", "exterior_wall", "water"} & protected_labels_found
                    )
                    if is_exterior_scene and not has_indoor_furniture and has_outdoor_semantics:
                        infer_rgb = np.array(infer_img, dtype=np.uint8)
                        hsv = cv2.cvtColor(infer_rgb, cv2.COLOR_RGB2HSV)
                        h_ch, s_ch, v_ch = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
                        r_ch = infer_rgb[:, :, 0].astype(np.int16)
                        g_ch = infer_rgb[:, :, 1].astype(np.int16)
                        b_ch = infer_rgb[:, :, 2].astype(np.int16)
                        green_veg = (
                            (h_ch >= 22)
                            & (h_ch <= 88)
                            & (s_ch >= 32)
                            & (v_ch >= 28)
                            & ((g_ch - r_ch) >= -4)
                            & ((g_ch - b_ch) >= 8)
                        ).astype(np.uint8) * 255
                        if int((green_veg > 0).sum()) >= int(0.005 * infer_h * infer_w):
                            k_veg = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
                            green_veg = cv2.morphologyEx(green_veg, cv2.MORPH_CLOSE, k_veg)
                            green_veg = cv2.dilate(
                                green_veg,
                                cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)),
                                iterations=1,
                            )
                            protected_infer = np.maximum(protected_infer, green_veg)
                            protected_labels_found.add("grass")

                # Stage 4: Multi-Candidate Evaluation & Adaptive Multi-Point Refinement
                t_ref0 = time.perf_counter()
                diag_pos_norm: list[tuple[float, float]] = []
                diag_neg_norm: list[tuple[float, float]] = []
                diag_initial_infer = np.zeros((infer_h, infer_w), dtype=np.uint8)
                diag_refined_infer = np.zeros((infer_h, infer_w), dtype=np.uint8)
                refined_candidates: list[dict[str, Any]] = []

                for item in target_items:
                    # Pick best initial candidate via heuristic multi-factor score (not raw SAM IoU alone)
                    best_mask = item["cands"][0][0]
                    best_iou = item["cands"][0][1]
                    best_q, best_details = score_candidate_mask(
                        best_mask, best_iou, item["det_conf"], protected_infer, rule.min_area_ratio
                    )
                    if not enable_refinement:
                        # Preserved Phase 02 baseline behavior: highest SAM IoU
                        k_p2 = int(np.argmax([c[1] for c in item["cands"]]))
                        best_mask, best_iou = item["cands"][k_p2]
                        best_q, best_details = score_candidate_mask(
                            best_mask, best_iou, item["det_conf"], protected_infer, rule.min_area_ratio
                        )
                    else:
                        for cand_m, cand_iou in item["cands"]:
                            q, dets = score_candidate_mask(
                                cand_m, cand_iou, item["det_conf"], protected_infer, rule.min_area_ratio
                            )
                            if q > best_q:
                                best_mask, best_iou, best_q, best_details = cand_m, cand_iou, q, dets

                    diag_initial_infer = np.maximum(diag_initial_infer, best_mask)
                    ref_rounds = 0
                    ref_status = "initial"
                    pos_count = 0
                    neg_count = 0

                    # Adaptive refinement trigger
                    needs_refine = enable_refinement and (
                        best_q < 0.78
                        or best_details["protectedOverlap"] > 0.03
                        or (item["tax_label"] == "wall" and best_details["areaRatio"] < 0.42)
                        or (norm_use_case == "bathroom" and best_details["areaRatio"] < 0.16)
                    )

                    if needs_refine and settings.max_refinement_rounds > 0:
                        for r_idx in range(settings.max_refinement_rounds):
                            pos_pts = sample_positive_points(
                                best_mask,
                                tuple(item["box"]),
                                protected_mask=protected_infer,
                                image_gray=infer_gray,
                                complementary_masks=[c[0] for c in item["cands"]],
                                max_points=6,
                            )
                            neg_pts = sample_negative_points(
                                protected_infer,
                                tuple(item["box"]),
                                max_points=6,
                            )
                            if not pos_pts:
                                break
                            ref_rounds += 1
                            pos_count = len(pos_pts)
                            neg_count = len(neg_pts)
                            if r_idx == 0:
                                diag_pos_norm.extend(
                                    (round(px / infer_w, 4), round(py / infer_h, 4))
                                    for px, py in pos_pts
                                )
                                diag_neg_norm.extend(
                                    (round(px / infer_w, 4), round(py / infer_h, 4))
                                    for px, py in neg_pts
                                )

                            ref_masks, ref_ious = self._run_sam_point_refinement(
                                image_embeddings=image_embeddings,
                                original_sizes=img_inputs["original_sizes"],
                                box_xyxy=item["box"],
                                pos_points=pos_pts,
                                neg_points=neg_pts,
                                device=settings.segmentation_device,
                            )
                            improved = False
                            for rm, riou in zip(ref_masks, ref_ious):
                                rq, rdets = score_candidate_mask(
                                    rm, riou, item["det_conf"], protected_infer, rule.min_area_ratio
                                )
                                if rq > best_q + 0.005:
                                    best_mask, best_iou, best_q, best_details = rm, riou, rq, rdets
                                    improved = True
                            if improved:
                                ref_status = f"refined_round_{ref_rounds}"
                            else:
                                # Failed refinement never replaces a better initial mask
                                if ref_status == "initial":
                                    ref_status = "retained_initial"
                                break

                    diag_refined_infer = np.maximum(diag_refined_infer, best_mask)
                    refined_candidates.append(
                        {
                            "surface_type": item["tax_label"],
                            "raw_label": item["raw_label"],
                            "det_conf": item["det_conf"],
                            "sam_iou": best_iou,
                            "quality_score": best_q,
                            "mask": best_mask,
                            "refinement_rounds": ref_rounds,
                            "refinement_status": ref_status,
                            "pos_count": pos_count,
                            "neg_count": neg_count,
                        }
                    )

                stage_timings["refinementMs"] = round((time.perf_counter() - t_ref0) * 1000)

                # Stage 5: Conservative Edge Refinement, Duplicate Resolution & Upsampling
                t_post0 = time.perf_counter()
                if enable_refinement:
                    for rc in refined_candidates:
                        rc["mask"] = refine_mask_edges_conservative(
                            rc["mask"],
                            protected_infer,
                            min_component_ratio=0.0025 if rule.allow_disconnected_components else 0.01,
                        )
                    resolved_infer = resolve_duplicate_surfaces(refined_candidates, iou_threshold=0.55)
                else:
                    resolved_infer = refined_candidates

                # Upsample protected mask & target masks cleanly back to original image dimensions
                def _upsample(m_inf: np.ndarray) -> np.ndarray:
                    if (infer_w, infer_h) == (orig_w, orig_h):
                        return m_inf
                    return np.array(
                        Image.fromarray(m_inf, mode="L").resize(
                            (orig_w, orig_h), Image.Resampling.NEAREST
                        )
                    )

                protected_orig = _upsample(protected_infer)
                glass_orig = _upsample(glass_infer)
                total_pixels = orig_w * orig_h
                transparent_glass_overlap = False
                warnings: list[str] = []
                surface_artifacts: list[CachedSurfaceArtifact] = []

                for s_idx, item in enumerate(resolved_infer):
                    orig_mask = subtract_protected_masks(_upsample(item["mask"]), protected_orig)
                    area_px = int((orig_mask > 0).sum())
                    area_ratio = area_px / max(1, total_pixels)
                    if area_ratio < rule.min_area_ratio:
                        continue

                    if rule.enable_transparent_glass_check and detect_transparent_glass_uncertainty(
                        orig_mask, glass_orig
                    ):
                        transparent_glass_overlap = True
                        if "TRANSPARENT_GLASS_REGION" not in warnings:
                            warnings.append("TRANSPARENT_GLASS_REGION")

                    bx, by, bw, bh = compute_mask_bbox(orig_mask)
                    sel_x, sel_y = compute_interior_selection_point(orig_mask)
                    png_b64 = encode_mask_png_base64(orig_mask)
                    png_bytes = base64.b64decode(png_b64)

                    det_c = round(item["det_conf"], 4)
                    q_s = round(item["quality_score"], 4)
                    comp_ind = round(min(1.0, area_ratio / 0.35), 4)
                    if det_c < rule.min_confidence_accept:
                        acc_status = "rejected"
                        rej_reason = "LOW_DETECTOR_CONFIDENCE"
                    elif q_s < rule.min_quality_score_accept or (
                        rule.enable_transparent_glass_check
                        and detect_transparent_glass_uncertainty(orig_mask, glass_orig)
                    ):
                        acc_status = "needs_review"
                        rej_reason = "LOW_QUALITY_OR_TRANSPARENT_GLASS"
                    else:
                        acc_status = "accepted"
                        rej_reason = None

                    if acc_status == "rejected":
                        continue

                    surface_artifacts.append(
                        CachedSurfaceArtifact(
                            surface_id=f"surf-{item['surface_type']}-{s_idx + 1}",
                            surface_type=item["surface_type"],
                            raw_label=item["raw_label"],
                            mask_png_bytes=png_bytes,
                            bbox=(bx, by, bw, bh),
                            area_pixels=area_px,
                            area_ratio=round(area_ratio, 4),
                            detection_method=(
                                "grounding-dino-tiny+sam2.1-hiera-tiny+multipoint-p03.1"
                                if enable_refinement
                                else "grounding-dino-tiny+sam2.1-hiera-tiny"
                            ),
                            model_id=f"{settings.detector_model_id}+{settings.segmentation_model_id}",
                            model_version="2.1-hiera-tiny",
                            confidence=det_c,
                            sam_iou=round(item["sam_iou"], 4),
                            heuristic_quality_score=q_s,
                            refinement_rounds=item["refinement_rounds"],
                            refinement_status=item["refinement_status"],
                            positive_points_count=item["pos_count"],
                            negative_points_count=item["neg_count"],
                            selection_point=(sel_x, sel_y),
                            protected_regions_subtracted=sorted(protected_labels_found),
                            acceptance_status=acc_status,
                            rejection_reason=rej_reason,
                            scene_context_valid=scene_ctx.is_valid_for_use_case,
                            completeness_indicator=comp_ind,
                        )
                    )

                stage_timings["postprocessMs"] = round((time.perf_counter() - t_post0) * 1000)
                self._inference_tested = True

                # Confidence & explicit rejection status
                if not surface_artifacts:
                    status = "no_surface_detected"
                    cust_msg = "We couldn't reliably identify the selected surface. Please try another photograph or choose a different application."
                else:
                    max_conf = max(a.confidence for a in surface_artifacts)
                    min_q = min(a.heuristic_quality_score or 0.0 for a in surface_artifacts)
                    if max_conf < rule.min_confidence_accept:
                        status = "low_confidence"
                        warnings.append("LOW_DETECTOR_CONFIDENCE")
                        cust_msg = "Surface detection confidence is low for this image. Please try another photograph."
                    elif min_q < rule.min_quality_score_accept or transparent_glass_overlap:
                        status = "needs_review"
                        cust_msg = None
                    else:
                        status = "completed"
                        cust_msg = None

                prot_b64 = (
                    encode_mask_png_base64(protected_orig)
                    if int((protected_orig > 0).sum()) > 0
                    else None
                )
                init_b64 = (
                    encode_mask_png_base64(_upsample(diag_initial_infer))
                    if include_diagnostics and int((diag_initial_infer > 0).sum()) > 0
                    else None
                )
                ref_b64 = (
                    encode_mask_png_base64(_upsample(diag_refined_infer))
                    if include_diagnostics and int((diag_refined_infer > 0).sum()) > 0
                    else None
                )

                cached_payload = CachedDetectionResult(
                    status=status,
                    use_case=norm_use_case,
                    width=orig_w,
                    height=orig_h,
                    provider=settings.segmentation_provider,
                    detector_model=settings.detector_model_id,
                    segmentation_model=settings.segmentation_model_id,
                    device=settings.segmentation_device,
                    model_version="2.1-hiera-tiny",
                    license="Apache-2.0",
                    surfaces=surface_artifacts,
                    protected_mask_png_base64=prot_b64,
                    warnings=warnings,
                    customer_message=cust_msg,
                    stage_timings_ms=stage_timings,
                    expires_at=time.time() + settings.cache_ttl_seconds,
                    positive_points=diag_pos_norm,
                    negative_points=diag_neg_norm,
                    transparent_glass_overlap=transparent_glass_overlap,
                    scene_context=scene_ctx.context,
                )
                self._cache.put(cache_key, cached_payload)

                return self._materialize_response(
                    cached=cached_payload,
                    request_id=request_id,
                    project_id=project_id,
                    image_id=image_id,
                    image_version=image_version,
                    cache_hit=False,
                    elapsed_ms=int((time.perf_counter() - t0) * 1000),
                    include_diagnostics=include_diagnostics,
                    detector_boxes=detector_box_logs,
                    initial_mask_b64=init_b64,
                    refined_mask_b64=ref_b64,
                )
        except CVServiceError:
            raise
        except Exception as exc:
            logger.error(f"Inference error: {type(exc).__name__}", extra={"request_id": request_id})
            raise CVServiceError(
                ErrorCode.MODEL_INFERENCE_FAILED,
                f"Semantic segmentation inference failed ({type(exc).__name__}).",
                status_code=500,
            )
        finally:
            if is_owner:
                with self._inflight_lock:
                    ev = self._inflight_events.pop(cache_key, None)
                    if ev is not None:
                        ev.set()


segmentation_provider = GroundedSam2SegmentationProvider()
