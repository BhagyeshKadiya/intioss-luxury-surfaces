"""
Phase 04 Relative Depth Estimation Provider using Depth Anything V2 Small (Apache-2.0).
Produces raw float32 relative inverse-depth arrays aligned 1:1 with the EXIF-normalized
original image, plus bounded project-isolated caching and diagnostic visualizations.
"""

from __future__ import annotations

import base64
from collections import OrderedDict
from dataclasses import dataclass
import hashlib
import io
import os
import threading
import time
from typing import Any
import uuid

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageOps

from app.core.config import Settings
from app.core.errors import CVServiceError, ErrorCode
from app.core.logging import configure_logging
from app.schemas.geometry import DepthEstimateResponse, DepthStats
from app.schemas.surfaces import ImageBounds
from app.services.interfaces import DepthEstimationProvider

logger = configure_logging()

APPROVED_DEPTH_MODELS: dict[str, str] = {
    "depth-anything/Depth-Anything-V2-Small-hf": "5426e4f0f36572d16453bbda7a8389317b1bef99",
}


@dataclass
class DepthProviderStatus:
    packages_installed: bool
    commercially_approved: bool
    model_initialized: bool
    inference_tested: bool
    model_id: str
    model_revision: str
    device: str
    last_error: str | None = None


@dataclass
class CachedDepthPayload:
    width: int
    height: int
    model_id: str
    model_revision: str
    license: str
    raw_depth_f32: np.ndarray
    valid_mask: np.ndarray
    valid_ratio: float
    stats: DepthStats
    grayscale_b64: str
    colorized_b64: str
    valid_mask_b64: str
    warnings: list[str]
    expires_at: float


class PrivateDepthAssetStore:
    """Thread-safe, bounded, project-scoped store for compressed float32 depth arrays."""

    def __init__(self, ttl_seconds: int = 1800, max_entries: int = 128) -> None:
        self._ttl = ttl_seconds
        self._max_entries = max(1, max_entries)
        self._lock = threading.Lock()
        self._store: OrderedDict[str, tuple[str, bytes, float]] = OrderedDict()

    def put_array(self, project_id: str, depth_f32: np.ndarray) -> str:
        buf = io.BytesIO()
        np.savez_compressed(buf, depth=depth_f32.astype(np.float32))
        npz_bytes = buf.getvalue()
        with self._lock:
            self._prune_locked()
            while len(self._store) >= self._max_entries:
                self._store.popitem(last=False)
            asset_id = f"depth-{uuid.uuid4().hex[:12]}"
            self._store[asset_id] = (project_id, npz_bytes, time.time() + self._ttl)
            return asset_id

    def get_array(self, asset_id: str, project_id: str) -> np.ndarray | None:
        with self._lock:
            self._prune_locked()
            entry = self._store.get(asset_id)
            if not entry:
                return None
            owner_proj, npz_bytes, exp = entry
            if owner_proj != project_id or time.time() > exp:
                return None
            self._store.move_to_end(asset_id)
        with np.load(io.BytesIO(npz_bytes)) as data:
            return data["depth"].astype(np.float32)

    def _prune_locked(self) -> None:
        now = time.time()
        expired = [k for k, (_, _, exp) in self._store.items() if exp < now]
        for k in expired:
            self._store.pop(k, None)


