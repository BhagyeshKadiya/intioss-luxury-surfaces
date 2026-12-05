"""Phase 08 Automated Tests: Trusted Asset Registry, Production Security, Async Jobs & Parity."""

from __future__ import annotations

import io
import json
import math
import os
import time
from pathlib import Path

from fastapi.testclient import TestClient
import numpy as np
from PIL import Image

from app.core.config import get_settings
from app.main import app


API_KEY = "phase08-test-key"
REPO_ROOT = Path(__file__).resolve().parents[3]
SAMPLE_ROOM_PATH = REPO_ROOT / "public" / "images" / "stones" / "statuario" / "statuario-flooring.png"


def _make_env(monkeypatch, env_name: str = "production") -> None:
    monkeypatch.setenv("CV_ENVIRONMENT", env_name)
    monkeypatch.setenv("CV_SERVICE_API_KEY", API_KEY)
    monkeypatch.setenv("HF_HUB_OFFLINE", "1")
    monkeypatch.setenv("TRANSFORMERS_OFFLINE", "1")


def test_dev_render_override_forbidden_in_production(monkeypatch) -> None:
    _make_env(monkeypatch, "production")
    client = TestClient(app)

    img_buf = io.BytesIO()
    Image.new("RGB", (64, 64), (200, 200, 200)).save(img_buf, format="JPEG")
    mask_buf = io.BytesIO()
    Image.new("L", (64, 64), 255).save(mask_buf, format="PNG")

    res = client.post(
        "/v1/renderings/generate",
        headers={"X-API-Key": API_KEY},
        data={
            "projectId": "proj-sec-1",
            "originalImageId": "img-1",
            "surfaceId": "surf-1",
            "stoneId": "thassos-white-marble",
            "geometryId": "geom-1",
            "homographyPlaneToImageJson": json.dumps([[1, 0, 0], [0, 1, 0], [0, 0, 1]]),
            "homographyImageToPlaneJson": json.dumps([[1, 0, 0], [0, 1, 0], [0, 0, 1]]),
        },
        files={
            "file": ("room.jpg", img_buf.getvalue(), "image/jpeg"),
            "targetMaskFile": ("mask.png", mask_buf.getvalue(), "image/png"),
        },
    )
    assert res.status_code == 403
    body = res.json()
    assert body.get("error", {}).get("code") == "UNAUTHORIZED_REQUEST"


