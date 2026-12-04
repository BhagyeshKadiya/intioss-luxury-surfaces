import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.errors import CVServiceError, ErrorCode
from app.main import app
from app.services.segmentation.grounded_sam2_provider import GroundedSam2SegmentationProvider
from app.services.segmentation.mask_utils import (
    compute_interior_selection_point,
    subtract_protected_masks,
)
from app.services.segmentation.taxonomy import (
    APPLICATION_RULES,
    map_raw_label_to_taxonomy,
    normalize_use_case_key,
)

client = TestClient(app)


def test_taxonomy_mapping_and_unsupported_classes():
    assert map_raw_label_to_taxonomy("floor") == "floor"
    assert map_raw_label_to_taxonomy("terrace floor") == "floor"
    assert map_raw_label_to_taxonomy("potted plant") == "plant"
    assert map_raw_label_to_taxonomy("sky") == "sky"
    assert map_raw_label_to_taxonomy("flying_spaceship") == "unknown"


def test_application_rules_protect_sky_and_furniture():
    ext_rule = APPLICATION_RULES[normalize_use_case_key("Exterior Flooring")]
    assert "floor" in ext_rule.allowed_targets
    assert "sky" in ext_rule.protected_classes
    assert "railing" in ext_rule.protected_classes
    assert "tree" in ext_rule.protected_classes
    assert "sofa" in ext_rule.protected_classes

    wall_rule = APPLICATION_RULES[normalize_use_case_key("Wall Cladding — Interior")]
    assert "wall" in wall_rule.allowed_targets
    assert "window" in wall_rule.protected_classes
    assert "glass" in wall_rule.protected_classes
    assert "floor" in wall_rule.protected_classes


def test_interior_selection_point_avoids_protected_center_hole():
    # 100x100 floor mask with a 40x40 table hole right at the center (30..70, 30..70)
    floor = np.zeros((100, 100), dtype=np.uint8)
    floor[10:90, 10:90] = 255
    table_hole = np.zeros((100, 100), dtype=np.uint8)
    table_hole[30:70, 30:70] = 255

    effective = subtract_protected_masks(floor, table_hole)
    nx, ny = compute_interior_selection_point(effective)
    px, py = int(round(nx * 100)), int(round(ny * 100))
    assert 0.0 <= nx <= 1.0
    assert 0.0 <= ny <= 1.0
    assert effective[py, px] == 255, "Selection point must lie inside effective mask, not in table hole!"


def test_blocked_non_commercial_model_rejected():
    provider = GroundedSam2SegmentationProvider()
    bad_settings = Settings(
        detector_model_id="nvidia/segformer-b0-finetuned-ade-512-512",
        segmentation_model_id="facebook/sam2.1-hiera-tiny",
    )
    with pytest.raises(CVServiceError) as exc_info:
        provider.load_model(bad_settings)
    assert exc_info.value.code == ErrorCode.MODEL_LICENSE_NOT_APPROVED
    assert exc_info.value.status_code == 403


def test_detect_surfaces_requires_auth(monkeypatch):
    monkeypatch.setenv("CV_SERVICE_API_KEY", "test-key")
    res = client.post(
        "/v1/surfaces/detect",
        files={"file": ("room.jpg", b"\xff\xd8\xff\xe01234567890", "image/jpeg")},
    )
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "UNAUTHORIZED_REQUEST"
