"""
Phase 06 Precision Material Rendering Service.
Combines immutable original room, authorized effective surface mask (T - P),
full-precision Phase 04/05 inverse perspective homography, and approved Phase 05/06
prepared INTIOSS stone texture into an unlit opaque material replacement.
"""

from __future__ import annotations

import base64
from datetime import datetime, timezone
import hashlib
import io
import time
import uuid

import cv2
import numpy as np
from PIL import Image

from app.core.errors import CVServiceError, ErrorCode
from app.schemas.rendering import (
    RenderGenerateResponse,
    RenderTimingBreakdown,
    RenderValidationReport,
)
from app.schemas.surfaces import ImageBounds
from app.services.geometry.plane_geometry import validate_homography_and_roundtrip
from app.services.lighting.lighting_engine import lighting_service
from app.services.rendering.compositor import composite_opaque_material
from app.services.rendering.material_layout import map_plane_to_texture_coords
from app.services.rendering.render_store import BoundedRenderCache, PrivateRenderStore
from app.services.rendering.render_validation import validate_render_output
from app.services.rendering.texture_sampler import sample_stone_texture
from app.services.segmentation.mask_utils import encode_mask_png_base64
from app.services.texture.catalog_registry import is_authorized_catalog_stone
from app.services.texture.texture_preparation import texture_service


def _encode_png_b64(rgb: np.ndarray) -> str:
    buf = io.BytesIO()
    Image.fromarray(rgb, mode="RGB").save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("ascii")


def _decode_mask_bytes(mask_bytes: bytes | None, target_w: int, target_h: int) -> np.ndarray | None:
    if not mask_bytes:
        return None
    arr = np.frombuffer(mask_bytes, dtype=np.uint8)
    decoded = cv2.imdecode(arr, cv2.IMREAD_GRAYSCALE)
    if decoded is None:
        return None
    if decoded.shape[1] != target_w or decoded.shape[0] != target_h:
        decoded = cv2.resize(decoded, (target_w, target_h), interpolation=cv2.INTER_NEAREST)
    return (decoded > 127).astype(np.uint8) * 255


