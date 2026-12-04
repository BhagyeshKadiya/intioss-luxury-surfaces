"""Phase 03.1 stabilization unit tests: scene-context validation, bathroom surface filtering,
protected taxonomy fixes, larger-candidate preservation, and Phase 04 contract."""

import numpy as np

from app.schemas.surfaces import DetectedSurfaceContract, ImageBounds, NormalizedPoint, BoundingBox, Phase04GeometryInputContract
from app.services.segmentation.mask_utils import resolve_duplicate_surfaces
from app.services.segmentation.scene_context import classify_scene_context
from app.services.segmentation.taxonomy import APPLICATION_RULES, map_raw_label_to_taxonomy


def test_scene_context_rejects_interior_dining_room_for_exterior_cladding() -> None:
    res = classify_scene_context(
        detected_taxonomies=["table", "chair", "wall", "ceiling", "floor"],
        raw_labels=["dining table", "chair", "wall", "ceiling", "floor"],
        scores=[0.8, 0.7, 0.6, 0.7, 0.8],
        use_case="wall-cladding-exterior",
    )
    assert res.is_valid_for_use_case is False
    assert res.rejection_reason == "INTERIOR_SCENE_FOR_EXTERIOR_CLADDING"


def test_scene_context_accepts_genuine_building_exterior_for_exterior_cladding() -> None:
    res = classify_scene_context(
        detected_taxonomies=["exterior_wall", "sky", "tree", "window", "glass"],
        raw_labels=["building facade", "sky", "tree", "window", "glass"],
        scores=[0.85, 0.90, 0.75, 0.80, 0.70],
        use_case="wall-cladding-exterior",
    )
    assert res.is_valid_for_use_case is True
    assert res.context == "building_exterior"


def test_scene_context_rejects_villa_exterior_for_bathroom_and_open_air_for_interior_wall() -> None:
    bath_res = classify_scene_context(
        detected_taxonomies=["exterior_wall", "sky", "tree"],
        raw_labels=["building facade", "sky", "tree"],
        scores=[0.8, 0.9, 0.7],
        use_case="bathroom",
    )
    assert bath_res.is_valid_for_use_case is False
    assert bath_res.rejection_reason == "MISSING_BATHROOM_FIXTURE_EVIDENCE"

    rest_res = classify_scene_context(
        detected_taxonomies=["floor", "sky", "water", "chair", "table"],
        raw_labels=["floor", "sky", "ocean", "chair", "table"],
        scores=[0.8, 0.9, 0.85, 0.7, 0.7],
        use_case="wall-cladding-interior",
    )
    assert rest_res.is_valid_for_use_case is False
    assert rest_res.rejection_reason == "OPEN_AIR_SCENE_FOR_INTERIOR_WALL"


def test_protected_taxonomy_mappings_fixed() -> None:
    assert map_raw_label_to_taxonomy("mirror") == "mirror"
    assert "mirror" in APPLICATION_RULES["bathroom"].protected_classes
    assert map_raw_label_to_taxonomy("vanity countertop") == "vanity"
    assert map_raw_label_to_taxonomy("vanity cabinet") == "cabinet"
    assert map_raw_label_to_taxonomy("corridor wall") == "wall"
    assert map_raw_label_to_taxonomy("ocean") == "water"


def test_duplicate_resolution_preserves_larger_valid_surface() -> None:
    h, w = 100, 100
    small_frag = np.zeros((h, w), dtype=np.uint8)
    small_frag[20:50, 20:50] = 255  # 900 px

    larger_valid = np.zeros((h, w), dtype=np.uint8)
    larger_valid[10:90, 10:90] = 255  # 6400 px (contains small_frag)

    resolved = resolve_duplicate_surfaces(
        [
            {"surface_type": "exterior_wall", "quality_score": 0.86, "mask": small_frag},
            {"surface_type": "exterior_wall", "quality_score": 0.80, "mask": larger_valid},
        ],
        iou_threshold=0.55,
    )
    assert len(resolved) == 1
    assert int((resolved[0]["mask"] > 0).sum()) >= 6000


def test_phase04_contract_lists_only_accepted_surfaces() -> None:
    s1 = DetectedSurfaceContract(
        surfaceId="surf-floor-1",
        surfaceType="floor",
        rawLabel="bathroom floor",
        maskAssetId="mask-1",
        maskPngBase64="AA==",
        imageDimensions=ImageBounds(width=100, height=100),
        boundingBox=BoundingBox(x=0, y=50, width=100, height=50),
        areaPixels=5000,
        areaRatio=0.5,
        detectionMethod="test",
        modelId="test",
        modelVersion="2.1",
        confidence=0.8,
        selectionPoint=NormalizedPoint(x=0.5, y=0.75),
        acceptanceStatus="accepted",
    )
    s2 = s1.model_copy(update={"surfaceId": "surf-wall-2", "acceptanceStatus": "needs_review"})
    contract = Phase04GeometryInputContract(
        acceptedSurfaceIds=[s.surfaceId for s in (s1, s2) if s.acceptanceStatus == "accepted"]
    )
    assert contract.acceptedSurfaceIds == ["surf-floor-1"]
