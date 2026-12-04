"""Phase 05 automated tests: Geometry contract hardening + Stone Texture Preparation Engine."""

from __future__ import annotations

import io
import json
import os
from pathlib import Path

import cv2
import numpy as np
from fastapi.testclient import TestClient
from PIL import Image, ImageCms

os.environ.setdefault("CV_SERVICE_API_KEY", "test-phase05-key")
os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
_HF_CACHE = Path(__file__).resolve().parents[1] / ".hf_cache"
if _HF_CACHE.exists():
    os.environ.setdefault("CV_SEGMENTATION_CACHE_DIR", str(_HF_CACHE))

from app.main import app  # noqa: E402
from app.services.geometry.plane_geometry import (  # noqa: E402
    build_camera_intrinsics,
    compute_depth_plane_homography,
    render_diagnostic_grid,
    validate_homography_and_roundtrip,
)
from app.services.texture.color_management import load_color_managed_rgb  # noqa: E402
from app.services.texture.slab_geometry import (  # noqa: E402
    estimate_slab_corners,
    extract_clean_interior_crop,
    generate_bookmatch_image,
    is_valid_convex_quad,
    order_quad_corners,
    rectify_slab_perspective,
)
from app.services.texture.texture_preparation import PrivateTextureStore  # noqa: E402
from app.services.texture.texture_validation import compute_material_fidelity  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parents[3]
HEADERS = {"X-API-Key": "test-phase05-key"}
client = TestClient(app)


def _make_synthetic_slab_png(
    w: int = 800,
    h: int = 600,
    quad: np.ndarray | None = None,
    with_stand: bool = False,
    with_alpha: bool = False,
) -> bytes:
    img = np.full((h, w, 3), 24, dtype=np.uint8)
    if quad is None:
        quad = np.array([[100, 80], [700, 95], [680, 520], [115, 505]], dtype=np.int32)
    slab_tex = np.full((h, w, 3), 235, dtype=np.uint8)
    # Add natural-looking grey/gold veins
    for k in range(8):
        pt1 = (50 + k * 70, 40)
        pt2 = (120 + k * 65, h - 40)
        cv2.line(slab_tex, pt1, pt2, (140, 132, 120), 4)
    mask = np.zeros((h, w), dtype=np.uint8)
    cv2.fillConvexPoly(mask, quad, 255)
    img[mask > 0] = slab_tex[mask > 0]

    if with_stand:
        cv2.rectangle(img, (220, h - 55), (270, h - 5), (50, 40, 35), -1)
        cv2.rectangle(img, (520, h - 55), (570, h - 5), (50, 40, 35), -1)

    if with_alpha:
        rgba = np.dstack([img, np.where(mask > 0, 255, 0).astype(np.uint8)])
        pil = Image.fromarray(rgba, mode="RGBA")
    else:
        pil = Image.fromarray(img, mode="RGB")
    buf = io.BytesIO()
    pil.save(buf, format="PNG")
    return buf.getvalue()


# ---------------------------------------------------------------------------
# 1. Phase 04 Geometry Contract Hardening Tests
# ---------------------------------------------------------------------------


def test_geometry_homography_full_precision_round_trip():
    img_w, img_h = 1280, 720
    mask = np.zeros((img_h, img_w), dtype=np.uint8)
    pts = np.array([[200, 400], [1080, 400], [1260, 710], [20, 710]], dtype=np.int32)
    cv2.fillConvexPoly(mask, pts, 255)
    K, _, _ = build_camera_intrinsics(img_w, img_h)
    H_p2i, H_i2p, _, _, _ = compute_depth_plane_homography([0.0, 0.45, 0.55], K, mask, img_w, img_h)
    assert H_p2i is not None and H_i2p is not None

    # Serialize through JSON without 6-decimal truncation
    payload = json.loads(json.dumps({"p2i": H_p2i.tolist(), "i2p": H_i2p.tolist()}))
    P2I = np.array(payload["p2i"], dtype=np.float64)
    I2P = np.array(payload["i2p"], dtype=np.float64)

    ok, cond, rms, domain = validate_homography_and_roundtrip(P2I, I2P, mask)
    assert ok is True
    assert cond is not None and cond < 1e6
    assert rms is not None and rms < 0.01, f"Expected sub-0.01px round-trip RMS with float64, got {rms}"
    assert domain is not None


