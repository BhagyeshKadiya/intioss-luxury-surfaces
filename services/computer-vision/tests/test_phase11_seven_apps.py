"""
Phase 11 Tests — All Seven Applications, Geometry, Texture Prewarm, and End-to-End Rendering.
"""

from __future__ import annotations

import base64
import io
from pathlib import Path

import numpy as np
from PIL import Image

from app.core.config import get_settings
from app.services.depth.depth_anything_provider import depth_provider
from app.services.geometry.plane_geometry import (
    SUPPORTED_SURFACE_TYPES,
    evaluate_surface_geometry,
)
from app.services.rendering.precision_renderer import rendering_service
from app.services.segmentation.grounded_sam2_provider import segmentation_provider
from app.services.segmentation.taxonomy import APPLICATION_RULES, normalize_use_case_key
from app.services.texture.catalog_registry import (
    CANONICAL_CATALOG_SLABS,
    load_persisted_catalog_texture,
)
from app.services.texture.texture_preparation import texture_service
from app.services.trusted_assets import trusted_assets

FIXTURES = Path(__file__).resolve().parent / "fixtures"

SEVEN_APPS = (
    "flooring",
    "bathroom",
    "wall-cladding-interior",
    "wall-cladding-exterior",
    "table-top",
    "kitchen-countertop",
    "exterior-flooring",
)


def _decode_mask(b64_str: str) -> np.ndarray:
    raw = base64.b64decode(b64_str)
    return (np.array(Image.open(io.BytesIO(raw)).convert("L")) > 127).astype(np.uint8) * 255


def test_all_seven_applications_taxonomy_production_focus():
    for app_key in SEVEN_APPS:
        assert app_key in APPLICATION_RULES
        rule = APPLICATION_RULES[app_key]
        assert rule.production_focus is True
        assert len(rule.allowed_targets) >= 1
        assert len(rule.detector_prompts) >= 5

    assert normalize_use_case_key("Flooring") == "flooring"
    assert normalize_use_case_key("Bathroom") == "bathroom"
    assert normalize_use_case_key("Wall Cladding — Interior") == "wall-cladding-interior"
    assert normalize_use_case_key("Wall Cladding — Exterior") == "wall-cladding-exterior"
    assert normalize_use_case_key("Table Top") == "table-top"
    assert normalize_use_case_key("Kitchen Countertop") == "kitchen-countertop"
    assert normalize_use_case_key("Exterior Flooring") == "exterior-flooring"


def test_geometry_engine_supports_vertical_and_elevated_surfaces():
    for st in ("floor", "wall", "exterior_wall", "tabletop", "table", "countertop", "vanity"):
        assert st in SUPPORTED_SURFACE_TYPES

    h, w = 240, 320
    rgb = np.full((h, w, 3), 180, dtype=np.uint8)
    depth = np.linspace(0.2, 0.9, h, dtype=np.float32)[:, None] * np.ones((1, w), dtype=np.float32)
    valid = np.ones((h, w), dtype=np.uint8) * 255
    mask = np.zeros((h, w), dtype=np.uint8)
    mask[40:200, 40:280] = 255
    prot = np.zeros((h, w), dtype=np.uint8)

    for st in ("wall", "exterior_wall", "tabletop", "countertop", "vanity"):
        res = evaluate_surface_geometry(rgb, depth, valid, mask, prot, st)
        assert res.h_plane_to_image is not None, f"Missing H_p2i for {st}"
        assert res.h_image_to_plane is not None, f"Missing H_i2p for {st}"
        assert res.quality_indicators.fullMaskCoverageRatio >= 0.85


