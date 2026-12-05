"""
Phase 05 Texture Preparation Service: orchestrates color-managed slab detection,
corner estimation, perspective rectification, interior crop extraction, fidelity validation,
and bounded project-isolated caching/versioning.
"""

from __future__ import annotations

import base64
from collections import OrderedDict
from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import io
import threading
import time
import uuid

import cv2
import numpy as np
from PIL import Image

from app.core.config import Settings
from app.core.errors import CVServiceError, ErrorCode
from app.schemas.surfaces import ImageBounds
from app.schemas.texture import (
    BookmatchPreviewResponse,
    PhysicalSlabDimensions,
    PreparedTextureContract,
    SlabCorner,
    TextureDiagnosticsPreviews,
    TextureValidationReport,
)
from app.services.segmentation.mask_utils import encode_mask_png_base64
from app.services.texture.catalog_registry import (
    CANONICAL_CATALOG_SLABS,
    get_canonical_slab_path,
    is_authorized_catalog_stone,
    load_persisted_catalog_texture,
    persist_catalog_texture,
)
from app.services.texture.color_management import load_color_managed_rgb
from app.services.texture.slab_detection import detect_stone_slab
from app.services.texture.slab_geometry import (
    estimate_slab_corners,
    extract_clean_interior_crop,
    generate_bookmatch_image,
    rectify_slab_perspective,
    warp_validity_mask_to_texture,
)
from app.services.texture.texture_validation import validate_prepared_texture


def _encode_rgb_b64(rgb: np.ndarray) -> str:
    buf = io.BytesIO()
    Image.fromarray(rgb, mode="RGB").save(buf, format="PNG", optimize=True)
    return base64.b64encode(buf.getvalue()).decode("ascii")


@dataclass
class StoredTextureEntry:
    owner_project_id: str
    is_public_catalog: bool
    contract: PreparedTextureContract
    prepared_rgb: np.ndarray | None
    expires_at: float


class PrivateTextureStore:
    """Thread-safe bounded LRU + TTL store for prepared textures with project isolation."""

    def __init__(self, ttl_seconds: int = 3600, max_entries: int = 128) -> None:
        self._ttl = ttl_seconds
        self._max_entries = max(1, max_entries)
        self._lock = threading.Lock()
        self._store: OrderedDict[str, StoredTextureEntry] = OrderedDict()

    def put(
        self,
        project_id: str,
        is_public_catalog: bool,
        contract: PreparedTextureContract,
        prepared_rgb: np.ndarray | None,
    ) -> None:
        with self._lock:
            self._prune_locked()
            while len(self._store) >= self._max_entries:
                self._store.popitem(last=False)
            self._store[contract.textureId] = StoredTextureEntry(
                owner_project_id=project_id,
                is_public_catalog=is_public_catalog,
                contract=contract,
                prepared_rgb=prepared_rgb,
                expires_at=time.time() + self._ttl,
            )

    def get(self, texture_id: str, project_id: str) -> StoredTextureEntry | None:
        with self._lock:
            self._prune_locked()
            entry = self._store.get(texture_id)
            if not entry:
                return None
            if not entry.is_public_catalog and entry.owner_project_id != project_id:
                return None
            if time.time() > entry.expires_at:
                self._store.pop(texture_id, None)
                return None
            self._store.move_to_end(texture_id)
            return entry

    def _prune_locked(self) -> None:
        now = time.time()
        expired = [k for k, v in self._store.items() if v.expires_at < now]
        for k in expired:
            self._store.pop(k, None)


class BoundedTextureCache:
    """Project-agnostic cache for prepared texture templates."""

    def __init__(self, max_entries: int = 64, ttl_seconds: int = 3600) -> None:
        self._max_entries = max(1, max_entries)
        self._ttl = ttl_seconds
        self._lock = threading.Lock()
        self._entries: OrderedDict[str, tuple[PreparedTextureContract, np.ndarray | None, float]] = OrderedDict()

    def get(self, key: str) -> tuple[PreparedTextureContract, np.ndarray | None] | None:
        with self._lock:
            self._prune_locked()
            item = self._entries.get(key)
            if not item or time.time() > item[2]:
                self._entries.pop(key, None)
                return None
            self._entries.move_to_end(key)
            return (item[0], item[1])

    def put(self, key: str, contract: PreparedTextureContract, prepared_rgb: np.ndarray | None) -> None:
        with self._lock:
            self._prune_locked()
            if key in self._entries:
                self._entries.pop(key)
            while len(self._entries) >= self._max_entries:
                self._entries.popitem(last=False)
            self._entries[key] = (contract, prepared_rgb, time.time() + self._ttl)

    def _prune_locked(self) -> None:
        now = time.time()
        expired = [k for k, (_, _, exp) in self._entries.items() if exp < now]
        for k in expired:
            self._entries.pop(k, None)


