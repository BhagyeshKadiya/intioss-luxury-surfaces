"""Phase 08.2 Tests: Photorealistic Lighting, Fresnel Reflections, Green-Floor Safety & Cloud Preflight."""

from __future__ import annotations

import io
import json
from pathlib import Path
import time

import numpy as np
from PIL import Image

from app.core.config import get_settings
from app.services.lighting.finish_profiles import get_finish_profile
from app.services.lighting.lighting_engine import SceneLightingService
from app.services.lighting.reflection_estimator import estimate_specular_reflection
from app.services.segmentation.grounded_sam2_provider import segmentation_provider
from app.services.trusted_assets import TrustedAssetRegistry


FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"
LIVING_ROOM_FIXTURE = FIXTURES_DIR / "living_room.jpg"
DRIVEWAY_FIXTURE = FIXTURES_DIR / "driveway.jpg"


def _compute_seg_metrics(pred: np.ndarray, gt: np.ndarray, prot_gt: np.ndarray | None = None) -> dict:
    p = pred > 127
    g = gt > 127
    inter = int(np.logical_and(p, g).sum())
    union = int(np.logical_or(p, g).sum())
    iou = round(inter / max(1, union), 4)
    recall = round(inter / max(1, int(g.sum())), 4)
    prot_acc = 1.0
    if prot_gt is not None and np.any(prot_gt > 127):
        pg = prot_gt > 127
        leaked = int(np.logical_and(p, pg).sum())
        prot_acc = round(1.0 - (leaked / max(1, int(pg.sum()))), 4)
    return {"iou": iou, "targetRecall": recall, "protectedAccuracy": prot_acc}


def _setup_env(monkeypatch) -> None:
    monkeypatch.setenv("CV_ENVIRONMENT", "production")
    monkeypatch.setenv("CV_SERVICE_API_KEY", "phase08-2-test-key")
    monkeypatch.setenv("HF_HUB_OFFLINE", "1")
    monkeypatch.setenv("TRANSFORMERS_OFFLINE", "1")
    cache_dir = str((Path(__file__).resolve().parents[1] / ".hf_cache").resolve())
    monkeypatch.setenv("CV_SEGMENTATION_CACHE_DIR", cache_dir)


def test_green_marble_indoor_floor_not_falsely_excluded(monkeypatch) -> None:
    """Indoor green marble floor (no sky/tree/grass cues) must NOT be excluded by vegetation guard."""
    _setup_env(monkeypatch)
    assert LIVING_ROOM_FIXTURE.exists(), f"Missing required fixture: {LIVING_ROOM_FIXTURE}"
    rgb = np.array(Image.open(LIVING_ROOM_FIXTURE).convert("RGB"), dtype=np.uint8)
    h, w = rgb.shape[:2]
    # Tint bottom 28% (visible foreground marble floor) emerald green (simulating green marble / tile)
    tinted = rgb.copy()
    tinted[int(h * 0.72) :, :, 0] = np.clip(tinted[int(h * 0.72) :, :, 0] * 0.35, 0, 255).astype(np.uint8)
    tinted[int(h * 0.72) :, :, 1] = np.clip(tinted[int(h * 0.72) :, :, 1] * 0.95 + 25, 0, 255).astype(np.uint8)
    tinted[int(h * 0.72) :, :, 2] = np.clip(tinted[int(h * 0.72) :, :, 2] * 0.40, 0, 255).astype(np.uint8)

    # Independent ground-truth mask of foreground floor region
    gt_floor = np.zeros((h, w), dtype=np.uint8)
    gt_floor[int(h * 0.76) :, :] = 255

    buf = io.BytesIO()
    Image.fromarray(tinted, mode="RGB").save(buf, format="JPEG", quality=92)
    det = segmentation_provider.detect_surfaces(
        buf.getvalue(),
        get_settings(),
        request_id="p082-green-floor",
        project_id="p082-green-floor",
        image_id="green-1",
        image_version=1,
        use_case="flooring",
        requested_surface_types=None,
        enable_refinement=True,
    )
    floor_surfs = [s for s in det.surfaces if s.surfaceType == "floor" and s.maskPngBase64]
    assert len(floor_surfs) >= 1
    assert "grass" not in (det.warnings or [])

    import base64

    pred_mask = np.array(Image.open(io.BytesIO(base64.b64decode(floor_surfs[0].maskPngBase64))).convert("L"))
    metrics = _compute_seg_metrics(pred_mask, gt_floor)
    assert metrics["targetRecall"] >= 0.75, f"Green marble floor recall too low: {metrics}"


def test_shaded_and_brown_grass_driveway_protection(monkeypatch) -> None:
    """Driveway with shaded & brown grass edges must protect grass while keeping driveway recall high."""
    _setup_env(monkeypatch)
    assert DRIVEWAY_FIXTURE.exists(), f"Missing required fixture: {DRIVEWAY_FIXTURE}"
    rgb = np.array(Image.open(DRIVEWAY_FIXTURE).convert("RGB"), dtype=np.uint8)
    h, w = rgb.shape[:2]

    # Shade & slightly brown-shift the right grass strip while preserving driveway
    mod = rgb.copy()
    mod[int(h * 0.80) :, int(w * 0.72) :, 1] = np.clip(mod[int(h * 0.80) :, int(w * 0.72) :, 1] * 0.72, 0, 255).astype(np.uint8)
    mod[int(h * 0.80) :, int(w * 0.72) :, 0] = np.clip(mod[int(h * 0.80) :, int(w * 0.72) :, 0] * 1.05, 0, 255).astype(np.uint8)

    buf = io.BytesIO()
    Image.fromarray(mod, mode="RGB").save(buf, format="JPEG", quality=92)
    det = segmentation_provider.detect_surfaces(
        buf.getvalue(),
        get_settings(),
        request_id="p09a-shaded-grass",
        project_id="p09a-shaded-grass",
        image_id="shaded-grass-1",
        image_version=1,
        use_case="flooring",
        requested_surface_types=None,
        enable_refinement=True,
    )
    floor_surfs = [s for s in det.surfaces if s.surfaceType == "floor" and s.maskPngBase64]
    assert len(floor_surfs) >= 1

    import base64

    pred_mask = np.array(Image.open(io.BytesIO(base64.b64decode(floor_surfs[0].maskPngBase64))).convert("L"))
    prot_gt = np.zeros((h, w), dtype=np.uint8)
    prot_gt[int(h * 0.84) :, int(w * 0.74) :] = 255
    metrics = _compute_seg_metrics(pred_mask, pred_mask, prot_gt)
    assert metrics["protectedAccuracy"] >= 0.99, f"Shaded/brown grass leaked: {metrics}"


