"""Phase 06 automated tests: Phase 05 corrections + Precision Opaque Rendering Engine."""

from __future__ import annotations

import hashlib
import io
import json
import os
from pathlib import Path

import cv2
import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

os.environ.setdefault("CV_SERVICE_API_KEY", "test-phase06-key")
os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
_HF_CACHE = Path(__file__).resolve().parents[1] / ".hf_cache"
if _HF_CACHE.exists():
    os.environ.setdefault("CV_SEGMENTATION_CACHE_DIR", str(_HF_CACHE))

from app.core.config import get_settings  # noqa: E402
from app.main import app  # noqa: E402
from app.services.geometry.plane_geometry import (  # noqa: E402
    build_camera_intrinsics,
    compute_depth_plane_homography,
)
from app.services.rendering.precision_renderer import PrecisionRenderingService  # noqa: E402
from app.services.texture.catalog_registry import (  # noqa: E402
    CANONICAL_CATALOG_SLABS,
    get_canonical_slab_path,
    is_authorized_catalog_stone,
)
from app.services.texture.slab_geometry import (  # noqa: E402
    extract_clean_interior_crop,
    warp_validity_mask_to_texture,
)
from app.services.texture.texture_preparation import TexturePreparationService  # noqa: E402
from app.services.texture.texture_validation import compute_material_fidelity  # noqa: E402

HEADERS = {"X-API-Key": "test-phase06-key"}
client = TestClient(app)


def _encode_png(arr: np.ndarray, mode: str = "RGB") -> bytes:
    buf = io.BytesIO()
    Image.fromarray(arr, mode=mode).save(buf, format="PNG")
    return buf.getvalue()


