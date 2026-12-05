"""
Phase 07 Scene Lighting Orchestrator.
Computes or retrieves cached material-independent illumination, contact shadows,
ambient occlusion, and finish-specific specular reflection maps, then composites
in linear-light space.
"""

from __future__ import annotations

import base64
import io
import time
import uuid

import numpy as np
from PIL import Image

from app.services.lighting.ambient_occlusion import estimate_ambient_occlusion
from app.services.lighting.color_pipeline import compose_lit_material_linear
from app.services.lighting.contact_shadows import estimate_contact_shadows
from app.services.lighting.finish_profiles import FinishProfile, get_finish_profile
from app.services.lighting.illumination_estimator import estimate_diffuse_illumination
from app.services.lighting.lighting_store import BoundedLightingCache, CachedSceneLighting
from app.services.lighting.lighting_validation import (
    LightingValidationReport,
    validate_lighting_maps,
)
from app.services.lighting.reflection_estimator import estimate_specular_reflection


def _encode_gray_b64(arr_f32: np.ndarray, vmin: float = 0.0, vmax: float = 1.2) -> str:
    norm = np.clip((arr_f32 - vmin) / max(1e-5, vmax - vmin), 0.0, 1.0)
    u8 = np.clip(np.round(norm * 255.0), 0, 255).astype(np.uint8)
    buf = io.BytesIO()
    Image.fromarray(u8, mode="L").save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("ascii")


class SceneLightingService:
    def __init__(self) -> None:
        self._cache = BoundedLightingCache(max_entries=32, ttl_seconds=3600)

    def apply_lighting(
        self,
        original_rgb: np.ndarray,
        warped_stone_rgb: np.ndarray,
        target_mask: np.ndarray,
        effective_mask: np.ndarray,
        protected_mask: np.ndarray | None,
        scene_cache_key: str,
        finish_type: str = "polished",
        contact_shadows_enabled: bool = True,
        ao_enabled: bool = True,
        reflection_enabled: bool | None = None,
        has_baked_glare: bool = False,
        disable_cache: bool = False,
        include_diagnostics: bool = False,
    ) -> tuple[
        np.ndarray,
        LightingValidationReport,
        dict[str, int],
        dict[str, str | None],
    ]:
        t_all = time.perf_counter()
        profile: FinishProfile = get_finish_profile(
            finish_type=finish_type,
            contact_shadows_enabled=contact_shadows_enabled,
            ao_enabled=ao_enabled,
            reflection_enabled=reflection_enabled,
        )

        full_key = (
            f"{scene_cache_key}:{profile.finish_type}:{profile.contact_shadow_strength}:"
            f"{profile.ambient_occlusion_strength}:{profile.reflection_enabled}:{has_baked_glare}:p07-lit-v1"
        )
        cached = None if disable_cache else self._cache.get(full_key)

        illum_ms = 0
        shadow_ms = 0
        refl_ms = 0

        if cached is not None:
            entry = cached
        else:
            t0 = time.perf_counter()
            illum = estimate_diffuse_illumination(
                original_rgb=original_rgb,
                effective_mask=effective_mask,
                illumination_strength=profile.illumination_strength,
            )
            illum_ms = int((time.perf_counter() - t0) * 1000)

            t0 = time.perf_counter()
            c_map = estimate_contact_shadows(
                effective_mask=effective_mask,
                protected_mask=protected_mask,
                shadow_strength=profile.contact_shadow_strength,
                light_direction_xy=illum.light_direction_xy,
            )
            q_map = estimate_ambient_occlusion(
                target_mask=target_mask,
                effective_mask=effective_mask,
                protected_mask=protected_mask,
                ao_strength=profile.ambient_occlusion_strength,
            )
            shadow_ms = int((time.perf_counter() - t0) * 1000)

            t0 = time.perf_counter()
            s_map, refl_conf, refl_method = estimate_specular_reflection(
                original_rgb=original_rgb,
                effective_mask=effective_mask,
                finish=profile,
                has_baked_glare=has_baked_glare,
            )
            refl_ms = int((time.perf_counter() - t0) * 1000)

            opt_warns = list(illum.warnings)
            if has_baked_glare:
                opt_warns.append("SOURCE_BAKED_SPECULAR_HIGHLIGHTS")

            entry = CachedSceneLighting(
                illumination_asset_id=f"illum-{uuid.uuid4().hex[:10]}",
                contact_shadow_asset_id=f"cshad-{uuid.uuid4().hex[:10]}",
                L_diffuse=illum.diffuse_map_rgb,
                C_contact=c_map,
                Q_ao=q_map,
                S_specular=s_map,
                illumination_method=illum.method,
                reflection_method=refl_method,
                illumination_conf=illum.confidence,
                reflection_conf=refl_conf,
                warnings=opt_warns,
                expires_at=time.time() + 3600,
            )
            if not disable_cache:
                self._cache.put(full_key, entry)

        lit_stone_rgb, clipped_ratio = compose_lit_material_linear(
            stone_srgb_u8=warped_stone_rgb,
            L_diffuse=entry.L_diffuse,
            C_contact=entry.C_contact,
            Q_ao=entry.Q_ao,
            S_specular=entry.S_specular,
            effective_mask=effective_mask,
        )

        # Mint fresh per-request asset IDs even on cache hit
        illum_id = f"illum-{uuid.uuid4().hex[:10]}"
        cshad_id = f"cshad-{uuid.uuid4().hex[:10]}"
        report = validate_lighting_maps(
            illumination_asset_id=illum_id,
            contact_shadow_asset_id=cshad_id,
            lighting_mode="lit_precision_preview",
            finish_profile=profile.finish_type,
            illumination_method=entry.illumination_method,
            reflection_method=entry.reflection_method,
            illumination_conf=entry.illumination_conf,
            reflection_conf=entry.reflection_conf,
            L_diffuse=entry.L_diffuse,
            C_contact=entry.C_contact,
            Q_ao=entry.Q_ao,
            S_specular=entry.S_specular,
            clipped_ratio=clipped_ratio,
            optical_warnings=entry.warnings,
        )

        diag_maps: dict[str, str | None] = {
            "illuminationMapPngBase64": None,
            "contactShadowMapPngBase64": None,
            "ambientOcclusionMapPngBase64": None,
            "specularReflectionMapPngBase64": None,
        }
        if include_diagnostics:
            diag_maps["illuminationMapPngBase64"] = _encode_gray_b64(
                entry.L_diffuse.mean(axis=2), vmin=0.7, vmax=1.25
            )
            diag_maps["contactShadowMapPngBase64"] = _encode_gray_b64(
                entry.C_contact, vmin=0.4, vmax=1.0
            )
            diag_maps["ambientOcclusionMapPngBase64"] = _encode_gray_b64(
                entry.Q_ao, vmin=0.65, vmax=1.0
            )
            diag_maps["specularReflectionMapPngBase64"] = _encode_gray_b64(
                entry.S_specular.mean(axis=2), vmin=0.0, vmax=0.20
            )

        timings = {
            "illuminationMs": illum_ms,
            "contactShadowMs": shadow_ms,
            "reflectionMs": refl_ms,
            "lightingTotalMs": int((time.perf_counter() - t_all) * 1000),
        }
        return (lit_stone_rgb, report, timings, diag_maps)


lighting_service = SceneLightingService()
