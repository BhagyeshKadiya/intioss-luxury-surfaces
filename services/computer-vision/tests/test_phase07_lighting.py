"""Phase 07 automated tests: Material-independent lighting, contact shadows, finishes & cache-disabled switching."""

from __future__ import annotations

import base64
import io
import os
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

os.environ.setdefault("CV_SERVICE_API_KEY", "test-phase07-key")
os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
_HF_CACHE = Path(__file__).resolve().parents[1] / ".hf_cache"
if _HF_CACHE.exists():
    os.environ.setdefault("CV_SEGMENTATION_CACHE_DIR", str(_HF_CACHE))

from app.core.config import get_settings  # noqa: E402
from app.services.geometry.plane_geometry import (  # noqa: E402
    build_camera_intrinsics,
    compute_depth_plane_homography,
)
from app.services.lighting.ambient_occlusion import estimate_ambient_occlusion  # noqa: E402
from app.services.lighting.color_pipeline import (  # noqa: E402
    linear_to_srgb,
    srgb_to_linear,
)
from app.services.lighting.contact_shadows import estimate_contact_shadows  # noqa: E402
from app.services.lighting.illumination_estimator import estimate_diffuse_illumination  # noqa: E402
from app.services.rendering.precision_renderer import PrecisionRenderingService  # noqa: E402
from app.services.texture.catalog_registry import (  # noqa: E402
    CANONICAL_CATALOG_SLABS,
    get_canonical_slab_path,
)
from app.services.texture.texture_preparation import TexturePreparationService  # noqa: E402


def _make_paired_lighting_fixture(w: int = 480, h: int = 360):
    """Creates 3 paired rooms (veined, tiled, plain) with identical known illumination gradient."""
    target = np.zeros((h, w), dtype=np.uint8)
    pts = np.array([[30, 170], [w - 30, 170], [w - 5, h - 5], [5, h - 5]], dtype=np.int32)
    cv2.fillConvexPoly(target, pts, 255)
    prot = np.zeros((h, w), dtype=np.uint8)
    cv2.rectangle(prot, (170, 200), (310, 300), 255, -1)
    eff = np.where((target > 0) & (prot == 0), 255, 0).astype(np.uint8)

    # Known smooth broad illumination field (left brighter than right)
    gx = np.linspace(1.12, 0.88, w, dtype=np.float32)[None, :]
    gy = np.linspace(0.95, 1.05, h, dtype=np.float32)[:, None]
    true_illum = np.broadcast_to(gx * gy, (h, w)).copy()

    def _apply_illum(albedo_u8: np.ndarray) -> np.ndarray:
        lin = srgb_to_linear(albedo_u8)
        lit_lin = np.clip(lin * true_illum[:, :, None], 0.0, 1.0)
        return linear_to_srgb(lit_lin)

    plain = np.full((h, w, 3), 195, dtype=np.uint8)
    veined = plain.copy()
    for k in range(-3, 14):
        cv2.line(veined, (k * 45, 170), (k * 45 + 150, h - 1), (45, 48, 55), 6)
    tiled = plain.copy()
    for x in range(40, w, 64):
        cv2.line(tiled, (x, 170), (x, h - 1), (70, 70, 75), 3)

    K, _, _ = build_camera_intrinsics(w, h)
    H_p2i, H_i2p, _, _, _ = compute_depth_plane_homography([0.0, 0.45, 0.55], K, eff, w, h)
    assert H_p2i is not None and H_i2p is not None
    return (
        _apply_illum(veined),
        _apply_illum(tiled),
        _apply_illum(plain),
        true_illum,
        target,
        prot,
        eff,
        H_p2i,
        H_i2p,
    )


def test_linear_srgb_round_trip():
    vals = np.arange(0, 256, dtype=np.uint8).reshape(16, 16, 1)
    rgb = np.repeat(vals, 3, axis=2)
    rt = linear_to_srgb(srgb_to_linear(rgb))
    assert np.array_equal(rt, rgb)


def test_paired_old_material_illumination_separation():
    veined, tiled, plain, true_illum, _, _, eff, _, _ = _make_paired_lighting_fixture()
    est_v = estimate_diffuse_illumination(veined, eff)
    est_t = estimate_diffuse_illumination(tiled, eff)
    est_p = estimate_diffuse_illumination(plain, eff)

    eff_b = eff > 0
    lv = est_v.diffuse_map_rgb.mean(axis=2)[eff_b]
    lt = est_t.diffuse_map_rgb.mean(axis=2)[eff_b]
    lp = est_p.diffuse_map_rgb.mean(axis=2)[eff_b]

    # Paired consistency: veined & tiled illumination fields stay close to plain-floor field
    assert float(np.mean(np.abs(lv - lp))) < 0.03
    assert float(np.mean(np.abs(lt - lp))) < 0.03

    # Old vein pattern correlation with recovered illumination must be near zero
    vein_diff = veined.mean(axis=2)[eff_b] - plain.mean(axis=2)[eff_b]
    corr = float(np.corrcoef(vein_diff, lv - lp)[0, 1])
    assert abs(corr) < 0.15