def test_diagnostic_grid_measures_actual_pixel_leakage():
    img = np.zeros((240, 320, 3), dtype=np.uint8)
    mask = np.zeros((240, 320), dtype=np.uint8)
    cv2.rectangle(mask, (40, 120), (280, 220), 255, -1)
    prot = np.zeros((240, 320), dtype=np.uint8)
    cv2.rectangle(prot, (120, 140), (180, 200), 255, -1)
    eff_mask = np.where((mask > 0) & (prot == 0), 255, 0).astype(np.uint8)

    K, _, _ = build_camera_intrinsics(320, 240)
    _, H_i2p, _, _, _ = compute_depth_plane_homography([0.0, 0.45, 0.55], K, eff_mask, 320, 240)
    assert H_i2p is not None

    rendered, cov_ratio, prot_leak_px, out_leak_px = render_diagnostic_grid(
        img, eff_mask, prot, H_i2p
    )
    assert rendered.shape == img.shape
    assert cov_ratio >= 0.99
    assert out_leak_px == 0
    assert prot_leak_px == 0


# ---------------------------------------------------------------------------
# 2. Phase 05 Controlled Texture Engine Tests
# ---------------------------------------------------------------------------


def test_corner_ordering_and_convex_quad_validation():
    raw = np.array([[680, 520], [100, 80], [115, 505], [700, 95]], dtype=np.float32)
    ordered = order_quad_corners(raw)
    assert ordered[0][0] < ordered[1][0]  # TL.x < TR.x
    assert ordered[0][1] < ordered[3][1]  # TL.y < BL.y
    assert is_valid_convex_quad(ordered, 800, 600) is True

    # Self-intersecting bowtie quad must be rejected
    bowtie = np.array([[100, 100], [600, 500], [600, 100], [100, 500]], dtype=np.float32)
    assert is_valid_convex_quad(bowtie, 800, 600) is False


def test_rectification_no_upscale_and_clean_interior_crop():
    quad = np.array([[120, 90], [680, 110], [650, 500], [130, 490]], dtype=np.int32)
    mask = np.zeros((600, 800), dtype=np.uint8)
    cv2.fillConvexPoly(mask, quad, 255)
    rgb = np.full((600, 800, 3), 220, dtype=np.uint8)
    cv2.line(rgb, (200, 150), (580, 430), (110, 105, 95), 6)

    ok, corners, rel, _ = estimate_slab_corners(mask)
    assert ok and corners is not None and rel > 0.90

    rect, _, (ow, oh), aspect, verified = rectify_slab_perspective(
        rgb, corners, slab_width_mm=3000.0, slab_height_mm=2000.0, max_edge=1024
    )
    assert verified is True
    assert abs(aspect - 1.5) < 1e-3
    assert ow <= 600  # must not upscale beyond apparent source crop width
    assert rect.shape[:2] == (oh, ow)

    interior, _ = extract_clean_interior_crop(rgb, mask, margin_ratio=0.06)
    assert interior.shape[0] > 200 and interior.shape[1] > 200

    hist_corr, ssim = compute_material_fidelity(interior, rect)
    assert hist_corr > 0.80
    assert 0.0 <= ssim <= 1.0


def test_icc_color_management_and_alpha_detection():
    # Create an sRGB image via Pillow ImageCms and verify RGB preservation
    srgb_prof = ImageCms.createProfile("sRGB")
    icc_bytes = ImageCms.ImageCmsProfile(srgb_prof).tobytes()
    arr = np.full((128, 128, 3), [210, 195, 175], dtype=np.uint8)
    pil = Image.fromarray(arr, mode="RGB")
    buf = io.BytesIO()
    pil.save(buf, format="PNG", icc_profile=icc_bytes)

    out_pil, cs, has_alpha = load_color_managed_rgb(buf.getvalue())
    assert cs.startswith("sRGB")
    assert has_alpha is False
    out_arr = np.asarray(out_pil)
    assert np.max(np.abs(out_arr.astype(np.int16) - arr.astype(np.int16))) <= 2

    # Transparent PNG detection
    alpha_bytes = _make_synthetic_slab_png(with_alpha=True)
    _, _, has_alpha_flag = load_color_managed_rgb(alpha_bytes)
    assert has_alpha_flag is True


def test_bookmatch_deterministic_mirroring():
    base = np.zeros((64, 96, 3), dtype=np.uint8)
    base[:, :48] = [200, 180, 160]
    base[:, 48:] = [80, 70, 60]

    two = generate_bookmatch_image(base, "two_slab")
    assert two.shape == (64, 192, 3)
    assert np.array_equal(two[:, :96], base)
    assert np.array_equal(two[:, 96:], np.fliplr(base))

    four = generate_bookmatch_image(base, "four_slab")
    assert four.shape == (128, 192, 3)
    assert np.array_equal(four[:64, :96], base)
    assert np.array_equal(four[64:, :96], np.flipud(base))
    assert np.array_equal(four[64:, 96:], np.flipud(np.fliplr(base)))


