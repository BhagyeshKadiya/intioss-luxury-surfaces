"""Phase 08.1 Acceptance & Ground-Truth Regression Tests."""

from __future__ import annotations

import hashlib
import io
from pathlib import Path
import time

from fastapi.testclient import TestClient
import numpy as np
from PIL import Image

from app.core.config import get_settings
from app.main import app
from app.services.segmentation.taxonomy import APPLICATION_RULES, map_raw_label_to_taxonomy
from app.services.texture.catalog_registry import CANONICAL_CATALOG_SLABS, get_canonical_slab_path


API_KEY = "phase08-1-test-key"
DRIVEWAY_IMG = Path(
    r"C:\Users\DC\.gemini\antigravity\brain\66c021b9-6157-4880-a93a-64cb3a6d4113\.user_uploaded\media_1796382664867_0959f7ff.jpg"
)


def _setup_env(monkeypatch) -> None:
    monkeypatch.setenv("CV_ENVIRONMENT", "production")
    monkeypatch.setenv("CV_SERVICE_API_KEY", API_KEY)
    monkeypatch.setenv("HF_HUB_OFFLINE", "1")
    monkeypatch.setenv("TRANSFORMERS_OFFLINE", "1")
    cache_dir = str((Path(__file__).resolve().parents[1] / ".hf_cache").resolve())
    monkeypatch.setenv("CV_SEGMENTATION_CACHE_DIR", cache_dir)


def test_grass_taxonomy_protected_for_flooring_and_exterior() -> None:
    assert map_raw_label_to_taxonomy("grass") == "grass"
    assert map_raw_label_to_taxonomy("lawn") == "grass"
    assert map_raw_label_to_taxonomy("shrub") == "grass"
    for uc in ("flooring", "exterior-flooring"):
        rule = APPLICATION_RULES[uc]
        assert "grass" in rule.protected_classes
    assert "grass" in APPLICATION_RULES["exterior-flooring"].detector_prompts
    assert "lawn" in APPLICATION_RULES["exterior-flooring"].detector_prompts


def test_canonical_stone_ids_and_distinct_source_hashes() -> None:
    required = [
        "thassos-white-marble",
        "golden-statuario-marble",
        "statuario-marble",
        "panda-white",
        "montano-pulchiano-marble",
    ]
    hashes: set[str] = set()
    for slug in required:
        assert slug in CANONICAL_CATALOG_SLABS
        p = get_canonical_slab_path(slug)
        assert p is not None and p.exists(), f"Missing slab for {slug}"
        h = hashlib.sha256(p.read_bytes()).hexdigest()
        hashes.add(h)
    assert len(hashes) == len(required)


def test_negative_exterior_sky_foliage_scene_rejected_for_flooring(monkeypatch) -> None:
    """Synthetic negative exterior scene (pure sky + green grass, no stone floor) must not accept a fake floor."""
    _setup_env(monkeypatch)
    client = TestClient(app)

    # Top half blue sky, bottom half bright green lawn
    arr = np.zeros((320, 480, 3), dtype=np.uint8)
    arr[:160, :, :] = [110, 175, 240]
    arr[160:, :, :] = [45, 165, 55]
    buf = io.BytesIO()
    Image.fromarray(arr, mode="RGB").save(buf, format="JPEG")

    res = client.post(
        "/v1/surfaces/detect",
        headers={"X-API-Key": API_KEY},
        data={"projectId": "neg-ext-1", "useCase": "flooring", "surfaceTypes": "floor"},
        files={"file": ("sky_lawn_only.jpg", buf.getvalue(), "image/jpeg")},
    )
    assert res.status_code == 200, res.text
    body = res.json()
    floor_surfs = [s for s in body.get("surfaces", []) if s.get("surfaceType") == "floor"]
    assert len(floor_surfs) == 0