class PrecisionRenderingService:
    def __init__(self) -> None:
        self._store = PrivateRenderStore(ttl_seconds=3600, max_entries=128)
        self._cache = BoundedRenderCache(max_entries=64, ttl_seconds=3600)

    def generate_render(
        self,
        original_rgb: np.ndarray,
        original_hash: str,
        target_mask: np.ndarray,
        protected_mask: np.ndarray | None,
        H_p2i: np.ndarray | None,
        H_i2p: np.ndarray | None,
        project_id: str,
        original_image_id: str,
        image_version: int,
        surface_id: str,
        surface_type: str,
        stone_id: str,
        texture_id: str | None,
        texture_version: int,
        geometry_id: str,
        geometry_version: int,
        mask_provenance: str = "accepted_automatic",
        geometry_provenance: str = "depth_anything_v2_ransac",
        orientation_consistency_status: str = "consistent",
        layout: str = "repeated_slab",
        rotation_deg: float = 0.0,
        scale_factor: float = 1.0,
        bookmatch: str = "off",
        sampling_mode: str = "bicubic_mip",
        output_max_edge: int | None = None,
        include_diagnostics: bool = False,
        override_texture_rgb: np.ndarray | None = None,
        override_texture_aspect: float | None = None,
        lighting_mode: str = "unlit_opaque_replacement",
        finish_profile: str = "polished",
        contact_shadows_enabled: bool = True,
        ao_enabled: bool = True,
        reflection_enabled: bool | None = None,
        disable_cache: bool = False,
        request_id: str | None = None,
    ) -> RenderGenerateResponse:
        t_total = time.perf_counter()
        render_id = f"rnd-{uuid.uuid4().hex[:12]}"
        req_id = request_id or f"req-{uuid.uuid4().hex[:10]}"
        src_h, src_w = original_rgb.shape[:2]

        # Optional preview downscaling with consistent geometry & mask scaling
        out_w, out_h = src_w, src_h
        work_orig = original_rgb
        work_target = target_mask
        work_prot = protected_mask
        work_p2i = H_p2i
        work_i2p = H_i2p

        if output_max_edge and max(src_w, src_h) > output_max_edge:
            s = float(output_max_edge) / float(max(src_w, src_h))
            out_w = max(64, int(round(src_w * s)))
            out_h = max(64, int(round(src_h * s)))
            sx = out_w / float(src_w)
            sy = out_h / float(src_h)
            work_orig = cv2.resize(original_rgb, (out_w, out_h), interpolation=cv2.INTER_AREA)
            work_target = cv2.resize(target_mask, (out_w, out_h), interpolation=cv2.INTER_NEAREST)
            if protected_mask is not None:
                work_prot = cv2.resize(protected_mask, (out_w, out_h), interpolation=cv2.INTER_NEAREST)
            S = np.array([[sx, 0.0, 0.0], [0.0, sy, 0.0], [0.0, 0.0, 1.0]], dtype=np.float64)
            S_inv = np.array([[1.0 / sx, 0.0, 0.0], [0.0, 1.0 / sy, 0.0], [0.0, 0.0, 1.0]], dtype=np.float64)
            if work_p2i is not None:
                work_p2i = S @ work_p2i
            if work_i2p is not None:
                work_i2p = work_i2p @ S_inv

        # 1. Mask validation (M = T - P)
        t0 = time.perf_counter()
        warnings: list[str] = []
        rejections: list[str] = []
        if surface_type not in ("floor", "wall", "exterior_wall", "tabletop", "table", "countertop", "vanity"):
            rejections.append("UNSUPPORTED_SURFACE_FOR_PHASE06_RENDER")
        if work_target.shape[:2] != (out_h, out_w):
            rejections.append("MASK_DIMENSION_MISMATCH")
        eff_mask = work_target.copy()
        if work_prot is not None and work_prot.shape[:2] == (out_h, out_w):
            eff_mask[work_prot > 0] = 0
        eff_count = int((eff_mask > 0).sum())
        if eff_count < 64:
            rejections.append("EMPTY_EFFECTIVE_SURFACE_MASK")
        mask_ms = int((time.perf_counter() - t0) * 1000)

        # 2. Geometry validation
        t0 = time.perf_counter()
        if orientation_consistency_status == "contradiction":
            rejections.append("ORIENTATION_LINE_CONTRADICTION")
        ok_geom, _, _, _ = validate_homography_and_roundtrip(work_p2i, work_i2p, eff_mask)
        if not ok_geom or work_i2p is None:
            rejections.append("INVALID_OR_UNSTABLE_HOMOGRAPHY")
        geom_ms = int((time.perf_counter() - t0) * 1000)

        # 3. Resolve authorized prepared texture
        t0 = time.perf_counter()
        tex_rgb: np.ndarray | None = override_texture_rgb
        tex_hash = ""
        slab_aspect = override_texture_aspect or 1.6
        resolved_tex_id = texture_id or f"catalog-{stone_id}"
        tex_valid = False
        has_baked_glare = False
        tex_visibility = "private"

        if tex_rgb is not None:
            tex_valid = tex_rgb.ndim == 3 and tex_rgb.shape[2] == 3 and min(tex_rgb.shape[:2]) >= 16
            tex_hash = hashlib.sha256(tex_rgb.tobytes()).hexdigest()
        else:
            found = texture_service.get_texture_with_rgb(texture_id, project_id, stone_id=stone_id)
            if found is not None:
                tex_contract, tex_rgb = found
                resolved_tex_id = tex_contract.textureId
                # Use actual prepared texture content hash (Phase 06 Correction B)
                tex_hash = hashlib.sha256(tex_rgb.tobytes()).hexdigest()
                slab_aspect = tex_contract.physicalSlabDimensions.aspectRatio
                tex_valid = tex_contract.materialValidationStatus != "rejected"
                all_tex_warns = set(tex_contract.warnings) | set(tex_contract.validationReport.warnings)
                has_baked_glare = "SOURCE_BAKED_SPECULAR_HIGHLIGHTS" in all_tex_warns
                tex_visibility = "public" if is_authorized_catalog_stone(stone_id) else "project"
                if not tex_valid:
                    rejections.append("REJECTED_SOURCE_TEXTURE")
                if has_baked_glare and "SOURCE_BAKED_SPECULAR_HIGHLIGHTS" not in warnings:
                    warnings.append("SOURCE_BAKED_SPECULAR_HIGHLIGHTS")
                if tex_contract.materialValidationStatus == "needs_review":
                    for w_item in tex_contract.warnings:
                        if w_item not in warnings:
                            warnings.append(w_item)
            else:
                rejections.append("PREPARED_TEXTURE_NOT_FOUND_OR_UNAUTHORIZED")
        tex_ms = int((time.perf_counter() - t0) * 1000)

        if rejections or tex_rgb is None or work_i2p is None:
            val_rep = RenderValidationReport(
                renderId=render_id,
                renderStatus="rejected",
                effectivePixelCount=eff_count,
                projectedPixelCount=0,
                invalidProjectionPixels=eff_count,
                coverageRatio=0.0,
                outsideMaskLeakagePixels=0,
                protectedLeakagePixels=0,
                sourceTextureValid=tex_valid,
                outputWidth=out_w,
                outputHeight=out_h,
                alphaOpaqueVerified=True,
                warnings=warnings,
                rejectionReasons=rejections,
            )
            resp = RenderGenerateResponse(
                renderId=render_id,
                requestId=req_id,
                projectId=project_id,
                originalImageId=original_image_id,
                imageVersion=image_version,
                surfaceId=surface_id,
                surfaceType=surface_type,
                stoneId=stone_id,
                textureId=resolved_tex_id,
                textureVersion=texture_version,
                geometryId=geometry_id,
                geometryVersion=geometry_version,
                renderStatus="rejected",
                outputDimensions=ImageBounds(width=out_w, height=out_h),
                maskProvenance=mask_provenance,
                geometryProvenance=geometry_provenance,
                samplingMethod=sampling_mode,
                layout=layout,  # type: ignore[arg-type]
                rotationDegrees=rotation_deg,
                scaleFactor=scale_factor,
                bookmatch=bookmatch,  # type: ignore[arg-type]
                coverageRatio=0.0,
                protectedLeakagePixels=0,
                outsideMaskLeakagePixels=0,
                invalidProjectionPixels=eff_count,
                cacheHit=False,
                processingTimeMs=int((time.perf_counter() - t_total) * 1000),
                warnings=warnings,
                rejectionReasons=rejections,
                validationReport=val_rep,
                timing=RenderTimingBreakdown(
                    maskValidationMs=mask_ms,
                    geometryValidationMs=geom_ms,
                    textureLoadMs=tex_ms,
                    totalMs=int((time.perf_counter() - t_total) * 1000),
                ),
            )
            self._store.put(project_id, resp, None)
            return resp

        # Check full render cache
        mask_hash = hashlib.sha256(eff_mask.tobytes()).hexdigest()[:16]
        prot_hash = (
            hashlib.sha256(work_prot.tobytes()).hexdigest()[:16] if work_prot is not None else "none"
        )
        geom_hash = hashlib.sha256(work_i2p.tobytes()).hexdigest()[:16]
        render_cache_key = (
            f"{original_hash}:{mask_hash}:{prot_hash}:{geom_hash}:{geometry_version}:"
            f"{stone_id}:{resolved_tex_id}:{tex_hash}:{texture_version}:{slab_aspect}:{tex_visibility}:"
            f"{lighting_mode}:{finish_profile}:{contact_shadows_enabled}:{ao_enabled}:{reflection_enabled}:"
            f"{layout}:{rotation_deg}:{scale_factor}:{bookmatch}:{sampling_mode}:{out_w}x{out_h}:p07-v1"
        )
        cached = None if disable_cache else self._cache.get(render_cache_key)
        if cached is not None:
            tpl, cached_rgb = cached
            hit_resp = tpl.model_copy(
                update={
                    "renderId": render_id,
                    "requestId": req_id,
                    "projectId": project_id,
                    "originalImageId": original_image_id,
                    "imageVersion": image_version,
                    "surfaceId": surface_id,
                    "geometryId": geometry_id,
                    "geometryVersion": geometry_version,
                    "textureVersion": texture_version,
                    "outputAssetId": f"rndout-{uuid.uuid4().hex[:12]}",
                    "illuminationAssetId": f"illum-{uuid.uuid4().hex[:10]}" if tpl.illuminationAssetId else None,
                    "contactShadowAssetId": f"cshad-{uuid.uuid4().hex[:10]}" if tpl.contactShadowAssetId else None,
                    "validationReport": tpl.validationReport.model_copy(update={"renderId": render_id}),
                    "cacheHit": True,
                    "processingTimeMs": int((time.perf_counter() - t_total) * 1000),
                    "unlitBaselinePngBase64": tpl.unlitBaselinePngBase64 if include_diagnostics else None,
                    "hardMaskPngBase64": tpl.hardMaskPngBase64 if include_diagnostics else None,
                    "warpedTexturePngBase64": tpl.warpedTexturePngBase64 if include_diagnostics else None,
                    "effectiveMaskPngBase64": tpl.effectiveMaskPngBase64 if include_diagnostics else None,
                    "illuminationMapPngBase64": tpl.illuminationMapPngBase64 if include_diagnostics else None,
                    "contactShadowMapPngBase64": tpl.contactShadowMapPngBase64 if include_diagnostics else None,
                    "ambientOcclusionMapPngBase64": tpl.ambientOcclusionMapPngBase64 if include_diagnostics else None,
                    "specularReflectionMapPngBase64": tpl.specularReflectionMapPngBase64 if include_diagnostics else None,
                }
            )
            self._store.put(project_id, hit_resp, cached_rgb)
            return hit_resp

        # 4. Per-pixel inverse perspective mapping (with reusable projection-map cache)
        t0 = time.perf_counter()
        proj_key = f"{mask_hash}:{prot_hash}:{geom_hash}:{out_w}x{out_h}"
        cached_proj = self._cache.get_projection_map(proj_key)
        if cached_proj is not None:
            ys, xs, u_plane, v_plane, valid_proj_mask = cached_proj
        else:
            ys, xs = np.where(eff_mask > 0)
            pts = np.column_stack(
                [xs.astype(np.float64) + 0.5, ys.astype(np.float64) + 0.5, np.ones(len(xs), dtype=np.float64)]
            )
            plane_h = (work_i2p @ pts.T).T
            w_p = plane_h[:, 2]
            valid_w = np.abs(w_p) > 1e-5
            u_plane = np.zeros(len(xs), dtype=np.float64)
            v_plane = np.zeros(len(xs), dtype=np.float64)
            u_plane[valid_w] = plane_h[valid_w, 0] / w_p[valid_w]
            v_plane[valid_w] = plane_h[valid_w, 1] / w_p[valid_w]
            valid_proj_mask = np.zeros((out_h, out_w), dtype=np.uint8)
            valid_proj_mask[ys[valid_w], xs[valid_w]] = 255
            self._cache.put_projection_map(proj_key, ys, xs, u_plane, v_plane, valid_proj_mask)

        th, tw = tex_rgb.shape[:2]
        map_x, map_y, joint_mask = map_plane_to_texture_coords(
            u_plane=u_plane,
            v_plane=v_plane,
            tex_w=tw,
            tex_h=th,
            slab_aspect=slab_aspect,
            scale_factor=scale_factor,
            rotation_deg=rotation_deg,
            layout=layout,
            bookmatch=bookmatch,
        )
        uv_ms = int((time.perf_counter() - t0) * 1000)

        # 5. Texture sampling (with perspective-dependent mip blending)
        t0 = time.perf_counter()
        pixel_y_norm = ys.astype(np.float32) / max(1.0, float(out_h - 1))
        sampled_px = sample_stone_texture(
            prepared_rgb=tex_rgb,
            map_x=map_x,
            map_y=map_y,
            sampling_mode=sampling_mode,
            joint_mask=joint_mask,
            pixel_y_norm=pixel_y_norm,
        )
        warped_stone = np.zeros_like(work_orig)
        valid_pts = valid_proj_mask[ys, xs] > 0
        warped_stone[ys[valid_pts], xs[valid_pts]] = sampled_px[valid_pts]
        samp_ms = int((time.perf_counter() - t0) * 1000)

        # 5b. Optional Phase 07 material-independent lighting
        unlit_baseline_b64 = None
        lit_report = None
        lit_timings = {"illuminationMs": 0, "contactShadowMs": 0, "reflectionMs": 0}
        lit_diags: dict[str, str | None] = {}
        stone_for_comp = warped_stone
        if lighting_mode == "lit_precision_preview":
            if include_diagnostics:
                unlit_rgb_diag, _ = composite_opaque_material(
                    original_rgb=work_orig,
                    warped_stone_rgb=warped_stone,
                    valid_render_mask=valid_proj_mask,
                    protected_mask=work_prot,
                )
                unlit_baseline_b64 = _encode_png_b64(unlit_rgb_diag)
            scene_lit_key = f"{original_hash}:{mask_hash}:{prot_hash}:{geometry_version}:{out_w}x{out_h}"
            stone_for_comp, lit_report, lit_timings, lit_diags = lighting_service.apply_lighting(
                original_rgb=work_orig,
                warped_stone_rgb=warped_stone,
                target_mask=work_target,
                effective_mask=eff_mask,
                protected_mask=work_prot,
                scene_cache_key=scene_lit_key,
                finish_type=finish_profile,
                contact_shadows_enabled=contact_shadows_enabled,
                ao_enabled=ao_enabled,
                reflection_enabled=reflection_enabled,
                has_baked_glare=has_baked_glare,
                disable_cache=disable_cache,
                include_diagnostics=include_diagnostics,
            )

        # 6. Opaque compositing
        t0 = time.perf_counter()
        final_rgb, hard_rgb = composite_opaque_material(
            original_rgb=work_orig,
            warped_stone_rgb=stone_for_comp,
            valid_render_mask=valid_proj_mask,
            protected_mask=work_prot,
        )
        comp_ms = int((time.perf_counter() - t0) * 1000)

        # 7. Validation
        t0 = time.perf_counter()
        val_rep = validate_render_output(
            render_id=render_id,
            original_rgb=work_orig,
            final_rgb=final_rgb,
            effective_mask=eff_mask,
            protected_mask=work_prot,
            projected_valid_mask=valid_proj_mask,
            source_texture_valid=tex_valid,
            warnings=warnings,
            rejections=rejections,
        )
        val_ms = int((time.perf_counter() - t0) * 1000)

        # 8. Encoding
        t0 = time.perf_counter()
        rendered_b64 = _encode_png_b64(final_rgb)
        hard_b64 = _encode_png_b64(hard_rgb) if include_diagnostics else None
        warped_b64 = _encode_png_b64(warped_stone) if include_diagnostics else None
        eff_b64 = encode_mask_png_base64(eff_mask) if include_diagnostics else None
        enc_ms = int((time.perf_counter() - t0) * 1000)

        total_ms = int((time.perf_counter() - t_total) * 1000)
        resp = RenderGenerateResponse(
            renderId=render_id,
            requestId=req_id,
            projectId=project_id,
            originalImageId=original_image_id,
            imageVersion=image_version,
            surfaceId=surface_id,
            surfaceType=surface_type,
            stoneId=stone_id,
            textureId=resolved_tex_id,
            textureVersion=texture_version,
            geometryId=geometry_id,
            geometryVersion=geometry_version,
            renderStatus=val_rep.renderStatus,
            outputAssetId=f"rndout-{uuid.uuid4().hex[:12]}",
            outputDimensions=ImageBounds(width=out_w, height=out_h),
            rendererVersion="p07-lit-v1" if lighting_mode == "lit_precision_preview" else "p06-unlit-v1",
            lightingMode=lighting_mode,  # type: ignore[arg-type]
            lightingVersion="p07-lit-v1" if lighting_mode == "lit_precision_preview" else None,
            finishProfile=finish_profile,  # type: ignore[arg-type]
            illuminationAssetId=lit_report.illuminationAssetId if lit_report else None,
            contactShadowAssetId=lit_report.contactShadowAssetId if lit_report else None,
            reflectionMethod=lit_report.reflectionMethod if lit_report else None,
            reflectionConfidence=lit_report.reflectionConfidence if lit_report else None,
            opticalWarnings=lit_report.opticalWarnings if lit_report else [],
            lightingValidationReport=lit_report,
            maskProvenance=mask_provenance,
            geometryProvenance=geometry_provenance,
            samplingMethod=sampling_mode,
            layout=layout,  # type: ignore[arg-type]
            rotationDegrees=rotation_deg,
            scaleFactor=scale_factor,
            bookmatch=bookmatch,  # type: ignore[arg-type]
            coverageRatio=val_rep.coverageRatio,
            protectedLeakagePixels=val_rep.protectedLeakagePixels,
            outsideMaskLeakagePixels=val_rep.outsideMaskLeakagePixels,
            invalidProjectionPixels=val_rep.invalidProjectionPixels,
            cacheHit=False,
            processingTimeMs=total_ms,
            warnings=val_rep.warnings,
            rejectionReasons=val_rep.rejectionReasons,
            validationReport=val_rep,
            timing=RenderTimingBreakdown(
                maskValidationMs=mask_ms,
                geometryValidationMs=geom_ms,
                textureLoadMs=tex_ms,
                uvMappingMs=uv_ms,
                textureSamplingMs=samp_ms,
                compositingMs=comp_ms,
                illuminationMs=lit_timings["illuminationMs"],
                contactShadowMs=lit_timings["contactShadowMs"],
                reflectionMs=lit_timings["reflectionMs"],
                validationMs=val_ms,
                encodingMs=enc_ms,
                totalMs=total_ms,
            ),
            renderedPngBase64=rendered_b64,
            unlitBaselinePngBase64=unlit_baseline_b64,
            hardMaskPngBase64=hard_b64,
            warpedTexturePngBase64=warped_b64,
            effectiveMaskPngBase64=eff_b64,
            illuminationMapPngBase64=lit_diags.get("illuminationMapPngBase64"),
            contactShadowMapPngBase64=lit_diags.get("contactShadowMapPngBase64"),
            ambientOcclusionMapPngBase64=lit_diags.get("ambientOcclusionMapPngBase64"),
            specularReflectionMapPngBase64=lit_diags.get("specularReflectionMapPngBase64"),
        )
        self._store.put(project_id, resp, final_rgb)
        if not disable_cache:
            self._cache.put(render_cache_key, resp, final_rgb)
        return resp

    def get_render(self, render_id: str, project_id: str) -> RenderGenerateResponse:
        entry = self._store.get(render_id, project_id)
        if entry is None:
            raise CVServiceError(
                ErrorCode.UNAUTHORIZED_REQUEST,
                "Render result not found, expired, or belongs to a different project.",
                status_code=404,
            )
        return entry.response

    def get_validation(self, render_id: str, project_id: str) -> RenderValidationReport:
        return self.get_render(render_id, project_id).validationReport

    def get_image_png_bytes(self, render_id: str, project_id: str) -> bytes:
        entry = self._store.get(render_id, project_id)
        if entry is None or entry.rendered_rgb is None:
            raise CVServiceError(
                ErrorCode.UNAUTHORIZED_REQUEST,
                "Render image not found, rejected, or belongs to a different project.",
                status_code=404,
            )
        buf = io.BytesIO()
        Image.fromarray(entry.rendered_rgb, mode="RGB").save(buf, format="PNG")
        return buf.getvalue()


rendering_service = PrecisionRenderingService()