def test_private_texture_cross_project_isolation():
    store = PrivateTextureStore(max_entries=8)
    from app.schemas.surfaces import ImageBounds
    from app.schemas.texture import (
        PhysicalSlabDimensions,
        PreparedTextureContract,
        TextureValidationReport,
    )

    contract = PreparedTextureContract(
        textureId="tex-priv-1",
        stoneId="custom",
        sourceAssetId="asset-1",
        sourceImageHash="hash-1",
        sourceImageDimensions=ImageBounds(width=512, height=512),
        sourceAssetType="full_slab_photograph",
        textureDimensions=ImageBounds(width=512, height=512),
        physicalSlabDimensions=PhysicalSlabDimensions(aspectRatio=1.0),
        materialValidationStatus="accepted",
        validationReport=TextureValidationReport(
            textureId="tex-priv-1",
            materialValidationStatus="accepted",
            sourceAssetType="full_slab_photograph",
            slabDetectionConfidence=0.95,
            boundaryReliability=0.95,
            cornersValid=True,
            backgroundLeakageRatio=0.0,
            standExclusionVerified=True,
            alphaOpaqueVerified=True,
            usableWidth=512,
            usableHeight=512,
        ),
        createdAt="2026-12-04T00:00:00Z",
        processingTimeMs=10,
    )
    rgb = np.full((64, 64, 3), 200, dtype=np.uint8)
    store.put("proj-A", False, contract, rgb)
    assert store.get("tex-priv-1", "proj-A") is not None
    assert store.get("tex-priv-1", "proj-B") is None  # Cross-project blocked


# ---------------------------------------------------------------------------
# 3. Real INTIOSS Slab Inference & Rejection API Tests
# ---------------------------------------------------------------------------


def test_api_prepare_real_thassos_slab_and_bookmatch():
    slab_path = REPO_ROOT / "public" / "images" / "stones" / "thassos" / "thassos-slab.png"
    assert slab_path.exists()
    with open(slab_path, "rb") as f:
        res = client.post(
            "/v1/textures/prepare",
            headers=HEADERS,
            files={"file": ("thassos-slab.png", f, "image/png")},
            data={
                "projectId": "pytest-p05",
                "stoneId": "thassos-white-marble",
                "sourceAssetId": "catalog-thassos-white-marble",
                "isPublicCatalog": "true",
                "slabWidthMm": "2900",
                "slabHeightMm": "1730",
                "slabThicknessMm": "20",
                "maxEdge": "1024",
                "includeDiagnostics": "true",
            },
        )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["materialValidationStatus"] == "accepted"
    assert body["dimensionsVerified"] is True
    assert body["colorSpace"].startswith("sRGB")
    assert body["alphaStatus"] == "opaque_rgb"
    assert body["preparedTexturePngBase64"]
    assert body["validationReport"]["cornersValid"] is True
    assert body["validationReport"]["backgroundLeakageRatio"] <= 0.02

    tex_id = body["textureId"]

    # Cache hit on identical request
    with open(slab_path, "rb") as f:
        res_cached = client.post(
            "/v1/textures/prepare",
            headers=HEADERS,
            files={"file": ("thassos-slab.png", f, "image/png")},
            data={
                "projectId": "pytest-p05",
                "stoneId": "thassos-white-marble",
                "sourceAssetId": "catalog-thassos-white-marble",
                "isPublicCatalog": "true",
                "slabWidthMm": "2900",
                "slabHeightMm": "1730",
                "slabThicknessMm": "20",
                "maxEdge": "1024",
            },
        )
    assert res_cached.status_code == 200
    assert res_cached.json()["cacheHit"] is True

    # Bookmatch 2-slab preview
    bm_res = client.post(
        f"/v1/textures/{tex_id}/bookmatch-preview",
        headers=HEADERS,
        data={"projectId": "pytest-p05", "arrangement": "two_slab"},
    )
    assert bm_res.status_code == 200
    bm_body = bm_res.json()
    assert bm_body["isSimulatedDigitalBookmatch"] is True
    assert bm_body["dimensions"]["width"] > body["textureDimensions"]["width"]
    assert bm_body["dimensions"]["width"] <= 1280


def test_api_rejects_installed_room_photograph():
    room_path = REPO_ROOT / "public" / "images" / "stones" / "statuario" / "statuario-flooring.png"
    assert room_path.exists()
    with open(room_path, "rb") as f:
        res = client.post(
            "/v1/textures/prepare",
            headers=HEADERS,
            files={"file": ("statuario-flooring.png", f, "image/png")},
            data={
                "projectId": "pytest-p05",
                "stoneId": "statuario-marble",
                "sourceAssetId": "room-statuario",
                "isPublicCatalog": "false",
            },
        )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["sourceAssetType"] == "installed_architectural_photograph"
    assert body["materialValidationStatus"] == "rejected"
    assert "INSTALLED_ROOM_NOT_SLAB" in body["validationReport"]["rejectionReasons"]
