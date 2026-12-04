from fastapi.testclient import TestClient
from app.main import app


client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "intioss-computer-vision"
    assert body["version"] == "0.2.0"
    assert "X-Request-ID" in res.headers


def test_readiness_endpoint_reports_honest_phase_02_status():
    res = client.get("/ready")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "partial"
    deps = body["dependencies"]
    assert deps["serviceRunning"] is True
    assert deps["imagePreprocessingReady"] is True
    assert deps["semanticSegmentationConfigured"] is True
    assert deps["depthEstimationConfigured"] is True
    assert deps["perspectiveGeometryImplemented"] is True
    assert deps["materialRenderingImplemented"] is False


def test_capabilities_endpoint():
    res = client.get("/v1/capabilities")
    assert res.status_code == 200
    caps = res.json()["capabilities"]
    assert caps["imagePreprocessing"] is True
    assert caps["semanticSegmentation"] is True
    assert caps["maskRefinement"] is True
    assert caps["depthEstimation"] is True
    assert caps["perspectiveEstimation"] is True
    assert caps["materialRendering"] is False
    assert caps["aiImageEditing"] is False
