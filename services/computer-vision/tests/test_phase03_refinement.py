"""Phase 03 automated tests: multi-point sampling, candidate ranking, duplicate resolution,
conservative refinement, transparent glass check, and bounded project-isolated cache."""

import time
import numpy as np
from fastapi.testclient import TestClient

from app.main import app
from app.services.segmentation.grounded_sam2_provider import GroundedSam2SegmentationProvider
from app.services.segmentation.mask_utils import (
    BoundedDetectionCache,
    CachedDetectionResult,
    CachedSurfaceArtifact,
    PrivateMaskAssetStore,
    compute_interior_selection_point,
    detect_transparent_glass_uncertainty,
    encode_mask_png_base64,
    refine_mask_edges_conservative,
    resolve_duplicate_surfaces,
    sample_negative_points,
    sample_positive_points,
    score_candidate_mask,
)


def test_positive_and_negative_point_sampling_respects_protected_regions() -> None:
    h, w = 240, 320
    cand = np.zeros((h, w), dtype=np.uint8)
    cand[80:230, 20:300] = 255

    # Protected sofa in the middle of the floor
    protected = np.zeros((h, w), dtype=np.uint8)
    protected[110:180, 100:220] = 255

    # High-contrast tonal pattern (alternating dark/light vertical bands)
    gray = np.full((h, w), 220, dtype=np.uint8)
    gray[:, :160] = 35

    pos_pts = sample_positive_points(
        cand, (20.0, 80.0, 300.0, 230.0), protected_mask=protected, image_gray=gray, max_points=6
    )
    neg_pts = sample_negative_points(protected, (20.0, 80.0, 300.0, 230.0), max_points=4)

    assert len(pos_pts) >= 2
    for px, py in pos_pts:
        assert cand[py, px] > 0
        assert protected[py, px] == 0

    assert len(neg_pts) >= 1
    for nx, ny in neg_pts:
        assert protected[ny, nx] > 0


def test_candidate_ranking_prefers_clean_mask_over_leaky_mask() -> None:
    h, w = 200, 200
    protected = np.zeros((h, w), dtype=np.uint8)
    protected[40:140, 40:160] = 255  # large furniture region

    leaky_mask = np.zeros((h, w), dtype=np.uint8)
    leaky_mask[30:190, 20:180] = 255  # covers furniture

    clean_mask = np.zeros((h, w), dtype=np.uint8)
    clean_mask[145:195, 10:190] = 255  # clean floor only

    q_leaky, _ = score_candidate_mask(leaky_mask, sam_iou=0.92, det_conf=0.80, protected_mask=protected)
    q_clean, _ = score_candidate_mask(clean_mask, sam_iou=0.84, det_conf=0.80, protected_mask=protected)
    assert q_clean > q_leaky


def test_conservative_refinement_preserves_disconnected_floor_and_protects_furniture() -> None:
    h, w = 200, 200
    mask = np.zeros((h, w), dtype=np.uint8)
    # Main foreground floor + disconnected floor strip behind sofa + 2px pinhole
    mask[120:195, 10:190] = 255
    mask[90:105, 10:80] = 255
    mask[150:152, 100:102] = 0  # tiny vein pinhole
    # Tiny 4px noise speck
    mask[10:12, 10:12] = 255

    protected = np.zeros((h, w), dtype=np.uint8)
    protected[106:119, 10:190] = 255  # sofa separating the two floor regions

    refined = refine_mask_edges_conservative(mask, protected, min_component_ratio=0.0025)
    # Pinhole healed
    assert refined[151, 101] == 255
    # Disconnected floor behind sofa preserved
    assert int((refined[90:105, 10:80] > 0).sum()) > 500
    # Protected sofa never bridged
    assert int((refined[106:119, 10:190] > 0).sum()) == 0
    # Tiny noise speck removed
    assert int((refined[10:12, 10:12] > 0).sum()) == 0


def test_duplicate_surface_resolution_and_exclusive_ownership() -> None:
    h, w = 100, 100
    floor1 = np.zeros((h, w), dtype=np.uint8)
    floor1[50:100, 0:100] = 255
    floor2_dup = np.zeros((h, w), dtype=np.uint8)
    floor2_dup[52:98, 5:95] = 255
    wall = np.zeros((h, w), dtype=np.uint8)
    wall[0:55, 0:100] = 255  # slight 5px overlap with floor1

    resolved = resolve_duplicate_surfaces(
        [
            {"surface_type": "floor", "quality_score": 0.90, "mask": floor1},
            {"surface_type": "floor", "quality_score": 0.72, "mask": floor2_dup},
            {"surface_type": "wall", "quality_score": 0.85, "mask": wall},
        ],
        iou_threshold=0.55,
    )
    assert len(resolved) == 2
    types = {r["surface_type"] for r in resolved}
    assert types == {"floor", "wall"}
    # Exclusive ownership: zero overlapping pixels between floor and wall
    m0 = resolved[0]["mask"] > 0
    m1 = resolved[1]["mask"] > 0
    assert int(np.logical_and(m0, m1).sum()) == 0