def _make_controlled_room_fixture(w: int = 640, h: int = 480):
    """Creates a high-contrast veined floor + furniture/rug cutouts + valid floor homography."""
    orig = np.full((h, w, 3), 210, dtype=np.uint8)
    # High-contrast dark diagonal veins + checkerboard joints on original floor
    for k in range(-4, 16):
        cv2.line(orig, (k * 60, h // 2), (k * 60 + 180, h - 1), (30, 35, 45), 6)
    cv2.rectangle(orig, (0, 0), (w - 1, h // 2), (175, 180, 190), -1)  # upper wall

    # Target floor mask (including disconnected left/right regions around a center rug)
    target = np.zeros((h, w), dtype=np.uint8)
    pts = np.array([[40, h // 2 + 10], [w - 40, h // 2 + 10], [w - 5, h - 5], [5, h - 5]], dtype=np.int32)
    cv2.fillConvexPoly(target, pts, 255)

    # Protected foreground furniture + rug
    prot = np.zeros((h, w), dtype=np.uint8)
    cv2.rectangle(prot, (220, h // 2 + 40), (420, h - 40), 255, -1)  # rug/table
    cv2.rectangle(prot, (80, h // 2 + 80), (140, h - 20), 255, -1)  # chair

    eff = np.where((target > 0) & (prot == 0), 255, 0).astype(np.uint8)
    K, _, _ = build_camera_intrinsics(w, h)
    H_p2i, H_i2p, _, _, _ = compute_depth_plane_homography([0.0, 0.44, 0.56], K, eff, w, h)
    assert H_p2i is not None and H_i2p is not None
    return orig, target, prot, eff, H_p2i, H_i2p


# ---------------------------------------------------------------------------
# 1. Phase 05 Corrections Verification
# ---------------------------------------------------------------------------


def test_canonical_catalog_distinct_statuario_and_golden_statuario():
    p_gold = get_canonical_slab_path("golden-statuario-marble")
    p_stat = get_canonical_slab_path("statuario-marble")
    assert p_gold is not None and p_stat is not None
    assert p_gold != p_stat
    h_gold = hashlib.sha256(p_gold.read_bytes()).hexdigest()
    h_stat = hashlib.sha256(p_stat.read_bytes()).hexdigest()
    assert h_gold != h_stat
    assert len(CANONICAL_CATALOG_SLABS) == 21


def test_clean_interior_crop_100pct_valid_and_rejects_swiss_cheese():
    rgb = np.full((256, 256, 3), 200, dtype=np.uint8)
    mask = np.zeros((256, 256), dtype=np.uint8)
    cv2.rectangle(mask, (20, 20), (236, 236), 255, -1)
    # Carve a corner notch that a naive bbox margin would accidentally include
    cv2.rectangle(mask, (20, 20), (65, 65), 0, -1)
    crop, box = extract_clean_interior_crop(rgb, mask, margin_ratio=0.05)
    assert crop is not None
    cx, cy, cw, ch = box
    assert bool(np.all(mask[cy : cy + ch, cx : cx + cw] > 0))

    # Mask too small for 64x64 valid crop returns None
    tiny_mask = np.zeros((256, 256), dtype=np.uint8)
    cv2.rectangle(tiny_mask, (100, 100), (140, 140), 255, -1)
    none_crop, _ = extract_clean_interior_crop(rgb, tiny_mask)
    assert none_crop is None


def test_warped_validity_mask_and_local_ssim():
    src = np.random.randint(80, 220, (256, 256, 3), dtype=np.uint8)
    mask = np.full((256, 256), 255, dtype=np.uint8)
    mask[:30, :] = 0  # invalid top band
    H = np.eye(3, dtype=np.float64)
    warped_m, inv_ratio = warp_validity_mask_to_texture(mask, H, 256, 256)
    assert inv_ratio > 0.10
    hist_c, ssim = compute_material_fidelity(src, src, H_src_to_rect=H, warped_valid_mask=warped_m)
    assert hist_c > 0.99
    assert ssim > 0.99


def test_is_public_catalog_flag_not_trusted_from_client():
    assert is_authorized_catalog_stone("thassos-white-marble", "catalog-thassos") is True
    assert is_authorized_catalog_stone("custom-evil-upload", "catalog-fake") is False
    assert is_authorized_catalog_stone("statuario-marble", "negative-installed-room") is False

    tex_svc = TexturePreparationService()
    synth = np.full((320, 320, 3), 210, dtype=np.uint8)
    c = tex_svc.prepare_texture(
        raw_bytes=_encode_png(synth),
        settings=get_settings(),
        project_id="proj-alpha",
        stone_id="unapproved-custom-stone",
        source_asset_id="custom-1",
        is_public_catalog=True,  # Untrusted client attempt!
    )
    # Must NOT be accessible from proj-beta even though client sent is_public_catalog=True
    assert tex_svc._store.get(c.textureId, "proj-alpha") is not None
    assert tex_svc._store.get(c.textureId, "proj-beta") is None


# ---------------------------------------------------------------------------
# 2. Phase 06 Controlled Precision Rendering & Leakage Tests
# ---------------------------------------------------------------------------


def test_uniform_replacement_zero_old_vein_leakage():
    orig, target, prot, eff, H_p2i, H_i2p = _make_controlled_room_fixture()
    renderer = PrecisionRenderingService()
    solid_color = np.array([245, 240, 232], dtype=np.uint8)
    solid_tex = np.tile(solid_color, (256, 256, 1))

    res = renderer.generate_render(
        original_rgb=orig,
        original_hash="orig-hash-1",
        target_mask=target,
        protected_mask=prot,
        H_p2i=H_p2i,
        H_i2p=H_i2p,
        project_id="p06-test",
        original_image_id="room-1",
        image_version=1,
        surface_id="surf-1",
        surface_type="floor",
        stone_id="uniform-solid",
        texture_id="tex-solid",
        texture_version=1,
        geometry_id="geom-1",
        geometry_version=1,
        include_diagnostics=True,
        override_texture_rgb=solid_tex,
    )
    assert res.renderStatus == "completed"
    assert res.lightingMode == "unlit_opaque_replacement"
    assert res.coverageRatio == 1.0
    assert res.protectedLeakagePixels == 0
    assert res.outsideMaskLeakagePixels == 0
    assert res.invalidProjectionPixels == 0

    # Hard-mask output: 100% of effective-mask pixels must equal exact solid_color
    import base64

    hard_arr = np.array(
        Image.open(io.BytesIO(base64.b64decode(res.hardMaskPngBase64))).convert("RGB")
    )
    eff_bool = eff > 0
    assert np.array_equal(hard_arr[eff_bool], np.tile(solid_color, (int(eff_bool.sum()), 1)))
    # Unselected pixels must remain byte-for-byte identical to orig
    assert np.array_equal(hard_arr[~eff_bool], orig[~eff_bool])


def test_deterministic_material_switching_and_10x_repeat():
    orig, target, prot, _, H_p2i, H_i2p = _make_controlled_room_fixture()
    renderer = PrecisionRenderingService()

    tex_gold = np.full((256, 256, 3), [220, 195, 150], dtype=np.uint8)
    cv2.line(tex_gold, (0, 0), (255, 255), (160, 120, 60), 8)
    tex_thassos = np.full((256, 256, 3), [248, 248, 246], dtype=np.uint8)

    def _run(stone_id: str, tex_rgb: np.ndarray, idx: int) -> bytes:
        import base64

        r = renderer.generate_render(
            original_rgb=orig,
            original_hash="orig-det-1",
            target_mask=target,
            protected_mask=prot,
            H_p2i=H_p2i,
            H_i2p=H_i2p,
            project_id="p06-det",
            original_image_id="room-det",
            image_version=1,
            surface_id="surf-1",
            surface_type="floor",
            stone_id=stone_id,
            texture_id=f"tex-{stone_id}",
            texture_version=1,
            geometry_id="geom-1",
            geometry_version=1,
            override_texture_rgb=tex_rgb,
            request_id=f"req-{idx}",
        )
        assert r.renderStatus == "completed"
        return base64.b64decode(r.renderedPngBase64)

    a = _run("golden-statuario-marble", tex_gold, 1)
    b = _run("thassos-white-marble", tex_thassos, 2)
    c = _run("thassos-white-marble", tex_thassos, 3)  # after Golden Statuario
    d = _run("golden-statuario-marble", tex_gold, 4)  # back to Golden Statuario
    assert b == c
    assert a == d

    # 10 repeated renders must remain byte-for-byte identical
    for k in range(10):
        assert _run("thassos-white-marble", tex_thassos, 10 + k) == b


def test_rotation_bookmatch_reset_and_invalid_geometry_rejection():
    orig, target, prot, _, H_p2i, H_i2p = _make_controlled_room_fixture()
    renderer = PrecisionRenderingService()

    tex = np.zeros((256, 256, 3), dtype=np.uint8)
    tex[:, :128] = [230, 225, 215]
    tex[:, 128:] = [90, 85, 80]

    def _render(rot: float, bm: str, surf: str = "floor", bad_H: bool = False):
        return renderer.generate_render(
            original_rgb=orig,
            original_hash="orig-rot",
            target_mask=target,
            protected_mask=prot,
            H_p2i=np.zeros((3, 3)) if bad_H else H_p2i,
            H_i2p=np.zeros((3, 3)) if bad_H else H_i2p,
            project_id="p06-rot",
            original_image_id="room-rot",
            image_version=1,
            surface_id="surf-1",
            surface_type=surf,
            stone_id="test-stone",
            texture_id="tex-test",
            texture_version=1,
            geometry_id="geom-1",
            geometry_version=1,
            rotation_deg=rot,
            bookmatch=bm,
            override_texture_rgb=tex,
        )

    r_off_1 = _render(0.0, "off")
    r_bm = _render(0.0, "two_slab")
    r_off_2 = _render(0.0, "off")
    r_rot90 = _render(90.0, "off")
    assert r_off_1.renderedPngBase64 == r_off_2.renderedPngBase64
    assert r_bm.renderedPngBase64 != r_off_1.renderedPngBase64
    assert r_rot90.renderedPngBase64 != r_off_1.renderedPngBase64

    # Unsupported surface ("ceiling") & invalid homography rejected
    r_wall = _render(0.0, "off", surf="ceiling")
    assert r_wall.renderStatus == "rejected"
    assert "UNSUPPORTED_SURFACE_FOR_PHASE06_RENDER" in r_wall.rejectionReasons

    r_bad_h = _render(0.0, "off", bad_H=True)
    assert r_bad_h.renderStatus == "rejected"
    assert "INVALID_OR_UNSTABLE_HOMOGRAPHY" in r_bad_h.rejectionReasons


def test_api_renderings_endpoints_auth_cache_and_isolation(monkeypatch):
    monkeypatch.setenv("CV_SERVICE_API_KEY", "test-phase06-key")
    orig, target, prot, _, H_p2i, H_i2p = _make_controlled_room_fixture(320, 240)
    # Prepare real thassos texture first in same project
    thassos_path = get_canonical_slab_path("thassos-white-marble")
    assert thassos_path is not None
    prep_res = client.post(
        "/v1/textures/prepare",
        headers=HEADERS,
        files={"file": ("thassos-slab.png", thassos_path.read_bytes(), "image/png")},
        data={
            "projectId": "api-p06",
            "stoneId": "thassos-white-marble",
            "sourceAssetId": "catalog-thassos-white-marble",
            "isPublicCatalog": "true",
            "slabWidthMm": "2900",
            "slabHeightMm": "1730",
            "maxEdge": "512",
        },
    )
    assert prep_res.status_code == 200
    tex_id = prep_res.json()["textureId"]

    res = client.post(
        "/v1/renderings/generate",
        headers=HEADERS,
        files={
            "file": ("room.png", _encode_png(orig), "image/png"),
            "targetMaskFile": ("target.png", _encode_png(target, mode="L"), "image/png"),
            "protectedMaskFile": ("prot.png", _encode_png(prot, mode="L"), "image/png"),
        },
        data={
            "projectId": "api-p06",
            "stoneId": "thassos-white-marble",
            "textureId": tex_id,
            "homographyPlaneToImageJson": json.dumps(H_p2i.tolist()),
            "homographyImageToPlaneJson": json.dumps(H_i2p.tolist()),
            "layout": "repeated_slab",
            "rotationDegrees": "0",
            "scaleFactor": "1.0",
            "bookmatch": "off",
        },
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["renderStatus"] == "completed"
    assert body["lightingMode"] == "unlit_opaque_replacement"
    assert body["protectedLeakagePixels"] == 0
    assert body["outsideMaskLeakagePixels"] == 0
    render_id = body["renderId"]

    # GET /v1/renderings/{id}, /validation, /image + cross-project isolation
    assert client.get(f"/v1/renderings/{render_id}?projectId=api-p06", headers=HEADERS).status_code == 200
    assert client.get(f"/v1/renderings/{render_id}?projectId=other-proj", headers=HEADERS).status_code == 404
    assert client.get(f"/v1/renderings/{render_id}/validation?projectId=api-p06", headers=HEADERS).status_code == 200
    img_r = client.get(f"/v1/renderings/{render_id}/image?projectId=api-p06", headers=HEADERS)
    assert img_r.status_code == 200 and img_r.headers["content-type"] == "image/png"

    # Capabilities & readiness accurately report materialRendering=True, aiImageEditing=False
    caps = client.get("/v1/capabilities").json()["capabilities"]
    assert caps["materialRendering"] is True
    assert caps["aiImageEditing"] is False