def test_contact_shadows_and_ao_strictly_inside_effective_mask():
    _, _, plain, _, target, prot, eff, _, _ = _make_paired_lighting_fixture()
    c_map = estimate_contact_shadows(eff, prot, shadow_strength=0.6)
    q_map = estimate_ambient_occlusion(target, eff, prot, ao_strength=0.35)

    assert np.all(np.isfinite(c_map)) and np.all(np.isfinite(q_map))
    eff_b = eff > 0
    # Outside effective mask (including protected furniture!) must be exactly 1.0
    assert np.all(c_map[~eff_b] == 1.0)
    assert np.all(q_map[~eff_b] == 1.0)
    # Near furniture base inside eff_b must have subtle darkening (< 0.95)
    assert float(np.min(c_map[eff_b])) < 0.90


def test_cache_disabled_material_switching_and_finish_profiles():
    veined, _, _, _, target, prot, eff, H_p2i, H_i2p = _make_paired_lighting_fixture()
    renderer = PrecisionRenderingService()

    tex_gold = np.full((256, 256, 3), [220, 195, 150], dtype=np.uint8)
    cv2.line(tex_gold, (0, 0), (255, 255), (160, 120, 60), 8)
    tex_thassos = np.full((256, 256, 3), [245, 245, 243], dtype=np.uint8)

    def _run_lit(stone: str, tex: np.ndarray, finish: str, disable_cache: bool):
        return renderer.generate_render(
            original_rgb=veined,
            original_hash="paired-veined-1",
            target_mask=target,
            protected_mask=prot,
            H_p2i=H_p2i,
            H_i2p=H_i2p,
            project_id="p07-test",
            original_image_id="room-1",
            image_version=1,
            surface_id="surf-1",
            surface_type="floor",
            stone_id=stone,
            texture_id=f"tex-{stone}",
            texture_version=1,
            geometry_id="geom-1",
            geometry_version=1,
            lighting_mode="lit_precision_preview",
            finish_profile=finish,
            disable_cache=disable_cache,
            include_diagnostics=True,
            override_texture_rgb=tex,
        )

    r_direct = _run_lit("thassos-white-marble", tex_thassos, "polished", disable_cache=True)
    _ = _run_lit("golden-statuario-marble", tex_gold, "polished", disable_cache=True)
    r_after = _run_lit("thassos-white-marble", tex_thassos, "polished", disable_cache=True)

    assert r_direct.renderStatus == "completed"
    assert r_direct.lightingMode == "lit_precision_preview"
    assert r_direct.protectedLeakagePixels == 0
    assert r_direct.outsideMaskLeakagePixels == 0
    assert r_direct.lightingValidationReport is not None
    assert r_direct.lightingValidationReport.allValuesFinite is True
    assert r_direct.renderedPngBase64 == r_after.renderedPngBase64

    # Finish profiles differ cleanly (polished vs matte)
    r_matte = _run_lit("thassos-white-marble", tex_thassos, "matte", disable_cache=True)
    assert r_matte.finishProfile == "matte"
    assert r_matte.renderedPngBase64 != r_direct.renderedPngBase64

    # Cache hit mints fresh asset IDs
    r_cached_1 = _run_lit("thassos-white-marble", tex_thassos, "polished", disable_cache=False)
    r_cached_2 = _run_lit("thassos-white-marble", tex_thassos, "polished", disable_cache=False)
    assert r_cached_2.cacheHit is True
    assert r_cached_2.renderId != r_cached_1.renderId
    assert r_cached_2.outputAssetId != r_cached_1.outputAssetId


def test_panda_white_inset_fixes_edge_invalid_samples():
    p = get_canonical_slab_path("panda-white")
    assert p is not None
    m = CANONICAL_CATALOG_SLABS["panda-white"]
    svc = TexturePreparationService()
    c = svc.prepare_texture(
        raw_bytes=p.read_bytes(),
        settings=get_settings(),
        project_id="p07-panda",
        stone_id="panda-white",
        source_asset_id="catalog-panda-white",
        is_public_catalog=True,
        slab_width_mm=m["widthMm"],
        slab_height_mm=m["heightMm"],
        slab_thickness_mm=m["thicknessMm"],
        max_edge=1024,
        include_diagnostics=False,
    )
    assert "EDGE_INTERPOLATION_INVALID_SAMPLES" not in c.validationReport.warnings
    assert c.materialValidationStatus == "accepted"