class BoundedDepthCache:
    """Project-agnostic LRU + TTL cache for reusable depth predictions."""

    def __init__(self, max_entries: int = 32, ttl_seconds: int = 1800) -> None:
        self._max_entries = max(1, max_entries)
        self._ttl = max(1, ttl_seconds)
        self._lock = threading.Lock()
        self._entries: OrderedDict[str, CachedDepthPayload] = OrderedDict()

    def get(self, key: str) -> CachedDepthPayload | None:
        with self._lock:
            self._prune_locked()
            entry = self._entries.get(key)
            if entry is None or time.time() > entry.expires_at:
                self._entries.pop(key, None)
                return None
            self._entries.move_to_end(key)
            return entry

    def put(self, key: str, payload: CachedDepthPayload) -> None:
        with self._lock:
            self._prune_locked()
            if key in self._entries:
                self._entries.pop(key)
            while len(self._entries) >= self._max_entries:
                self._entries.popitem(last=False)
            self._entries[key] = payload

    def clear(self) -> None:
        with self._lock:
            self._entries.clear()

    def __len__(self) -> int:
        with self._lock:
            self._prune_locked()
            return len(self._entries)

    def _prune_locked(self) -> None:
        now = time.time()
        expired = [k for k, v in self._entries.items() if v.expires_at < now]
        for k in expired:
            self._entries.pop(k, None)


def _encode_png_b64(img_rgb_or_l: np.ndarray, mode: str = "L") -> str:
    pil_img = Image.fromarray(img_rgb_or_l, mode=mode)
    buf = io.BytesIO()
    pil_img.save(buf, format="PNG", optimize=True)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def render_depth_visualizations(depth_f32: np.ndarray, valid_mask: np.ndarray) -> tuple[str, str]:
    """Produces grayscale and colorized (TURBO with Near/Far legend) PNG base64 previews."""
    valid_vals = depth_f32[valid_mask > 0]
    if valid_vals.size == 0:
        blank = np.zeros(depth_f32.shape[:2], dtype=np.uint8)
        return (_encode_png_b64(blank, "L"), _encode_png_b64(np.stack([blank] * 3, axis=-1), "RGB"))

    lo = float(np.percentile(valid_vals, 2))
    hi = float(np.percentile(valid_vals, 98))
    span = max(1e-5, hi - lo)
    norm = np.clip((depth_f32 - lo) / span, 0.0, 1.0)
    gray_u8 = (norm * 255.0).astype(np.uint8)
    gray_u8[valid_mask == 0] = 0

    color_bgr = cv2.applyColorMap(gray_u8, cv2.COLORMAP_TURBO)
    color_rgb = cv2.cvtColor(color_bgr, cv2.COLOR_BGR2RGB)
    color_rgb[valid_mask == 0] = (15, 15, 15)

    # Add compact Near/Far legend bar at top-left
    pil_col = Image.fromarray(color_rgb, mode="RGB")
    draw = ImageDraw.Draw(pil_col)
    draw.rectangle((10, 10, 230, 38), fill=(18, 10, 14))
    draw.text((16, 17), "FAR (low inv-d) -> NEAR (high)", fill=(222, 185, 45))
    buf = io.BytesIO()
    pil_col.save(buf, format="PNG", optimize=True)
    col_b64 = base64.b64encode(buf.getvalue()).decode("ascii")

    return (_encode_png_b64(gray_u8, "L"), col_b64)