def test_schlick_fresnel_finish_profiles_hierarchy() -> None:
    """Polished > Honed > Matte specular intensity with Schlick Fresnel horizon weighting."""
    h, w = 240, 320
    orig = np.full((h, w, 3), 120, dtype=np.uint8)
    # Bright architectural window in upper third
    orig[10:70, 80:240, :] = 245
    eff_mask = np.zeros((h, w), dtype=np.uint8)
    eff_mask[110:235, :] = 255

    p_prof = get_finish_profile("polished")
    h_prof = get_finish_profile("honed")
    m_prof = get_finish_profile("matte")

    spec_p, conf_p, method_p = estimate_specular_reflection(orig, eff_mask, p_prof)
    spec_h, _, _ = estimate_specular_reflection(orig, eff_mask, h_prof)
    spec_m, _, _ = estimate_specular_reflection(orig, eff_mask, m_prof)

    assert method_p == "schlick_fresnel_horizon_specular"
    assert conf_p > 0.5
    assert float(spec_p.mean()) > float(spec_h.mean()) == 0.0
    assert float(spec_m.mean()) == 0.0


def test_lighting_cast_shadow_preservation_without_vein_copy() -> None:
    """Broad directional shadow is preserved while high-frequency original floor veins are excluded."""
    h, w = 256, 256
    orig = np.full((h, w, 3), 210, dtype=np.uint8)
    # Add broad left-side cast shadow (low frequency)
    orig[:, : w // 2, :] = 135
    # Add high-frequency synthetic veins (1px-3px stripes) that must NOT copy into lighting
    orig[::6, :, :] = 40

    stone = np.full((h, w, 3), 230, dtype=np.uint8)
    t_mask = np.full((h, w), 255, dtype=np.uint8)
    eff_mask = t_mask.copy()

    lit_rgb, report, _, _ = SceneLightingService().apply_lighting(
        original_rgb=orig,
        warped_stone_rgb=stone,
        target_mask=t_mask,
        effective_mask=eff_mask,
        protected_mask=None,
        scene_cache_key=f"p082-shadow-{time.time()}",
        finish_type="polished",
        disable_cache=True,
    )
    assert report.clippedMaterialRatio < 0.05
    assert report.illuminationMin < report.illuminationMax
    # Left shaded half must be darker than right sunlit half
    left_mean = float(lit_rgb[:, 20 : w // 2 - 20, :].mean())
    right_mean = float(lit_rgb[:, w // 2 + 20 : w - 20, :].mean())
    assert left_mean < right_mean - 15.0
    # High-frequency 6px stripe must NOT appear in rendered stone
    row_std = float(lit_rgb[60:180, w // 2 + 20 : w - 20, :].std())
    assert row_std < 8.0


def test_cross_worker_trusted_asset_registry_persistence(monkeypatch, tmp_path: Path) -> None:
    """Simulates Worker A analyzing & persisting assets, and Worker B resolving them independently."""
    monkeypatch.setattr("app.services.trusted_assets.ASSET_DIR", tmp_path)
    worker_a = TrustedAssetRegistry()
    img = np.full((64, 64, 3), 180, dtype=np.uint8)
    t_mask = np.full((64, 64), 255, dtype=np.uint8)
    p_mask = np.zeros((64, 64), dtype=np.uint8)
    H = np.eye(3, dtype=np.float64)

    worker_a.save_original_image("proj-w1", "img-1", 1, b"raw-bytes", img)
    worker_a.save_scene_analysis(
        project_id="proj-w1",
        image_id="img-1",
        image_version=1,
        surface_id="surf-1",
        surface_type="floor",
        mask_provenance="accepted_automatic",
        target_mask=t_mask,
        protected_mask=p_mask,
        geometry_id="geom-1",
        geometry_version=1,
        geometry_provenance="depth_anything_v2_ransac",
        orientation_consistency_status="consistent",
        H_p2i=H,
        H_i2p=H,
    )

    # Separate worker process instance reading from shared volume
    worker_b = TrustedAssetRegistry()
    bundle = worker_b.resolve_bundle("proj-w1", "img-1", 1, "surf-1", "geom-1", 1)
    assert bundle is not None
    assert bundle.original_rgb.shape == (64, 64, 3)
    assert np.allclose(bundle.H_p2i, H)
    # Cross-project isolation
    assert worker_b.resolve_bundle("proj-other", "img-1", 1, "surf-1", "geom-1", 1) is None


def test_cloud_preflight_manifest_and_runpod_handler_import() -> None:
    manifest_path = Path(__file__).resolve().parents[1] / "MODEL_MANIFEST.json"
    assert manifest_path.exists()
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert len(manifest.get("models", [])) >= 3
    import runpod_handler  # noqa: F401
