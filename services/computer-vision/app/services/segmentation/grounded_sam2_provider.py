"""
Module B & D — Genuine Semantic Surface Detection & Initial Foreground Protection Provider.
Uses Apache-2.0 licensed IDEA-Research/grounding-dino-tiny + facebook/sam2.1-hiera-tiny on CPU.
"""

import hashlib
import io
import os
import threading
import time
from dataclasses import dataclass
from typing import Any

import numpy as np
from PIL import Image, ImageOps

from ...core.config import Settings
from ...core.errors import CVServiceError, ErrorCode
from ...core.logging import configure_logging
from ...schemas.surfaces import (
    BoundingBox,
    DetectedSurfaceContract,
    EngineMetadata,
    ImageBounds,
    NormalizedPoint,
    SurfaceDetectionResponse,
)
from .mask_utils import (
    PrivateMaskAssetStore,
    compute_interior_selection_point,
    compute_mask_bbox,
    encode_mask_png_base64,
    subtract_protected_masks,
)
from .taxonomy import APPLICATION_RULES, map_raw_label_to_taxonomy, normalize_use_case_key

logger = configure_logging()

APPROVED_COMMERCIAL_MODELS = {
    "IDEA-Research/grounding-dino-tiny",
    "facebook/sam2.1-hiera-tiny",
    "facebook/sam2-hiera-tiny",
}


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
    Enforces Apache-2.0 model whitelist, CPU thread bounds, concurrency lock,
    aspect-ratio-preserving coordinate mapping, and SHA-256 detection caching.
    """

    def __init__(self) -> None:
        self._init_lock = threading.Lock()
        self._infer_lock = threading.Lock()
        self._detector_processor: Any = None
        self._detector_model: Any = None
        self._sam_processor: Any = None
        self._sam_model: Any = None
        self._initialized = False
        self._inference_tested = False
        self._last_error: str | None = None
        self._mask_store = PrivateMaskAssetStore(ttl_seconds=1800)
        self._cache: dict[str, SurfaceDetectionResponse] = {}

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
        return ProviderStatus(
            packages_installed=installed,
            commercially_approved=approved,
            weights_cached=self._initialized,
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
    ) -> SurfaceDetectionResponse:
        t0 = time.perf_counter()
        self.load_model(settings)

        norm_use_case = normalize_use_case_key(use_case)
        rule = APPLICATION_RULES[norm_use_case]
        req_types = tuple(sorted(requested_surface_types or list(rule.allowed_targets)))

        # Decode & EXIF-normalize immutably
        with Image.open(io.BytesIO(raw_bytes)) as src_img:
            exif = src_img.getexif()
            orientation_tag = exif.get(274, 1) if exif else 1
            normalized = ImageOps.exif_transpose(src_img)
            if normalized.mode != "RGB":
                normalized = normalized.convert("RGB")
            orig_w, orig_h = normalized.size

        img_hash = hashlib.sha256(raw_bytes).hexdigest()
        cache_key = (
            f"{img_hash}:{orientation_tag}:{norm_use_case}:{','.join(req_types)}:"
            f"{settings.detector_model_id}:{settings.segmentation_model_id}"
        )
        cached = self._cache.get(cache_key)
        if cached is not None:
            return cached.model_copy(
                update={
                    "requestId": request_id,
                    "projectId": project_id,
                    "imageId": image_id,
                    "imageVersion": image_version,
                    "engine": cached.engine.model_copy(update={"cacheHit": True}),
                    "processingTimeMs": int((time.perf_counter() - t0) * 1000),
                }
            )

        # Aspect-ratio-preserving model resize (max 1024px on long edge for CPU speed)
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

        try:
            import torch

            prompt_text = ". ".join(rule.detector_prompts) + "."
            with self._infer_lock, torch.inference_mode():
                # Stage 1: Zero-shot Grounding DINO detection
                det_inputs = self._detector_processor(
                    images=infer_img,
                    text=prompt_text,
                    return_tensors="pt",
                ).to(settings.segmentation_device)
                det_outputs = self._detector_model(**det_inputs)
                det_results = self._detector_processor.post_process_grounded_object_detection(
                    det_outputs,
                    det_inputs.input_ids,
                    threshold=0.24,
                    text_threshold=0.22,
                    target_sizes=[(infer_h, infer_w)],
                )[0]

                boxes = det_results["boxes"].cpu().numpy()
                scores = det_results["scores"].cpu().numpy()
                labels = det_results.get("text_labels") or det_results.get("labels") or []

                if len(boxes) == 0:
                    self._inference_tested = True
                    return SurfaceDetectionResponse(
                        requestId=request_id,
                        status="no_surface_detected",
                        projectId=project_id,
                        imageId=image_id,
                        imageVersion=image_version,
                        useCase=norm_use_case,
                        engine=EngineMetadata(
                            provider=settings.segmentation_provider,
                            detectorModel=settings.detector_model_id,
                            segmentationModel=settings.segmentation_model_id,
                            device=settings.segmentation_device,
                            modelVersion="2.1-hiera-tiny",
                            license="Apache-2.0",
                            cacheHit=False,
                        ),
                        image=ImageBounds(width=orig_w, height=orig_h),
                        surfaces=[],
                        customerMessage="We couldn't reliably identify the selected surface. Please try another photograph or choose a different application.",
                        processingTimeMs=int((time.perf_counter() - t0) * 1000),
                    )

                # Stage 2: SAM 2.1 pixel-level mask generation from detected boxes
                input_boxes = [boxes.tolist()]
                sam_inputs = self._sam_processor(
                    images=infer_img,
                    input_boxes=input_boxes,
                    return_tensors="pt",
                ).to(settings.segmentation_device)
                sam_outputs = self._sam_model(**sam_inputs)
                sam_masks = self._sam_processor.post_process_masks(
                    sam_outputs.pred_masks.cpu(),
                    sam_inputs["original_sizes"],
                )[0]

                # sam_masks shape: (num_boxes, num_multimasks, H, W)
                iou_scores = sam_outputs.iou_scores.cpu().numpy()[0]

                # Separate target surfaces vs protected foreground objects
                target_candidates: list[tuple[str, str, float, np.ndarray]] = []
                protected_union = np.zeros((orig_h, orig_w), dtype=np.uint8)
                protected_labels_found: set[str] = set()

                for idx, raw_lbl in enumerate(labels):
                    tax_label = map_raw_label_to_taxonomy(str(raw_lbl))
                    det_conf = float(scores[idx])
                    best_mask_idx = int(np.argmax(iou_scores[idx])) if iou_scores.ndim > 1 else 0
                    mask_infer = (sam_masks[idx, best_mask_idx].numpy() > 0).astype(np.uint8) * 255

                    # Upsample mask cleanly back to immutable original image dimensions
                    if (infer_w, infer_h) != (orig_w, orig_h):
                        mask_orig = np.array(
                            Image.fromarray(mask_infer, mode="L").resize(
                                (orig_w, orig_h), Image.Resampling.NEAREST
                            )
                        )
                    else:
                        mask_orig = mask_infer

                    if tax_label in rule.protected_classes:
                        protected_union = np.maximum(protected_union, mask_orig)
                        protected_labels_found.add(tax_label)
                    elif tax_label in rule.allowed_targets and (
                        not requested_surface_types or tax_label in req_types
                    ):
                        target_candidates.append((tax_label, str(raw_lbl), det_conf, mask_orig))

                surfaces: list[DetectedSurfaceContract] = []
                total_pixels = orig_w * orig_h
                for s_idx, (tax_label, raw_lbl, conf, raw_mask) in enumerate(target_candidates):
                    effective_mask = subtract_protected_masks(raw_mask, protected_union)
                    area_px = int((effective_mask > 0).sum())
                    area_ratio = area_px / max(1, total_pixels)
                    if area_ratio < rule.min_area_ratio:
                        continue

                    bx, by, bw, bh = compute_mask_bbox(effective_mask)
                    sel_x, sel_y = compute_interior_selection_point(effective_mask)
                    png_b64 = encode_mask_png_base64(effective_mask)
                    import base64

                    asset_id = self._mask_store.put(project_id, base64.b64decode(png_b64))
                    surfaces.append(
                        DetectedSurfaceContract(
                            surfaceId=f"surf-{tax_label}-{s_idx + 1}",
                            surfaceType=tax_label,
                            rawLabel=raw_lbl,
                            maskAssetId=asset_id,
                            maskPngBase64=png_b64,
                            imageDimensions=ImageBounds(width=orig_w, height=orig_h),
                            boundingBox=BoundingBox(x=bx, y=by, width=bw, height=bh),
                            areaPixels=area_px,
                            areaRatio=round(area_ratio, 4),
                            detectionMethod="grounding-dino-tiny+sam2.1-hiera-tiny",
                            modelId=f"{settings.detector_model_id}+{settings.segmentation_model_id}",
                            modelVersion="2.1-hiera-tiny",
                            confidence=round(conf, 4),
                            selectionPoint=NormalizedPoint(x=sel_x, y=sel_y),
                            protectedRegionsSubtracted=sorted(protected_labels_found),
                        )
                    )

                self._inference_tested = True
                prot_b64 = (
                    encode_mask_png_base64(protected_union)
                    if int((protected_union > 0).sum()) > 0
                    else None
                )

                response = SurfaceDetectionResponse(
                    requestId=request_id,
                    status="completed" if surfaces else "no_surface_detected",
                    projectId=project_id,
                    imageId=image_id,
                    imageVersion=image_version,
                    useCase=norm_use_case,
                    engine=EngineMetadata(
                        provider=settings.segmentation_provider,
                        detectorModel=settings.detector_model_id,
                        segmentationModel=settings.segmentation_model_id,
                        device=settings.segmentation_device,
                        modelVersion="2.1-hiera-tiny",
                        license="Apache-2.0",
                        cacheHit=False,
                    ),
                    image=ImageBounds(width=orig_w, height=orig_h),
                    surfaces=surfaces,
                    protectedMaskPngBase64=prot_b64,
                    customerMessage=(
                        None
                        if surfaces
                        else "We couldn't reliably identify the selected surface. Please try another photograph or choose a different application."
                    ),
                    processingTimeMs=int((time.perf_counter() - t0) * 1000),
                )
                self._cache[cache_key] = response
                return response
        except CVServiceError:
            raise
        except Exception as exc:
            logger.error(f"Inference error: {type(exc).__name__}", extra={"request_id": request_id})
            raise CVServiceError(
                ErrorCode.MODEL_INFERENCE_FAILED,
                f"Semantic segmentation inference failed ({type(exc).__name__}).",
                status_code=500,
            )


segmentation_provider = GroundedSam2SegmentationProvider()