class DepthAnythingV2Provider(DepthEstimationProvider):
    """Singleton lazy-loaded CPU depth estimator using Depth Anything V2 Small (Apache-2.0)."""

    def __init__(self) -> None:
        self._init_lock = threading.Lock()
        self._infer_lock = threading.Lock()
        self._inflight_lock = threading.Lock()
        self._inflight_events: dict[str, threading.Event] = {}
        self._processor: Any = None
        self._model: Any = None
        self._initialized = False
        self._inference_tested = False
        self._last_error: str | None = None
        self._depth_store = PrivateDepthAssetStore(ttl_seconds=1800, max_entries=128)
        self._cache = BoundedDepthCache(max_entries=32, ttl_seconds=1800)

    def _check_packages(self) -> bool:
        try:
            import torch  # noqa: F401
            import transformers  # noqa: F401
            import safetensors  # noqa: F401

            return True
        except ImportError:
            return False

    def is_ready(self) -> bool:
        return self._initialized

    def get_model_info(self, settings: Settings) -> DepthProviderStatus:
        installed = self._check_packages()
        approved = settings.depth_model_id in APPROVED_DEPTH_MODELS
        rev = APPROVED_DEPTH_MODELS.get(settings.depth_model_id, "unapproved")
        return DepthProviderStatus(
            packages_installed=installed,
            commercially_approved=approved,
            model_initialized=self._initialized,
            inference_tested=self._inference_tested,
            model_id=settings.depth_model_id,
            model_revision=rev,
            device=settings.depth_device,
            last_error=self._last_error,
        )

    def load_model(self, settings: Settings) -> None:
        if self._initialized:
            return

        with self._init_lock:
            if self._initialized:
                return

            if settings.depth_model_id not in APPROVED_DEPTH_MODELS:
                raise CVServiceError(
                    ErrorCode.MODEL_LICENSE_NOT_APPROVED,
                    "Configured depth checkpoint is not in the commercially approved Apache-2.0 register.",
                    status_code=403,
                )

            if not self._check_packages():
                raise CVServiceError(
                    ErrorCode.MODEL_NOT_CONFIGURED,
                    "PyTorch / Transformers depth dependencies are not installed.",
                    status_code=503,
                )

            try:
                import torch
                from transformers import AutoImageProcessor, AutoModelForDepthEstimation

                torch.set_num_threads(max(1, min(settings.cpu_threads, os.cpu_count() or 4)))
                cache_dir = settings.segmentation_cache_dir.strip() or None

                self._processor = AutoImageProcessor.from_pretrained(
                    settings.depth_model_id,
                    cache_dir=cache_dir,
                    trust_remote_code=False,
                )
                self._model = AutoModelForDepthEstimation.from_pretrained(
                    settings.depth_model_id,
                    cache_dir=cache_dir,
                    trust_remote_code=False,
                )
                self._model.to(settings.depth_device)
                self._model.eval()

                self._initialized = True
                self._last_error = None
            except CVServiceError:
                raise
            except Exception as exc:
                self._last_error = type(exc).__name__
                raise CVServiceError(
                    ErrorCode.MODEL_LOAD_FAILED,
                    f"Failed to initialize depth estimation model ({type(exc).__name__}).",
                    status_code=503,
                )

    def release_resources(self) -> None:
        with self._init_lock:
            self._model = None
            self._processor = None
            self._initialized = False

    def validate_depth_output(
        self,
        depth_arr: np.ndarray,
        expected_w: int,
        expected_h: int,
    ) -> tuple[bool, np.ndarray, float, DepthStats, list[str]]:
        warnings: list[str] = []
        if depth_arr.shape != (expected_h, expected_w):
            raise CVServiceError(
                ErrorCode.MODEL_INFERENCE_FAILED,
                f"Depth alignment mismatch: got {depth_arr.shape}, expected {(expected_h, expected_w)}.",
                status_code=500,
            )

        finite_mask = np.isfinite(depth_arr)
        valid_mask = finite_mask.astype(np.uint8) * 255
        valid_ratio = float(finite_mask.sum()) / max(1, expected_w * expected_h)
        if valid_ratio < 0.50:
            warnings.append("EXCESSIVE_INVALID_DEPTH")
            stats = DepthStats(min=0.0, max=0.0, mean=0.0, std=0.0, p05=0.0, p95=0.0)
            return (False, valid_mask, round(valid_ratio, 4), stats, warnings)

        vals = depth_arr[finite_mask]
        std_val = float(np.std(vals))
        stats = DepthStats(
            min=round(float(np.min(vals)), 4),
            max=round(float(np.max(vals)), 4),
            mean=round(float(np.mean(vals)), 4),
            std=round(std_val, 4),
            p05=round(float(np.percentile(vals, 5)), 4),
            p95=round(float(np.percentile(vals, 95)), 4),
        )
        if std_val < 1e-4:
            warnings.append("DEGENERATE_CONSTANT_DEPTH")
            return (False, valid_mask, round(valid_ratio, 4), stats, warnings)

        return (True, valid_mask, round(valid_ratio, 4), stats, warnings)

    def estimate_depth(self, image_bytes: bytes) -> Any:
        """Abstract base implementation wrapper using default settings."""
        from app.core.config import get_settings

        resp, _, _ = self.predict_depth(
            raw_bytes=image_bytes,
            settings=get_settings(),
            request_id=f"req-{uuid.uuid4().hex[:8]}",
            project_id="default-project",
            image_id="uploaded-image",
            image_version=1,
        )
        return resp

    def predict_depth(
        self,
        raw_bytes: bytes,
        settings: Settings,
        request_id: str,
        project_id: str,
        image_id: str,
        image_version: int,
        include_previews: bool = True,
    ) -> tuple[DepthEstimateResponse, np.ndarray, np.ndarray]:
        t0 = time.perf_counter()
        self.load_model(settings)

        with Image.open(io.BytesIO(raw_bytes)) as src_img:
            exif = src_img.getexif()
            orientation_tag = exif.get(274, 1) if exif else 1
            normalized = ImageOps.exif_transpose(src_img)
            if normalized.mode != "RGB":
                normalized = normalized.convert("RGB")
            orig_w, orig_h = normalized.size

        img_hash = hashlib.sha256(raw_bytes).hexdigest()
        cache_key = (
            f"{img_hash}:{orientation_tag}:{settings.depth_model_id}:"
            f"{settings.depth_input_max_edge}:{settings.depth_version}"
        )

        cached = self._cache.get(cache_key)
        if cached is not None:
            asset_id = self._depth_store.put_array(project_id, cached.raw_depth_f32)
            resp = DepthEstimateResponse(
                requestId=request_id,
                projectId=project_id,
                imageId=image_id,
                imageVersion=image_version,
                depthAssetId=asset_id,
                status="completed",
                modelId=cached.model_id,
                modelRevision=cached.model_revision,
                license=cached.license,
                imageDimensions=ImageBounds(width=cached.width, height=cached.height),
                rawStats=cached.stats,
                validDepthRatio=cached.valid_ratio,
                grayscalePngBase64=cached.grayscale_b64 if include_previews else None,
                colorizedPngBase64=cached.colorized_b64 if include_previews else None,
                validDepthMaskPngBase64=cached.valid_mask_b64 if include_previews else None,
                cacheHit=True,
                processingTimeMs=int((time.perf_counter() - t0) * 1000),
                warnings=cached.warnings,
            )
            return (resp, cached.raw_depth_f32, cached.valid_mask)

        # In-flight deduplication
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
                asset_id = self._depth_store.put_array(project_id, cached_after.raw_depth_f32)
                resp = DepthEstimateResponse(
                    requestId=request_id,
                    projectId=project_id,
                    imageId=image_id,
                    imageVersion=image_version,
                    depthAssetId=asset_id,
                    status="completed",
                    modelId=cached_after.model_id,
                    modelRevision=cached_after.model_revision,
                    license=cached_after.license,
                    imageDimensions=ImageBounds(width=cached_after.width, height=cached_after.height),
                    rawStats=cached_after.stats,
                    validDepthRatio=cached_after.valid_ratio,
                    grayscalePngBase64=cached_after.grayscale_b64 if include_previews else None,
                    colorizedPngBase64=cached_after.colorized_b64 if include_previews else None,
                    validDepthMaskPngBase64=cached_after.valid_mask_b64 if include_previews else None,
                    cacheHit=True,
                    processingTimeMs=int((time.perf_counter() - t0) * 1000),
                    warnings=cached_after.warnings,
                )
                return (resp, cached_after.raw_depth_f32, cached_after.valid_mask)

        try:
            import torch

            # Aspect-ratio-preserving resize before processor for bounded CPU cost
            long_edge = max(orig_w, orig_h)
            if long_edge > settings.depth_input_max_edge:
                scale = settings.depth_input_max_edge / long_edge
                in_w = max(64, round(orig_w * scale))
                in_h = max(64, round(orig_h * scale))
                infer_img = normalized.resize((in_w, in_h), Image.Resampling.LANCZOS)
            else:
                infer_img = normalized

            with self._infer_lock, torch.inference_mode():
                inputs = self._processor(images=infer_img, return_tensors="pt").to(
                    settings.depth_device
                )
                outputs = self._model(**inputs)
                pred = outputs.predicted_depth
                # Interpolate back to exact original (orig_h, orig_w) for 1:1 mask alignment
                aligned = (
                    torch.nn.functional.interpolate(
                        pred.unsqueeze(1),
                        size=(orig_h, orig_w),
                        mode="bicubic",
                        align_corners=False,
                    )
                    .squeeze()
                    .cpu()
                    .numpy()
                    .astype(np.float32)
                )

            ok, valid_mask, valid_ratio, stats, warnings = self.validate_depth_output(
                aligned, orig_w, orig_h
            )
            self._inference_tested = True
            rev = APPROVED_DEPTH_MODELS[settings.depth_model_id]

            if not ok:
                empty_asset = self._depth_store.put_array(project_id, aligned)
                return (
                    DepthEstimateResponse(
                        requestId=request_id,
                        projectId=project_id,
                        imageId=image_id,
                        imageVersion=image_version,
                        depthAssetId=empty_asset,
                        status="failed",
                        modelId=settings.depth_model_id,
                        modelRevision=rev,
                        license="Apache-2.0",
                        imageDimensions=ImageBounds(width=orig_w, height=orig_h),
                        rawStats=stats,
                        validDepthRatio=valid_ratio,
                        cacheHit=False,
                        processingTimeMs=int((time.perf_counter() - t0) * 1000),
                        warnings=warnings,
                    ),
                    aligned,
                    valid_mask,
                )

            gray_b64, col_b64 = render_depth_visualizations(aligned, valid_mask)
            valid_b64 = _encode_png_b64(valid_mask, "L")

            payload = CachedDepthPayload(
                width=orig_w,
                height=orig_h,
                model_id=settings.depth_model_id,
                model_revision=rev,
                license="Apache-2.0",
                raw_depth_f32=aligned,
                valid_mask=valid_mask,
                valid_ratio=valid_ratio,
                stats=stats,
                grayscale_b64=gray_b64,
                colorized_b64=col_b64,
                valid_mask_b64=valid_b64,
                warnings=warnings,
                expires_at=time.time() + settings.cache_ttl_seconds,
            )
            self._cache.put(cache_key, payload)
            asset_id = self._depth_store.put_array(project_id, aligned)

            return (
                DepthEstimateResponse(
                    requestId=request_id,
                    projectId=project_id,
                    imageId=image_id,
                    imageVersion=image_version,
                    depthAssetId=asset_id,
                    status="completed",
                    modelId=settings.depth_model_id,
                    modelRevision=rev,
                    license="Apache-2.0",
                    imageDimensions=ImageBounds(width=orig_w, height=orig_h),
                    rawStats=stats,
                    validDepthRatio=valid_ratio,
                    grayscalePngBase64=gray_b64 if include_previews else None,
                    colorizedPngBase64=col_b64 if include_previews else None,
                    validDepthMaskPngBase64=valid_b64 if include_previews else None,
                    cacheHit=False,
                    processingTimeMs=int((time.perf_counter() - t0) * 1000),
                    warnings=warnings,
                ),
                aligned,
                valid_mask,
            )
        except CVServiceError:
            raise
        except Exception as exc:
            logger.error(f"Depth inference error: {type(exc).__name__}", extra={"request_id": request_id})
            raise CVServiceError(
                ErrorCode.MODEL_INFERENCE_FAILED,
                f"Depth estimation failed ({type(exc).__name__}).",
                status_code=500,
            )
        finally:
            if is_owner:
                with self._inflight_lock:
                    ev = self._inflight_events.pop(cache_key, None)
                    if ev is not None:
                        ev.set()


depth_provider = DepthAnythingV2Provider()