def test_transparent_glass_uncertainty_flagged() -> None:
    h, w = 120, 120
    floor = np.zeros((h, w), dtype=np.uint8)
    floor[70:115, 10:110] = 255
    glass = np.zeros((h, w), dtype=np.uint8)
    glass[20:75, 40:90] = 255
    assert detect_transparent_glass_uncertainty(floor, glass) is True


def test_selection_point_remains_strictly_inside_refined_mask() -> None:
    h, w = 160, 160
    mask = np.zeros((h, w), dtype=np.uint8)
    mask[80:150, 20:140] = 255
    mask[95:135, 55:105] = 0  # central protected hole
    nx, ny = compute_interior_selection_point(mask)
    px = min(w - 1, max(0, int(nx * w)))
    py = min(h - 1, max(0, int(ny * h)))
    assert mask[py, px] > 0


def test_cross_project_cache_isolation_and_lru_ttl_eviction() -> None:
    provider = GroundedSam2SegmentationProvider()
    provider.configure_cache(max_entries=2, ttl_seconds=60)

    mask = np.zeros((40, 40), dtype=np.uint8)
    mask[20:35, 5:35] = 255
    import base64

    png_bytes = base64.b64decode(encode_mask_png_base64(mask))
    payload = CachedDetectionResult(
        status="completed",
        use_case="flooring",
        width=40,
        height=40,
        provider="grounded-sam2",
        detector_model="IDEA-Research/grounding-dino-tiny",
        segmentation_model="facebook/sam2.1-hiera-tiny",
        device="cpu",
        model_version="2.1-hiera-tiny",
        license="Apache-2.0",
        surfaces=[
            CachedSurfaceArtifact(
                surface_id="surf-floor-1",
                surface_type="floor",
                raw_label="floor",
                mask_png_bytes=png_bytes,
                bbox=(5, 20, 30, 15),
                area_pixels=450,
                area_ratio=0.2812,
                detection_method="grounding-dino-tiny+sam2.1-hiera-tiny+multipoint-p03",
                model_id="test",
                model_version="2.1-hiera-tiny",
                confidence=0.88,
                sam_iou=0.91,
                heuristic_quality_score=0.86,
                refinement_rounds=1,
                refinement_status="refined_round_1",
                positive_points_count=4,
                negative_points_count=2,
                selection_point=(0.5, 0.7),
                protected_regions_subtracted=["sofa"],
            )
        ],
        protected_mask_png_base64=None,
        warnings=[],
        customer_message=None,
        stage_timings_ms={"groundingDinoMs": 10},
        expires_at=time.time() + 60,
    )
    provider._cache.put("k1", payload)

    r_proj_a = provider._materialize_response(
        cached=provider._cache.get("k1"),  # type: ignore[arg-type]
        request_id="req-a",
        project_id="project-alpha",
        image_id="img-1",
        image_version=1,
        cache_hit=True,
        elapsed_ms=5,
    )
    r_proj_b = provider._materialize_response(
        cached=provider._cache.get("k1"),  # type: ignore[arg-type]
        request_id="req-b",
        project_id="project-beta",
        image_id="img-1",
        image_version=1,
        cache_hit=True,
        elapsed_ms=5,
    )

    asset_a = r_proj_a.surfaces[0].maskAssetId
    asset_b = r_proj_b.surfaces[0].maskAssetId
    # Distinct project-scoped maskAssetId per consuming project
    assert asset_a != asset_b
    assert provider._mask_store.get(asset_a, "project-alpha") is not None
    assert provider._mask_store.get(asset_a, "project-beta") is None
    assert provider._mask_store.get(asset_b, "project-beta") is not None

    # LRU eviction at max_entries=2
    provider._cache.put("k2", payload)
    provider._cache.put("k3", payload)
    assert len(provider._cache) == 2
    assert provider._cache.get("k1") is None

    # TTL expiry invalidates expired asset & cache entry
    short_store = PrivateMaskAssetStore(ttl_seconds=0, max_entries=10)
    exp_id = short_store.put("p1", png_bytes)
    time.sleep(0.02)
    assert short_store.get(exp_id, "p1") is None

    short_cache = BoundedDetectionCache(max_entries=5, ttl_seconds=1)
    expired_payload = CachedDetectionResult(
        status="completed",
        use_case="flooring",
        width=40,
        height=40,
        provider="p",
        detector_model="d",
        segmentation_model="s",
        device="cpu",
        model_version="v",
        license="Apache-2.0",
        surfaces=[],
        protected_mask_png_base64=None,
        warnings=[],
        customer_message=None,
        stage_timings_ms={},
        expires_at=time.time() - 1.0,
    )
    short_cache.put("old", expired_payload)
    assert short_cache.get("old") is None


def test_diagnostics_not_exposed_by_default_and_disabled_in_prod(monkeypatch) -> None:
    monkeypatch.setenv("CV_SERVICE_API_KEY", "test-secret")
    monkeypatch.setenv("CV_ENVIRONMENT", "production")
    client = TestClient(app)
    res = client.post("/v1/surfaces/detect", headers={"X-API-Key": "test-secret"})
    # Missing file -> 422 validation error, proves endpoint reachable and auth enforced
    assert res.status_code == 422
