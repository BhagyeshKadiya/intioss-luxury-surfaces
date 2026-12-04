# Phase 04 Geometry Contract Hardening (Completed in Phase 05)

## Hardening Fixes Applied

1. **Full `float64` Homography Serialization Precision** (`services/computer-vision/app/services/geometry/geometry_service.py`):
   - Removed `round(..., 6)` truncation on `homographyPlaneToImage` and `homographyImageToPlane`.
   - Benchmark verification across 8 indoor perspective scenes (`phase05_geometry_precision.json`):
     - Legacy 6-decimal rounding produced round-trip RMS errors between `0.163667 px` and `0.56818 px` (exceeding the `< 0.5 px` threshold on `scene_07_hotel_lobby`).
     - Full `float64` serialization reduced round-trip RMS error to **`0.0 px`** across all 8 scenes (`allPassedSub05Px: true`).

2. **Extended Quality Telemetry** (`services/computer-vision/app/schemas/geometry.py`):
   - Added `lineEvidenceUsed`, `orientationConsistencyStatus`, `roundTripMaxErrorPx`, and `roundTripP95ErrorPx` to `GeometryQualityIndicators`.

3. **VP vs Depth Horizon Consistency & Actual Pixel Leakage Measurement** (`services/computer-vision/app/services/geometry/plane_geometry.py`):
   - Added orientation consistency check comparing vanishing-point horizon against RANSAC depth-plane horizon (`ORIENTATION_LINE_CONTRADICTION`).
   - Updated `render_diagnostic_grid` to compute actual modified pixels (`np.any(out != rgb_img, axis=2)`) against `effective_mask` and `protected_mask` (`0` protected leakage pixels and `0` outside leakage pixels across all 8 scenes).
   - Explicitly documented the 30% original-image blend in `render_diagnostic_grid` as diagnostic-only (never reused for Phase 06/07 opaque stone replacement).
