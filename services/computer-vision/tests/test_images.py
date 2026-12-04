import io
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.main import app

client = TestClient(app)
TEST_KEY = "phase01-test-secret-key"


@pytest.fixture(autouse=True)
def set_test_env(monkeypatch):
    monkeypatch.setenv("CV_SERVICE_API_KEY", TEST_KEY)
    monkeypatch.setenv("CV_MAX_UPLOAD_MB", "15")
    monkeypatch.setenv("CV_PREVIEW_MAX_LONG_EDGE", "1536")


def _make_image_bytes(fmt: str, size=(1920, 1080), exif_orientation: int | None = None) -> bytes:
    img = Image.new("RGB", size, color=(210, 200, 185))
    buf = io.BytesIO()
    if exif_orientation is not None and fmt == "JPEG":
        exif = img.getexif()
        exif[274] = exif_orientation
        img.save(buf, format=fmt, exif=exif.tobytes())
    else:
        img.save(buf, format=fmt)
    return buf.getvalue()


def test_analyze_valid_jpeg_preserves_aspect_ratio_and_resizes_preview():
    data = _make_image_bytes("JPEG", size=(2400, 1200))
    res = client.post(
        "/v1/images/analyze",
        headers={"X-API-Key": TEST_KEY},
        files={"file": ("room.jpg", data, "image/jpeg")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "success"
    assert body["image"]["width"] == 2400
    assert body["image"]["height"] == 1200
    assert body["image"]["format"] == "JPEG"
    assert body["image"]["aspectRatio"] == 2.0
    assert body["processing"]["previewWidth"] == 1536
    assert body["processing"]["previewHeight"] == 768
    assert body["processing"]["originalPreserved"] is True
    assert body["capabilities"]["semanticSegmentation"] is False
    assert body["capabilities"]["depthEstimation"] is False


def test_analyze_valid_png_and_webp():
    for fmt, mime, ext in [("PNG", "image/png", "png"), ("WEBP", "image/webp", "webp")]:
        data = _make_image_bytes(fmt, size=(800, 600))
        res = client.post(
            "/v1/images/analyze",
            headers={"X-API-Key": TEST_KEY},
            files={"file": (f"sample.{ext}", data, mime)},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["image"]["format"] == fmt
        assert body["processing"]["previewWidth"] == 800
        assert body["processing"]["previewHeight"] == 600


def test_analyze_exif_orientation_normalization():
    # Orientation 6 = 90 deg CW rotation -> 1000x500 becomes 500x1000 after transpose
    data = _make_image_bytes("JPEG", size=(1000, 500), exif_orientation=6)
    res = client.post(
        "/v1/images/analyze",
        headers={"X-API-Key": TEST_KEY},
        files={"file": ("rotated.jpg", data, "image/jpeg")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["image"]["orientationNormalized"] is True
    assert body["image"]["width"] == 500
    assert body["image"]["height"] == 1000


def test_analyze_rejects_corrupt_and_unsupported_files():
    corrupt_jpg = b"\xff\xd8\xff\xe0" + b"corrupted_payload_bytes_here"
    res_corrupt = client.post(
        "/v1/images/analyze",
        headers={"X-API-Key": TEST_KEY},
        files={"file": ("bad.jpg", corrupt_jpg, "image/jpeg")},
    )
    assert res_corrupt.status_code == 400
    assert res_corrupt.json()["error"]["code"] == "IMAGE_DECODE_FAILED"

    exe_bytes = b"MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00\xff\xff"
    res_exe = client.post(
        "/v1/images/analyze",
        headers={"X-API-Key": TEST_KEY},
        files={"file": ("malware.exe", exe_bytes, "application/octet-stream")},
    )
    assert res_exe.status_code == 415
    assert res_exe.json()["error"]["code"] == "UNSUPPORTED_FORMAT"


def test_analyze_rejects_oversized_upload(monkeypatch):
    monkeypatch.setenv("CV_MAX_UPLOAD_MB", "1")
    oversized = b"\xff\xd8\xff" + (b"0" * (1024 * 1024 + 512))
    res = client.post(
        "/v1/images/analyze",
        headers={"X-API-Key": TEST_KEY},
        files={"file": ("huge.jpg", oversized, "image/jpeg")},
    )
    assert res.status_code == 413
    assert res.json()["error"]["code"] == "IMAGE_TOO_LARGE"


def test_surfaces_detect_returns_explicit_not_implemented():
    res = client.post(
        "/v1/surfaces/detect",
        headers={"X-API-Key": TEST_KEY},
        json={
            "projectId": "proj-1",
            "imageId": "img-1",
            "useCase": "flooring",
            "requestedSurfaceTypes": ["floor"],
            "imageVersion": 1,
        },
    )
    assert res.status_code == 501
    assert res.json()["error"]["code"] == "CAPABILITY_NOT_IMPLEMENTED"
