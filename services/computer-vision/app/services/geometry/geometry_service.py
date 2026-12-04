"""
Phase 04 Geometry Service: orchestrates depth estimation, mask ownership/version validation,
floor-plane estimation, bounded project-isolated geometry caching, and grid preview rendering.
"""

from __future__ import annotations

import base64
from collections import OrderedDict
from dataclasses import dataclass
import hashlib
import io
import threading
import time
import uuid

import numpy as np
from PIL import Image, ImageOps

from app.core.config import Settings
from app.core.errors import CVServiceError, ErrorCode
from app.schemas.geometry import (
    GeometryDiagnosticsPreviews,
    GeometryEstimateResponse,
    GridPreviewResponse,
)
from app.schemas.surfaces import ImageBounds
from app.services.depth.depth_anything_provider import depth_provider
from app.services.geometry.plane_geometry import (
    _encode_rgb_png_b64,
    evaluate_floor_geometry,
    render_diagnostic_grid,
)
from app.services.segmentation.grounded_sam2_provider import segmentation_provider
from app.services.segmentation.mask_utils import decode_mask_png_bytes, encode_mask_png_base64


@dataclass
class CachedGeometryPayload:
    response_template: GeometryEstimateResponse
    h_i2p: np.ndarray | None
    eff_mask: np.ndarray
    prot_mask: np.ndarray | None
    rgb_img: np.ndarray
    expires_at: float


class PrivateGeometryStore:
    """Project-scoped bounded LRU + TTL store for completed geometry results."""

    def __init__(self, ttl_seconds: int = 1800, max_entries: int = 128) -> None:
        self._ttl = ttl_seconds
        self._max_entries = max(1, max_entries)
        self._lock = threading.Lock()
        self._store: OrderedDict[str, tuple[str, GeometryEstimateResponse, np.ndarray | None, np.ndarray, np.ndarray | None, np.ndarray, float]] = OrderedDict()

    def put(
        self,
        project_id: str,
        resp: GeometryEstimateResponse,
        h_i2p: np.ndarray | None,
        eff_mask: np.ndarray,
        prot_mask: np.ndarray | None,
        rgb_img: np.ndarray,
    ) -> str:
        with self._lock:
            self._prune_locked()
            while len(self._store) >= self._max_entries:
                self._store.popitem(last=False)
            geom_id = resp.geometryId
            self._store[geom_id] = (
                project_id,
                resp,
                h_i2p,
                eff_mask,
                prot_mask,
                rgb_img,
                time.time() + self._ttl,
            )
            return geom_id

    def get(
        self, geometry_id: str, project_id: str
    ) -> tuple[GeometryEstimateResponse, np.ndarray | None, np.ndarray, np.ndarray | None, np.ndarray] | None:
        with self._lock:
            self._prune_locked()
            entry = self._store.get(geometry_id)
            if not entry:
                return None
            owner_proj, resp, h_i2p, eff_m, prot_m, rgb_img, exp = entry
            if owner_proj != project_id or time.time() > exp:
                return None
            self._store.move_to_end(geometry_id)
            return (resp, h_i2p, eff_m, prot_m, rgb_img)

    def _prune_locked(self) -> None:
        now = time.time()
        expired = [k for k, item in self._store.items() if item[-1] < now]
        for k in expired:
            self._store.pop(k, None)


class BoundedGeometryCache:
    """Project-agnostic LRU + TTL cache for reusable geometry results."""

    def __init__(self, max_entries: int = 64, ttl_seconds: int = 1800) -> None:
        self._max_entries = max(1, max_entries)
        self._ttl = max(1, ttl_seconds)
        self._lock = threading.Lock()
        self._entries: OrderedDict[str, CachedGeometryPayload] = OrderedDict()

    def get(self, key: str) -> CachedGeometryPayload | None:
        with self._lock:
            self._prune_locked()
            entry = self._entries.get(key)
            if entry is None or time.time() > entry.expires_at:
                self._entries.pop(key, None)
                return None
            self._entries.move_to_end(key)
            return entry

    def put(self, key: str, payload: CachedGeometryPayload) -> None:
        with self._lock:
            self._prune_locked()
            if key in self._entries:
                self._entries.pop(key)
            while len(self._entries) >= self._max_entries:
                self._entries.popitem(last=False)
            self._entries[key] = payload

    def _prune_locked(self) -> None:
        now = time.time()
        expired = [k for k, v in self._entries.items() if v.expires_at < now]
        for k in expired:
            self._entries.pop(k, None)