class TexturePreparationService:
    def __init__(self) -> None:
        self._store = PrivateTextureStore(ttl_seconds=3600, max_entries=128)
        self._cache = BoundedTextureCache(max_entries=64, ttl_seconds=3600)

    def prepare_texture(
        self,
        raw_bytes: bytes,
        settings: Settings,
        project_id: str,
        stone_id: str,
        source_asset_id: str,
        is_public_catalog: bool = True,
        slab_width_mm: float | None = None,
        slab_height_mm: float | None = None,
        slab_thickness_mm: float | None = None,
        max_edge: int = 2048,
        include_diagnostics: bool = True,
    ) -> PreparedTextureContract:
        t0 = time.perf_counter()
        effective_public = bool(
            is_public_catalog and is_authorized_catalog_stone(stone_id, source_asset_id)
        )
        img_hash = hashlib.sha256(raw_bytes).hexdigest()
        cache_key = (
            f"{img_hash}:{stone_id}:{source_asset_id}:{effective_public}:"
            f"{settings.detector_model_id}:{settings.segmentation_model_id}:"
            f"{slab_width_mm}:{slab_height_mm}:{slab_thickness_mm}:{max_edge}:"
            f"{include_diagnostics}:p06-tex-v2"
        )

        cached = self._cache.get(cache_key)
        if cached is not None:
            tpl, prep_rgb = cached
            fresh_tex_id = f"tex-{uuid.uuid4().hex[:12]}"
            fresh_asset_id = f"texasset-{uuid.uuid4().hex[:12]}" if prep_rgb is not None else None
            mat = tpl.model_copy(
                update={
                    "textureId": fresh_tex_id,
                    "textureAssetId": fresh_asset_id,
                    "cacheHit": True,
                    "processingTimeMs": int((time.perf_counter() - t0) * 1000),
                    "diagnostics": tpl.diagnostics if include_diagnostics else None,
                }
            )
            self._store.put(project_id, effective_public, mat, prep_rgb)
            return mat

        rgb_img, color_space, has_alpha = load_color_managed_rgb(raw_bytes)
        src_w, src_h = rgb_img.size
        rgb_arr = np.array(rgb_img, dtype=np.uint8)

        det = detect_stone_slab(rgb_img, settings)
        tex_id = f"tex-{uuid.uuid4().hex[:12]}"
        now_iso = datetime.now(timezone.utc).isoformat()

        if det.is_installed_room or int((det.slab_mask > 0).sum()) < 256:
            aspect_est = round(src_w / max(1, src_h), 4)
            rej_report = TextureValidationReport(
                textureId=tex_id,
                materialValidationStatus="rejected",
                sourceAssetType=det.source_asset_type,
                slabDetectionConfidence=det.confidence,
                boundaryReliability=0.0,
                cornersValid=False,
                backgroundLeakageRatio=1.0,
                standExclusionVerified=False,
                alphaOpaqueVerified=not has_alpha,
                usableWidth=0,
                usableHeight=0,
                warnings=det.warnings,
                rejectionReasons=det.warnings or ["NO_USABLE_SLAB_SURFACE"],
            )
            contract = PreparedTextureContract(
                textureId=tex_id,
                stoneId=stone_id,
                sourceAssetId=source_asset_id,
                sourceImageHash=img_hash,
                sourceImageDimensions=ImageBounds(width=src_w, height=src_h),
                sourceAssetType=det.source_asset_type,  # type: ignore[arg-type]
                physicalSlabDimensions=PhysicalSlabDimensions(
                    slabWidthMm=slab_width_mm,
                    slabHeightMm=slab_height_mm,
                    slabThicknessMm=slab_thickness_mm,
                    dimensionsVerified=bool(slab_width_mm and slab_height_mm),
                    dimensionsSource="catalog_specs" if (slab_width_mm and slab_height_mm) else "unknown",
                    aspectRatio=aspect_est,
                    scaleStatus="verified_catalog_mm" if (slab_width_mm and slab_height_mm) else "estimated_apparent_aspect",
                ),
                dimensionsVerified=bool(slab_width_mm and slab_height_mm),
                colorSpace=color_space,
                alphaStatus="transparent_defects" if has_alpha else "opaque_rgb",
                textureType="rejected",
                materialValidationStatus="rejected",
                validationReport=rej_report,
                warnings=det.warnings,
                createdAt=now_iso,
                processingTimeMs=int((time.perf_counter() - t0) * 1000),
            )
            self._store.put(project_id, effective_public, contract, None)
            self._cache.put(cache_key, contract, None)
            return contract

        corners_valid, corners_px, boundary_rel, quad_prov = estimate_slab_corners(det.slab_mask)
        if not corners_valid or corners_px is None:
            # Fallback to bounding box corners of clean interior crop
            ys, xs = np.where(det.slab_mask > 0)
            x0, x1 = float(xs.min()), float(xs.max())
            y0, y1 = float(ys.min()), float(ys.max())
            corners_px = np.array([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], dtype=np.float64)
            corners_valid = False

        rect_rgb, H_src_to_rect, (out_w, out_h), aspect, dims_verified = rectify_slab_perspective(
            rgb_arr, corners_px, slab_width_mm, slab_height_mm, max_edge=max_edge
        )
        warped_valid_mask, invalid_warped_ratio = warp_validity_mask_to_texture(
            det.slab_mask, H_src_to_rect, out_w, out_h
        )
        interior_rgb, crop_box = extract_clean_interior_crop(rgb_arr, det.slab_mask)
        clean_interior_ok = interior_rgb is not None

        val_report = validate_prepared_texture(
            texture_id=tex_id,
            source_asset_type=det.source_asset_type,
            slab_conf=det.confidence,
            boundary_rel=boundary_rel,
            corners_valid=corners_valid,
            has_alpha=has_alpha,
            slab_mask=det.slab_mask,
            stand_bg_mask=det.stand_bg_mask,
            source_rgb=rgb_arr,
            prepared_rgb=rect_rgb,
            H_src_to_rect=H_src_to_rect,
            warped_valid_mask=warped_valid_mask,
            invalid_warped_ratio=invalid_warped_ratio,
            clean_interior_ok=clean_interior_ok,
        )

        slab_corners = [
            SlabCorner(label=lbl, x=round(float(pt[0]) / src_w, 4), y=round(float(pt[1]) / src_h, 4))
            for lbl, pt in zip(("top_left", "top_right", "bottom_right", "bottom_left"), corners_px)
        ]

        diag_previews = None
        if include_diagnostics:
            box_vis = rgb_arr.copy()
            for b in det.detected_boxes:
                bx0, by0, bx1, by1 = [int(v) for v in b["box"]]
                cv2.rectangle(box_vis, (bx0, by0), (bx1, by1), (222, 185, 45), 2)
            corner_vis = rgb_arr.copy()
            pts_i = corners_px.astype(np.int32).reshape((-1, 1, 2))
            cv2.polylines(corner_vis, [pts_i], True, (16, 185, 129), 3)
            for pt in corners_px:
                cv2.circle(corner_vis, (int(pt[0]), int(pt[1])), 8, (222, 185, 45), -1)
            diag_previews = TextureDiagnosticsPreviews(
                detectedBoxPngBase64=_encode_rgb_b64(box_vis),
                slabMaskPngBase64=encode_mask_png_base64(det.slab_mask),
                detectedCornersPngBase64=_encode_rgb_b64(corner_vis),
                interiorCropPngBase64=_encode_rgb_b64(interior_rgb) if interior_rgb is not None else None,
            )

        tex_asset_id = f"texasset-{uuid.uuid4().hex[:12]}"
        contract = PreparedTextureContract(
            textureId=tex_id,
            stoneId=stone_id,
            sourceAssetId=source_asset_id,
            sourceImageHash=img_hash,
            sourceImageDimensions=ImageBounds(width=src_w, height=src_h),
            sourceAssetType=det.source_asset_type,  # type: ignore[arg-type]
            slabMaskAssetId=f"slabmask-{uuid.uuid4().hex[:12]}",
            slabCorners=slab_corners,
            textureAssetId=tex_asset_id,
            textureDimensions=ImageBounds(width=out_w, height=out_h),
            physicalSlabDimensions=PhysicalSlabDimensions(
                slabWidthMm=slab_width_mm,
                slabHeightMm=slab_height_mm,
                slabThicknessMm=slab_thickness_mm,
                dimensionsVerified=dims_verified,
                dimensionsSource="catalog_specs" if dims_verified else "unknown",
                aspectRatio=aspect,
                scaleStatus="verified_catalog_mm" if dims_verified else "estimated_apparent_aspect",
            ),
            dimensionsVerified=dims_verified,
            colorSpace=color_space,
            alphaStatus="transparent_defects" if has_alpha else "opaque_rgb",
            textureType="full_slab_texture" if corners_valid else "clean_interior_texture",
            cropProvenance=f"crop_box_{crop_box}" if clean_interior_ok else "no_clean_interior_crop",
            geometryProvenance=quad_prov,
            materialValidationStatus=val_report.materialValidationStatus,
            validationReport=val_report,
            warnings=val_report.warnings,
            createdAt=now_iso,
            cacheHit=False,
            processingTimeMs=int((time.perf_counter() - t0) * 1000),
            preparedTexturePngBase64=_encode_rgb_b64(rect_rgb),
            interiorTexturePngBase64=_encode_rgb_b64(interior_rgb) if interior_rgb is not None else None,
            diagnostics=diag_previews,
        )

        self._store.put(project_id, effective_public, contract, rect_rgb)
        self._cache.put(cache_key, contract, rect_rgb)
        if effective_public and val_report.materialValidationStatus in ("accepted", "needs_review"):
            persist_catalog_texture(contract, rect_rgb)
        return contract

    def get_texture_with_rgb(
        self, texture_id: str | None, project_id: str, stone_id: str | None = None
    ) -> tuple[PreparedTextureContract, np.ndarray] | None:
        if texture_id:
            entry = self._store.get(texture_id, project_id)
            if entry is not None and entry.prepared_rgb is not None:
                return (entry.contract, entry.prepared_rgb)
        if stone_id and is_authorized_catalog_stone(stone_id):
            persisted = load_persisted_catalog_texture(stone_id)
            if persisted is not None:
                return persisted
            slab_path = get_canonical_slab_path(stone_id)
            if slab_path is not None:
                meta = CANONICAL_CATALOG_SLABS[stone_id]
                from app.core.config import get_settings

                c = self.prepare_texture(
                    raw_bytes=slab_path.read_bytes(),
                    settings=get_settings(),
                    project_id="public-catalog",
                    stone_id=stone_id,
                    source_asset_id=f"catalog-{stone_id}",
                    is_public_catalog=True,
                    slab_width_mm=meta["widthMm"],
                    slab_height_mm=meta["heightMm"],
                    slab_thickness_mm=meta["thicknessMm"],
                    max_edge=1024,
                    include_diagnostics=False,
                )
                persisted2 = load_persisted_catalog_texture(stone_id)
                if persisted2 is not None:
                    return persisted2
                entry2 = self._store.get(c.textureId, "public-catalog")
                if entry2 is not None and entry2.prepared_rgb is not None:
                    return (entry2.contract, entry2.prepared_rgb)
        return None

    def get_texture(self, texture_id: str, project_id: str) -> PreparedTextureContract:
        entry = self._store.get(texture_id, project_id)
        if entry is None:
            raise CVServiceError(
                ErrorCode.UNAUTHORIZED_REQUEST,
                "Prepared texture not found, expired, or belongs to a different project.",
                status_code=404,
            )
        return entry.contract

    def get_validation(self, texture_id: str, project_id: str) -> TextureValidationReport:
        return self.get_texture(texture_id, project_id).validationReport

    def render_bookmatch_preview(
        self,
        texture_id: str,
        project_id: str,
        arrangement: str = "two_slab",
    ) -> BookmatchPreviewResponse:
        t0 = time.perf_counter()
        entry = self._store.get(texture_id, project_id)
        if entry is None or entry.prepared_rgb is None:
            raise CVServiceError(
                ErrorCode.UNAUTHORIZED_REQUEST,
                "Prepared texture not found, rejected, or belongs to a different project.",
                status_code=404,
            )
        bm_rgb = generate_bookmatch_image(entry.prepared_rgb, arrangement)
        # Resize preview to max 1280px wide for responsive UI transport
        bh, bw = bm_rgb.shape[:2]
        if bw > 1280:
            nh = max(64, int(round(bh * (1280.0 / bw))))
            bm_rgb = cv2.resize(bm_rgb, (1280, nh), interpolation=cv2.INTER_AREA)
            bh, bw = bm_rgb.shape[:2]

        return BookmatchPreviewResponse(
            textureId=texture_id,
            arrangement=arrangement,  # type: ignore[arg-type]
            dimensions=ImageBounds(width=bw, height=bh),
            previewPngBase64=_encode_rgb_b64(bm_rgb),
            processingTimeMs=int((time.perf_counter() - t0) * 1000),
        )


texture_service = TexturePreparationService()
