from fastapi.testclient import TestClient
from app.main import app


client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "intioss-computer-vision"
    assert body["version"] == "0.1.0"
    assert "X-Request-ID" in res.headers


def test_readiness_endpoint_reports_honest_phase_01_status():
    res = client.get("/ready")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "partial"
    deps = body["dependencies"]
    assert deps["serviceRunning"] is True
    assert deps["imagePreprocessingReady"] is True
    assert deps["semanticSegmentationConfigured"] is False
    assert deps["depthEstimationConfigured"] is False
    assert deps["materialRenderingImplemented"] is False


def test_capabilities_endpoint():
    res = client.get("/v1/capabilities")
    assert res.status_code == 200
    caps = res.json()["capabilities"]
    assert caps["imagePreprocessing"] is True
    assert caps["semanticSegmentation"] is False
    assert caps["maskRefinement"] is False
    assert caps["depthEstimation"] is False
    assert caps["perspectiveEstimation"] is False
    assert caps["materialRendering"] is False
    assert caps["aiImageEditing"] is False