class GeometryService:
    def __init__(self) -> None:
        self._store = PrivateGeometryStore(ttl_seconds=1800, max_entries=128)
        self._cache = BoundedGeometryCache(max_entries=64, ttl_seconds=1800)

    def estimate_geometry(
        self,
        raw_image_bytes: bytes,
        settings: Settings,
        request_id: str,
        project_id: str,
        image_id: str,
        image_version: int,
        surface_id: str,
        surface_type: str,
        mask_provenance: str,
        target_mask_bytes: bytes | None = None,
        protected_mask_bytes: bytes | None = None,
        mask_asset_id: str | None = None,
        expected_mask_version: str | None = None,
        fx: float | None = None,
        fy: float | None = None,
        cx: float | None = None,
        cy: float | None = None,
        include_diagnostics: bool = True,
    ) -> GeometryEstimateResponse:
        t0 = time.perf_counter()

        # 1. Decode EXIF-normalized immutable RGB image
        with Image.open(io.BytesIO(raw_image_bytes)) as src_img:
            exif = src_img.getexif()
            orientation_tag = exif.get(274, 1) if exif else 1
            normalized = ImageOps.exif_transpose(src_img)
            if normalized.mode != "RGB":
                normalized = normalized.convert("RGB")
            orig_w, orig_h = normalized.size
            rgb_img = np.array(normalized, dtype=np.uint8)

        # 2. Resolve & validate target mask ownership + dimensions
        resolved_mask_bytes: bytes | None = target_mask_bytes
        if mask_asset_id:
            owned_bytes = segmentation_provider._mask_store.get(mask_asset_id, project_id)
            if owned_bytes is None:
                raise CVServiceError(
                    ErrorCode.UNAUTHORIZED_REQUEST,
                    "Mask asset is missing, expired, or belongs to a different project.",
                    status_code=403,
                )
            resolved_mask_bytes = owned_bytes

        if resolved_mask_bytes is None:
            raise CVServiceError(
                ErrorCode.INVALID_SURFACE_MASK,
                "Either targetMaskFile or a valid project-owned maskAssetId is required.",
                status_code=400,
            )

        target_mask = decode_mask_png_bytes(resolved_mask_bytes)
        if target_mask.shape != (orig_h, orig_w):
            raise CVServiceError(
                ErrorCode.INVALID_SURFACE_MASK,
                f"Target mask dimensions {target_mask.shape[::-1]} do not match original image {(orig_w, orig_h)}.",
                status_code=422,
            )

        actual_mask_hash = hashlib.sha256(resolved_mask_bytes).hexdigest()[:16]
        if expected_mask_version and expected_mask_version != actual_mask_hash:
            raise CVServiceError(
                ErrorCode.INVALID_SURFACE_MASK,
                "Mask version mismatch: target mask does not match expected maskVersion.",
                status_code=409,
            )

        prot_mask: np.ndarray | None = None
        prot_hash = "none"
        if protected_mask_bytes:
            prot_mask = decode_mask_png_bytes(protected_mask_bytes)
            if prot_mask.shape != (orig_h, orig_w):
                raise CVServiceError(
                    ErrorCode.INVALID_SURFACE_MASK,
                    f"Protected mask dimensions {prot_mask.shape[::-1]} do not match original image {(orig_w, orig_h)}.",
                    status_code=422,
                )
            prot_hash = hashlib.sha256(protected_mask_bytes).hexdigest()[:16]

        img_hash = hashlib.sha256(raw_image_bytes).hexdigest()[:16]
        calib_sig = f"{fx}:{fy}:{cx}:{cy}"
        geom_cache_key = (
            f"{img_hash}:{orientation_tag}:{actual_mask_hash}:{prot_hash}:"
            f"{surface_type}:{settings.depth_model_id}:{settings.geometry_version}:{calib_sig}"
        )

        # 3. Check project-agnostic geometry cache (reuses depth & plane math, mints fresh project geometryId)
        cached = self._cache.get(geom_cache_key)
        if cached is not None:
            fresh_geom_id = f"geom-{uuid.uuid4().hex[:12]}"
            depth_resp, _, _ = depth_provider.predict_depth(
                raw_bytes=raw_image_bytes,
                settings=settings,
                request_id=request_id,
                project_id=project_id,
                image_id=image_id,
                image_version=image_version,
                include_previews=False,
            )
            mat = cached.response_template.model_copy(
                update={
                    "requestId": request_id,
                    "projectId": project_id,
                    "imageId": image_id,
                    "imageVersion": image_version,
                    "surfaceId": surface_id,
                    "geometryId": fresh_geom_id,
                    "depthAssetId": depth_resp.depthAssetId,
                    "maskAssetId": mask_asset_id,
                    "cacheHit": True,
                    "processingTimeMs": int((time.perf_counter() - t0) * 1000),
                    "diagnosticPreviews": cached.response_template.diagnosticPreviews if include_diagnostics else None,
                }
            )
            self._store.put(
                project_id, mat, cached.h_i2p, cached.eff_mask, cached.prot_mask, cached.rgb_img
            )
            return mat

        # 4. Run or reuse depth estimation
        depth_resp, depth_f32, valid_depth_mask = depth_provider.predict_depth(
            raw_bytes=raw_image_bytes,
            settings=settings,
            request_id=request_id,
            project_id=project_id,
            image_id=image_id,
            image_version=image_version,
            include_previews=include_diagnostics,
        )

        # 5. Evaluate floor plane & perspective homography
        eval_res = evaluate_floor_geometry(
            rgb_img=rgb_img,
            depth_f32=depth_f32,
            valid_depth_mask=valid_depth_mask,
            target_mask=target_mask,
            protected_mask=prot_mask,
            surface_type=surface_type,
            fx=fx,
            fy=fy,
            cx=cx,
            cy=cy,
        )

        eff_mask = np.where(prot_mask > 0, 0, target_mask) if prot_mask is not None else target_mask
        diag_previews = None
        if include_diagnostics:
            diag_previews = GeometryDiagnosticsPreviews(
                grayscaleDepthPngBase64=depth_resp.grayscalePngBase64,
                colorizedDepthPngBase64=depth_resp.colorizedPngBase64,
                validDepthMaskPngBase64=depth_resp.validDepthMaskPngBase64,
                architecturalLinesPngBase64=_encode_rgb_png_b64(eval_res.lines_vis_rgb),
                vanishingPointsPngBase64=_encode_rgb_png_b64(eval_res.vp_vis_rgb),
                planeInliersPngBase64=encode_mask_png_base64(eval_res.inlier_mask),
                planeOutliersPngBase64=encode_mask_png_base64(eval_res.outlier_mask),
                legacyGridPngBase64=_encode_rgb_png_b64(eval_res.legacy_grid_rgb),
                newGridPngBase64=_encode_rgb_png_b64(eval_res.new_grid_rgb),
            )

        geom_id = f"geom-{uuid.uuid4().hex[:12]}"
        resp = GeometryEstimateResponse(
            requestId=request_id,
            projectId=project_id,
            imageId=image_id,
            imageVersion=image_version,
            surfaceId=surface_id,
            surfaceType=surface_type,
            geometryId=geom_id,
            status=eval_res.status,  # type: ignore[arg-type]
            imageDimensions=ImageBounds(width=orig_w, height=orig_h),
            depthAssetId=depth_resp.depthAssetId,
            geometryMethod=eval_res.geometry_method,  # type: ignore[arg-type]
            calibrationStatus=eval_res.calibration_status,  # type: ignore[arg-type]
            cameraAssumptions=eval_res.camera_assumptions,
            planeEstimate=eval_res.plane_estimate,
            planeFitMetrics=eval_res.plane_fit_metrics,
            vanishingPoints=eval_res.vanishing_points,
            homographyPlaneToImage=(
                [[round(float(v), 6) for v in row] for row in eval_res.h_plane_to_image.tolist()]
                if eval_res.h_plane_to_image is not None
                else None
            ),
            homographyImageToPlane=(
                [[round(float(v), 6) for v in row] for row in eval_res.h_image_to_plane.tolist()]
                if eval_res.h_image_to_plane is not None
                else None
            ),
            projectionDomain=eval_res.projection_domain,
            maskAssetId=mask_asset_id,
            maskVersion=actual_mask_hash,
            maskProvenance=mask_provenance,  # type: ignore[arg-type]
            qualityIndicators=eval_res.quality_indicators,
            warnings=eval_res.warnings,
            processingTimeMs=int((time.perf_counter() - t0) * 1000),
            cacheHit=False,
            diagnosticPreviews=diag_previews,
        )

        self._cache.put(
            geom_cache_key,
            CachedGeometryPayload(
                response_template=resp,
                h_i2p=eval_res.h_image_to_plane,
                eff_mask=eff_mask,
                prot_mask=prot_mask,
                rgb_img=rgb_img,
                expires_at=time.time() + settings.cache_ttl_seconds,
            ),
        )
        self._store.put(project_id, resp, eval_res.h_image_to_plane, eff_mask, prot_mask, rgb_img)
        return resp

    def get_result(self, geometry_id: str, project_id: str) -> GeometryEstimateResponse | None:
        entry = self._store.get(geometry_id, project_id)
        return entry[0] if entry else None

    def render_grid_preview(
        self,
        geometry_id: str,
        project_id: str,
        request_id: str,
        tile_scale: float = 4.5,
    ) -> GridPreviewResponse:
        t0 = time.perf_counter()
        entry = self._store.get(geometry_id, project_id)
        if entry is None:
            raise CVServiceError(
                ErrorCode.UNAUTHORIZED_REQUEST,
                "Geometry result not found, expired, or belongs to a different project.",
                status_code=404,
            )
        _, h_i2p, eff_mask, prot_mask, rgb_img = entry
        grid_rgb, cov, prot_leak, out_leak = render_diagnostic_grid(
            rgb_img, eff_mask, prot_mask, h_i2p, tile_scale=tile_scale
        )
        return GridPreviewResponse(
            requestId=request_id,
            geometryId=geometry_id,
            status="completed" if h_i2p is not None else "failed",
            gridOverlayPngBase64=_encode_rgb_png_b64(grid_rgb),
            fullMaskCoverageRatio=cov,
            protectedLeakagePixels=prot_leak,
            outsideMaskLeakagePixels=out_leak,
            processingTimeMs=int((time.perf_counter() - t0) * 1000),
        )


geometry_service = GeometryService()
