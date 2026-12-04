from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_unauthorized_request_rejected_when_missing_or_wrong_key(monkeypatch):
    monkeypatch.setenv("CV_SERVICE_API_KEY", "strong-secret-key")

    res_missing = client.post(
        "/v1/images/analyze",
        files={"file": ("test.jpg", b"\xff\xd8\xff\xe01234567890", "image/jpeg")},
    )
    assert res_missing.status_code == 401
    assert res_missing.json()["error"]["code"] == "UNAUTHORIZED_REQUEST"

    res_wrong = client.post(
        "/v1/images/analyze",
        headers={"X-API-Key": "wrong-key"},
        files={"file": ("test.jpg", b"\xff\xd8\xff\xe01234567890", "image/jpeg")},
    )
    assert res_wrong.status_code == 401
    assert res_wrong.json()["error"]["code"] == "UNAUTHORIZED_REQUEST"


def test_fail_closed_when_service_api_key_unconfigured(monkeypatch):
    monkeypatch.setenv("CV_SERVICE_API_KEY", "")
    res = client.post(
        "/v1/images/analyze",
        headers={"X-API-Key": "anything"},
        files={"file": ("test.jpg", b"\xff\xd8\xff\xe01234567890", "image/jpeg")},
    )
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "UNAUTHORIZED_REQUEST"
