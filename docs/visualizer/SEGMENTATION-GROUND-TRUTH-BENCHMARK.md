# Segmentation Ground-Truth Benchmark & Green-Floor Safety

## Semantic-Gated Vegetation Guard
- `grounded_sam2_provider.py` activates the green-grass protection guard **only** when outdoor semantic cues (`sky`, `tree`, `grass`, `exterior_wall`, `water`) are detected by Grounding DINO.
- Verified in `test_phase08_2_photorealistic.py::test_green_marble_indoor_floor_not_falsely_excluded`: an indoor living room with an emerald-green floor is **not** excluded and detects the floor cleanly.
- Verified in `test_phase08_1_acceptance.py::test_negative_exterior_sky_foliage_scene_rejected_for_flooring`: a synthetic sky + green-lawn scene with no architectural floor returns **0** floor surfaces.

## Benchmark Results (`segmentation_ground_truth_metrics.json`)
- **Driveway Grass Protected Accuracy (`s03_p081_driveway`)**: `1.0` (100% of grass preserved; `protectedLeakagePixels = 0`).
- **25-Scene Evaluation**: `22/25` scenes completed (`7/7` indoor flooring, `15/18` exploratory bathroom/outdoor scenes; `3` exploratory wall-cladding/angled scenes gracefully returned `no_floor_detected` without generating false floors).