def test_driveway_zero_grass_leakage_and_readiness_ready(monkeypatch) -> None:
    """Verify driveway protects grass/lawn (zero grass replacement) and /ready reports 'ready' after inference."""
    _setup_env(monkeypatch)
    client = TestClient(app)

    assert DRIVEWAY_IMG.exists(), f"Missing driveway photo: {DRIVEWAY_IMG}"
    raw = DRIVEWAY_IMG.read_bytes()
    project_id = f"proj-driveway-p081-{int(time.time())}"

    sub = client.post(
        "/v1/jobs/analyze-space",
        headers={"X-API-Key": API_KEY},
        data={"projectId": project_id, "imageId": "img-driveway", "imageVersion": "1", "useCase": "flooring"},
        files={"file": ("driveway.jpg", raw, "image/jpeg")},
    )
    assert sub.status_code == 200, sub.text
    job_id = sub.json()["jobId"]

    final_job = None
    deadline = time.time() + 120.0
    while time.time() < deadline:
        poll = client.get(f"/v1/jobs/{job_id}", headers={"X-API-Key": API_KEY}, params={"projectId": project_id})
        assert poll.status_code == 200
        final_job = poll.json()
        if final_job["status"] in ("completed", "failed", "cancelled"):
            break
        time.sleep(0.3)

    assert final_job and final_job["status"] == "completed", final_job

    # Check /ready now reports "ready" with weightsCached=True, modelInitialized=True, inferenceTested=True
    ready_res = client.get("/ready")
    assert ready_res.status_code == 200
    ready = ready_res.json()
    assert ready["status"] == "ready", ready
    assert ready["dependencies"]["segmentation"]["weightsCached"] is True
    assert ready["dependencies"]["segmentation"]["modelInitialized"] is True
    assert ready["dependencies"]["segmentation"]["inferenceTested"] is True
    assert ready["dependencies"]["depth"]["modelInitialized"] is True
    assert ready["dependencies"]["depth"]["inferenceTested"] is True

    # Verify the rendered driveway has zero green-grass pixels inside the replaced stone area
    rnd = client.post(
        "/v1/renderings/trusted-generate",
        headers={"X-API-Key": API_KEY},
        data={
            "projectId": project_id,
            "originalImageId": "img-driveway",
            "imageVersion": "1",
            "surfaceId": final_job["result"]["surfaceId"],
            "geometryId": final_job["result"]["geometryId"],
            "geometryVersion": "1",
            "stoneId": "panda-white",
            "finishProfile": "polished",
            "lightingMode": "lit_precision_preview",
        },
    )
    assert rnd.status_code == 200, rnd.text
    rnd_body = rnd.json()
    assert rnd_body["renderStatus"] == "completed"

    # Compare original vs rendered in the green grass region (bottom-right saturated green):
    # grass pixels in original must remain unchanged in rendered output!
    import base64

    orig_rgb = np.array(Image.open(io.BytesIO(raw)).convert("RGB"))
    rend_bytes = base64.b64decode(rnd_body["renderedPngBase64"])
    rend_img = Image.open(io.BytesIO(rend_bytes)).convert("RGB")
    orig_resized = np.array(Image.fromarray(orig_rgb).resize(rend_img.size, Image.Resampling.LANCZOS))
    rend_rgb = np.array(rend_img)

    # Identify unambiguous saturated green grass pixels in the lower half of the original driveway photo
    r, g, b = orig_resized[:, :, 0].astype(int), orig_resized[:, :, 1].astype(int), orig_resized[:, :, 2].astype(int)
    grass_px = (g - r >= 15) & (g - b >= 15) & (g >= 60)
    h = orig_resized.shape[0]
    grass_px[: h // 2, :] = False
    assert int(grass_px.sum()) > 500
    diff = np.abs(orig_resized[grass_px].astype(int) - rend_rgb[grass_px].astype(int)).mean()
    assert diff < 3.0, f"Grass pixels were modified (mean diff={diff:.2f})"