def _run_e2e_app_fixture(
    fixture_name: str,
    use_case: str,
    expected_surface_types: tuple[str, ...],
    stone_id: str = "statuario-marble",
):
    img_path = FIXTURES / fixture_name
    assert img_path.exists(), f"Missing fixture {img_path}"
    raw_bytes = img_path.read_bytes()
    settings = get_settings()
    proj_id = f"test-p11-{use_case}"
    img_id = f"img-{use_case}"

    pil = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    orig_rgb = np.array(pil, dtype=np.uint8)
    trusted_assets.save_original_image(proj_id, img_id, 1, raw_bytes, orig_rgb)

    rule = APPLICATION_RULES[use_case]
    det = segmentation_provider.detect_surfaces(
        raw_bytes=raw_bytes,
        settings=settings,
        request_id=f"req-{use_case}",
        project_id=proj_id,
        image_id=img_id,
        image_version=1,
        use_case=use_case,
        requested_surface_types=list(rule.allowed_targets),
        enable_refinement=True,
    )
    matches = [s for s in det.surfaces if s.surfaceType in expected_surface_types and s.maskPngBase64]
    assert len(matches) >= 1, f"No matching surface for {use_case} on {fixture_name}: got {[s.surfaceType for s in det.surfaces]}"

    primary = matches[0]
    t_mask = _decode_mask(primary.maskPngBase64)
    p_mask = _decode_mask(det.protectedMaskPngBase64) if det.protectedMaskPngBase64 else np.zeros_like(t_mask)
    assert int((t_mask > 0).sum()) > 500
    assert int(np.logical_and(t_mask > 0, p_mask > 0).sum()) == 0, "Protected pixels leaked into target mask"

    _, depth_f32, valid_depth = depth_provider.predict_depth(
        raw_bytes=raw_bytes,
        settings=settings,
        request_id=f"req-d-{use_case}",
        project_id=proj_id,
        image_id=img_id,
        image_version=1,
        include_previews=False,
    )
    geom = evaluate_surface_geometry(orig_rgb, depth_f32, valid_depth, t_mask, p_mask, primary.surfaceType)
    assert geom.h_plane_to_image is not None and geom.h_image_to_plane is not None

    loaded_tex = texture_service.get_texture_with_rgb(None, "public-catalog", stone_id=stone_id)
    assert loaded_tex is not None
    tex_contract, tex_rgb = loaded_tex

    import hashlib
    orig_hash = hashlib.sha256(raw_bytes).hexdigest()
    rendered = rendering_service.generate_render(
        original_rgb=orig_rgb,
        original_hash=orig_hash,
        target_mask=t_mask,
        protected_mask=p_mask,
        H_p2i=geom.h_plane_to_image,
        H_i2p=geom.h_image_to_plane,
        project_id=proj_id,
        original_image_id=img_id,
        image_version=1,
        surface_id=primary.surfaceId,
        surface_type=primary.surfaceType,
        stone_id=stone_id,
        texture_id=tex_contract.textureId,
        texture_version=1,
        geometry_id=f"geom-{use_case}",
        geometry_version=1,
        override_texture_rgb=tex_rgb,
        override_texture_aspect=float(tex_rgb.shape[1]) / max(1.0, float(tex_rgb.shape[0])),
        finish_profile="polished",
        lighting_mode="lit_precision_preview",
        include_diagnostics=False,
    )
    assert rendered.renderStatus in ("completed", "needs_review"), f"Rejected: {rendered.rejectionReasons}"
    assert rendered.renderedPngBase64
    rendered_rgb = np.array(
        Image.open(io.BytesIO(base64.b64decode(rendered.renderedPngBase64))).convert("RGB"),
        dtype=np.uint8,
    )
    assert rendered_rgb.shape == orig_rgb.shape

    # Ensure protected regions remain identical to original outside seam/AA halo
    if int((p_mask > 0).sum()) > 0:
        prot_bool = p_mask > 0
        diff_prot = np.abs(rendered_rgb[prot_bool].astype(np.int16) - orig_rgb[prot_bool].astype(np.int16)).mean()
        assert diff_prot < 2.0, f"Protected object region altered for {use_case}: diff={diff_prot}"


def test_p11_flooring_stairs_e2e():
    _run_e2e_app_fixture("flooring_stairs.jpg", "flooring", ("floor",))


def test_p11_bathroom_e2e():
    _run_e2e_app_fixture("bathroom_luxury.jpg", "bathroom", ("floor", "wall", "vanity"))


def test_p11_interior_cladding_e2e():
    _run_e2e_app_fixture("interior_cladding_tv.jpg", "wall-cladding-interior", ("wall",))


def test_p11_exterior_cladding_e2e():
    _run_e2e_app_fixture("exterior_cladding_villa.jpg", "wall-cladding-exterior", ("exterior_wall", "wall"))


def test_p11_table_top_e2e():
    _run_e2e_app_fixture("tabletop_dining.jpg", "table-top", ("tabletop", "table"))


def test_p11_kitchen_countertop_e2e():
    _run_e2e_app_fixture("kitchen_countertop.jpg", "kitchen-countertop", ("countertop",))


def test_p11_exterior_flooring_e2e():
    _run_e2e_app_fixture("driveway.jpg", "exterior-flooring", ("floor",))


def test_negative_sky_rejected_for_flooring_and_tabletop():
    # Pure blue sky / foliage negative image should not produce valid floor or tabletop
    h, w = 384, 512
    sky = np.zeros((h, w, 3), dtype=np.uint8)
    sky[: h // 2, :] = [135, 206, 235]
    sky[h // 2 :, :] = [34, 139, 34]
    buf = io.BytesIO()
    Image.fromarray(sky).save(buf, format="JPEG")
    raw = buf.getvalue()
    settings = get_settings()

    for uc, targets in (("flooring", ["floor"]), ("table-top", ["tabletop", "table"])):
        det = segmentation_provider.detect_surfaces(
            raw_bytes=raw,
            settings=settings,
            request_id=f"neg-{uc}",
            project_id="test-neg",
            image_id="sky-grass",
            image_version=1,
            use_case=uc,
            requested_surface_types=targets,
            enable_refinement=True,
        )
        matched = [s for s in det.surfaces if s.surfaceType in targets]
        assert len(matched) == 0


def test_catalog_prewarm_registry_coverage():
    assert len(CANONICAL_CATALOG_SLABS) >= 15
    # Verify at least core canonical stones are loadable from persisted registry or canonical path
    for sid in ("statuario-marble", "tiffany-green", "panda-white"):
        loaded = texture_service.get_texture_with_rgb(None, "public-catalog", stone_id=sid)
        assert loaded is not None
        persisted = load_persisted_catalog_texture(sid)
        assert persisted is not None