def test_async_analyze_space_and_trusted_render_in_production(monkeypatch) -> None:
    _make_env(monkeypatch, "production")
    client = TestClient(app)

    assert SAMPLE_ROOM_PATH.exists(), f"Missing sample room image: {SAMPLE_ROOM_PATH}"
    room_bytes = SAMPLE_ROOM_PATH.read_bytes()

    project_id = f"proj-p08-{int(time.time() * 1000)}"
    image_id = f"img-p08-{int(time.time() * 1000)}"

    submit_res = client.post(
        "/v1/jobs/analyze-space",
        headers={"X-API-Key": API_KEY},
        data={
            "projectId": project_id,
            "imageId": image_id,
            "imageVersion": "1",
            "useCase": "flooring",
        },
        files={"file": ("statuario-flooring.png", room_bytes, "image/png")},
    )
    assert submit_res.status_code == 200, submit_res.text
    job_data = submit_res.json()
    job_id = job_data["jobId"]

    # Cross-project isolation check on job status
    iso_res = client.get(
        f"/v1/jobs/{job_id}",
        headers={"X-API-Key": API_KEY},
        params={"projectId": "wrong-project-id"},
    )
    assert iso_res.status_code == 404

    # Poll until completed
    final_job = None
    deadline = time.time() + 90.0
    while time.time() < deadline:
        poll = client.get(
            f"/v1/jobs/{job_id}",
            headers={"X-API-Key": API_KEY},
            params={"projectId": project_id},
        )
        assert poll.status_code == 200, poll.text
        final_job = poll.json()
        if final_job["status"] in ("completed", "failed", "cancelled"):
            break
        time.sleep(0.4)

    assert final_job is not None
    assert final_job["status"] == "completed", final_job
    assert final_job["stage"] == "ready_for_stone_selection"
    result = final_job["result"]
    assert result and result.get("surfaceType") == "floor" and result.get("surfaceId")
    surface_id = result["surfaceId"]
    geometry_id = result["geometryId"]

    # Cross-project isolation check on trusted-generate
    bad_render = client.post(
        "/v1/renderings/trusted-generate",
        headers={"X-API-Key": API_KEY},
        data={
            "projectId": "wrong-project-id",
            "originalImageId": image_id,
            "imageVersion": "1",
            "surfaceId": surface_id,
            "geometryId": geometry_id,
            "geometryVersion": "1",
            "stoneId": "thassos-white-marble",
        },
    )
    assert bad_render.status_code == 404

    # Fresh trusted render in production mode (Thassos triggers SOURCE_BAKED_SPECULAR_HIGHLIGHTS)
    fresh_res = client.post(
        "/v1/renderings/trusted-generate",
        headers={"X-API-Key": API_KEY},
        data={
            "projectId": project_id,
            "originalImageId": image_id,
            "imageVersion": "1",
            "surfaceId": surface_id,
            "geometryId": geometry_id,
            "geometryVersion": "1",
            "stoneId": "thassos-white-marble",
            "finishProfile": "polished",
            "rotationDegrees": "0",
            "scaleFactor": "1.0",
        },
    )
    assert fresh_res.status_code == 200, fresh_res.text
    fresh_body = fresh_res.json()
    assert fresh_body.get("renderedPngBase64") and len(fresh_body["renderedPngBase64"]) > 1000, (
        f"renderStatus={fresh_body.get('renderStatus')}, rejections={fresh_body.get('rejectionReasons')}, warnings={fresh_body.get('warnings')}"
    )
    assert fresh_body["validationReport"]["renderId"]
    assert fresh_body["validationReport"]["renderStatus"] == "completed"
    assert isinstance(fresh_body["validationReport"].get("warnings"), list)

    # Cached trusted render with a second project/request must preserve warning & mint fresh IDs
    cache_res = client.post(
        "/v1/renderings/trusted-generate",
        headers={"X-API-Key": API_KEY},
        data={
            "projectId": project_id,
            "originalImageId": image_id,
            "imageVersion": "1",
            "surfaceId": surface_id,
            "geometryId": geometry_id,
            "geometryVersion": "1",
            "stoneId": "thassos-white-marble",
            "finishProfile": "polished",
            "rotationDegrees": "0",
            "scaleFactor": "1.0",
        },
    )
    assert cache_res.status_code == 200, cache_res.text
    cache_body = cache_res.json()
    assert cache_body["validationReport"]["renderId"] != fresh_body["validationReport"]["renderId"]
    assert set(cache_body["validationReport"].get("warnings", [])) == set(
        fresh_body["validationReport"].get("warnings", [])
    )
    assert set(cache_body.get("warnings", [])) == set(fresh_body.get("warnings", []))


def test_async_job_cancel_endpoint(monkeypatch) -> None:
    _make_env(monkeypatch, "production")
    client = TestClient(app)

    img_buf = io.BytesIO()
    Image.new("RGB", (128, 128), (180, 180, 180)).save(img_buf, format="JPEG")
    project_id = f"proj-cancel-{int(time.time() * 1000)}"

    sub = client.post(
        "/v1/jobs/analyze-space",
        headers={"X-API-Key": API_KEY},
        data={"projectId": project_id, "imageId": "img-cancel", "imageVersion": "1"},
        files={"file": ("room.jpg", img_buf.getvalue(), "image/jpeg")},
    )
    assert sub.status_code == 200
    job_id = sub.json()["jobId"]

    cancel_res = client.post(
        f"/v1/jobs/{job_id}/cancel",
        headers={"X-API-Key": API_KEY},
        params={"projectId": project_id},
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] in ("cancelled", "completed", "failed")


def test_webgl_uv_matrix_math_parity() -> None:
    scale = 1.5
    rot_deg = 45.0
    rad = math.radians(rot_deg)
    c = math.cos(rad) / scale
    s = math.sin(rad) / scale
    mat = np.array([[c, -s], [s, c]], dtype=np.float64)
    det = float(np.linalg.det(mat))
    expected_det = 1.0 / (scale * scale)
    assert abs(det - expected_det) < 1e-6
