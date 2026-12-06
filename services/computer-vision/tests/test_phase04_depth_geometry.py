"""Phase 04 automated tests: controlled pinhole geometry fixtures, depth validation,
homography round-trip, full-mask grid coverage, security/ownership, and real model inference."""

import io
from pathlib import Path
import numpy as np
from PIL import Image
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.errors import CVServiceError
from app.main import app
from app.services.depth.depth_anything_provider import depth_provider
from app.services.geometry.geometry_service import geometry_service
from app.services.geometry.plane_geometry import (
    evaluate_floor_geometry,
    validate_homography_and_roundtrip,
)
from app.services.segmentation.mask_utils import encode_mask_png_base64


def _make_controlled_floor_fixture(
    w: int = 320, h: int = 240, noise_std: float = 0.002
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Generates a mathematically exact pinhole floor plane with foreground sofa cutout."""
    rgb = np.full((h, w, 3), 200, dtype=np.uint8)
    target = np.zeros((h, w), dtype=np.uint8)
    target[120:h, :] = 255

    protected = np.zeros((h, w), dtype=np.uint8)
    protected[140:185, 90:230] = 255  # foreground sofa

    # Exact inverse depth for camera at height H=1.5m looking horizontally: 1/Z = (y - cy) / (fy * H)
    fy = w / (2.0 * np.tan(np.deg2rad(30.0)))
    cy = h / 2.0
    ys = np.arange(h, dtype=np.float32)[:, None]
    inv_d = np.maximum(0.05, (ys - cy) / (fy * 1.5))
    depth = np.repeat(inv_d, w, axis=1).astype(np.float32)
    if noise_std > 0:
        rng = np.random.default_rng(7)
        depth = depth + rng.normal(0.0, noise_std, size=depth.shape).astype(np.float32)
    valid = np.full((h, w), 255, dtype=np.uint8)
    return (rgb, depth, valid, target, protected)


def test_controlled_pinhole_plane_homography_and_full_mask_grid() -> None:
    rgb, depth, valid, target, protected = _make_controlled_floor_fixture()
    res = evaluate_floor_geometry(
        rgb_img=rgb,
        depth_f32=depth,
        valid_depth_mask=valid,
        target_mask=target,
        protected_mask=protected,
        surface_type="floor",
    )
    assert res.status == "completed"
    assert res.plane_fit_metrics is not None
    assert res.plane_fit_metrics.inlierRatio >= 0.90
    assert res.quality_indicators.roundTripErrorPx is not None
    assert res.quality_indicators.roundTripErrorPx < 0.5
    assert res.quality_indicators.fullMaskCoverageRatio >= 0.995
    assert res.quality_indicators.protectedLeakagePixels == 0
    assert res.quality_indicators.outsideMaskLeakagePixels == 0
    ok_h, _, _, _ = validate_homography_and_roundtrip(res.h_plane_to_image, res.h_image_to_plane, target)
    assert ok_h is True


def test_invalid_and_degenerate_depth_and_nonplanar_rejection() -> None:
    rgb, _, _, target, protected = _make_controlled_floor_fixture()
    h, w = rgb.shape[:2]

    # >50% NaN depth
    nan_depth = np.full((h, w), np.nan, dtype=np.float32)
    ok_nan, _, ratio_nan, _, warns_nan = depth_provider.validate_depth_output(nan_depth, w, h)
    assert ok_nan is False
    assert ratio_nan == 0.0
    assert "EXCESSIVE_INVALID_DEPTH" in warns_nan

    # Constant depth
    const_depth = np.full((h, w), 2.5, dtype=np.float32)
    ok_c, _, _, _, warns_c = depth_provider.validate_depth_output(const_depth, w, h)
    assert ok_c is False
    assert "DEGENERATE_CONSTANT_DEPTH" in warns_c

    # Upside-down / non-planar depth slope rejected by floor geometry
    ys = np.arange(h, dtype=np.float32)[:, None]
    bad_depth = np.repeat(10.0 - 0.05 * ys, w, axis=1).astype(np.float32)
    valid = np.full((h, w), 255, dtype=np.uint8)
    res_bad = evaluate_floor_geometry(rgb, bad_depth, valid, target, protected, "floor")
    assert res_bad.status == "failed"

    # Unsupported surface type ("ceiling")
    res_wall = evaluate_floor_geometry(rgb, bad_depth, valid, target, protected, "ceiling")
    assert res_wall.status == "unsupported_surface"


def test_geometry_security_ownership_version_and_capabilities(monkeypatch) -> None:
    monkeypatch.setenv("CV_SERVICE_API_KEY", "phase04-secret")
    client = TestClient(app)

    # Capabilities & readiness
    caps = client.get("/v1/capabilities").json()["capabilities"]
    assert caps["depthEstimation"] is True
    assert caps["perspectiveEstimation"] is True
    assert caps["materialRendering"] is True

    # Unauthenticated depth/geometry rejected
    assert client.post("/v1/depth/estimate").status_code == 401
    assert client.post("/v1/geometry/estimate").status_code == 401

    # Unapproved depth model blocked
    bad_settings = Settings(depth_model_id="unapproved/depth-model")
    try:
        depth_provider.load_model(bad_settings)
        assert False, "Expected MODEL_LICENSE_NOT_APPROVED"
    except CVServiceError as exc:
        assert exc.status_code == 403

    # Cross-project maskAssetId & maskVersion mismatch rejected
    rgb = np.full((64, 64, 3), 180, dtype=np.uint8)
    buf_img = io.BytesIO()
    Image.fromarray(rgb).save(buf_img, format="PNG")
    mask = np.zeros((64, 64), dtype=np.uint8)
    mask[32:, :] = 255
    import base64

    mask_bytes = base64.b64decode(encode_mask_png_base64(mask))
    from app.services.segmentation.grounded_sam2_provider import segmentation_provider

    owned_asset = segmentation_provider._mask_store.put("proj-owner", mask_bytes)
    try:
        geometry_service.estimate_geometry(
            raw_image_bytes=buf_img.getvalue(),
            settings=Settings(),
            request_id="r1",
            project_id="proj-attacker",
            image_id="im1",
            image_version=1,
            surface_id="s1",
            surface_type="floor",
            mask_provenance="accepted_automatic",
            mask_asset_id=owned_asset,
        )
        assert False, "Expected cross-project 403"
    except CVServiceError as exc:
        assert exc.status_code == 403

    try:
        geometry_service.estimate_geometry(
            raw_image_bytes=buf_img.getvalue(),
            settings=Settings(),
            request_id="r2",
            project_id="proj-owner",
            image_id="im1",
            image_version=1,
            surface_id="s1",
            surface_type="floor",
            mask_provenance="accepted_automatic",
            target_mask_bytes=mask_bytes,
            expected_mask_version="wronghash",
        )
        assert False, "Expected maskVersion mismatch 409"
    except CVServiceError as exc:
        assert exc.status_code == 409


def test_real_depth_anything_v2_small_inference_and_cache() -> None:
    repo_root = Path(__file__).resolve().parents[3]
    img_path = repo_root / "public/images/stones/statuario/statuario-flooring.png"
    assert img_path.exists()
    raw_bytes = img_path.read_bytes()
    settings = Settings(
        segmentation_cache_dir=str(Path(__file__).resolve().parents[1] / ".hf_cache"),
        cpu_threads=4,
    )
    depth_provider._cache.clear()

    resp1, depth_arr, valid_mask = depth_provider.predict_depth(
        raw_bytes=raw_bytes,
        settings=settings,
        request_id="real-depth-1",
        project_id="proj-a",
        image_id="statuario",
        image_version=1,
    )
    assert resp1.status == "completed"
    assert resp1.cacheHit is False
    assert resp1.modelRevision == "5426e4f0f36572d16453bbda7a8389317b1bef99"
    assert depth_arr.shape == (resp1.imageDimensions.height, resp1.imageDimensions.width)
    # Nearer bottom floor has higher inverse depth than upper room/wall
    assert float(depth_arr[-150:, :].mean()) > float(depth_arr[:150, :].mean())

    # Cache hit for different project mints distinct depthAssetId
    resp2, _, _ = depth_provider.predict_depth(
        raw_bytes=raw_bytes,
        settings=settings,
        request_id="real-depth-2",
        project_id="proj-b",
        image_id="statuario",
        image_version=1,
    )
    assert resp2.cacheHit is True
    assert resp2.depthAssetId != resp1.depthAssetId
    assert depth_provider._depth_store.get_array(resp1.depthAssetId, "proj-b") is None
    assert depth_provider._depth_store.get_array(resp2.depthAssetId, "proj-b") is not None
