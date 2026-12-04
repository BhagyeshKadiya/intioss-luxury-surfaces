# INTIOSS Phase 04 Geometry Interface Contract (`p04-input-v1`)

Phase 04 depth estimation (evaluating `Depth Anything V2 Small` or another commercially suitable model) and architectural plane reconstruction will consume the following validated interface contract without modifying production (`VISUALIZER_ENGINE=legacy`):

## Contract Schema (`Phase04GeometryInputContract` in `app/schemas/surfaces.py`)
- `contractVersion`: `"p04-input-v1"`
- `coordinateSystem`: `"normalized_top_left_origin"` (`[0.0, 1.0]` normalized `(x, y)` mapped to immutable original `(width, height)`)
- `orientationNormalized`: `true` (EXIF-transposed via `ImageOps.exif_transpose`)
- `acceptedSurfaceIds`: list of `surfaceId` values with `acceptanceStatus == "accepted"` (`needs_review` and `rejected` surfaces are excluded from automatic geometry/rendering)
- `depthModelTarget`: `"depth-anything-v2-small"`
- `geometryStatus`: `"ready_for_phase04_prototype"`

## Per-Surface & Scene Inputs Passed to Phase 04 Prototype
1. Original EXIF-normalized RGB image (`image.width`, `image.height`).
2. Accepted target surface mask (`maskPngBase64` / project-scoped `maskAssetId`).
3. Protected foreground exclusion mask (`protectedMaskPngBase64`).
4. Surface metadata (`surfaceId`, `surfaceType`, `acceptanceStatus`, `selectionPoint`).
5. Future Phase 04 outputs (not implemented in Phase 03.1): relative depth map, plane normal/homography estimate, and geometry uncertainty score.

## Phase 04 Prototype Readiness Verdict
- **Indoor Floor Prototype**: **READY** — real interior flooring recall (`~0.99`) and IoU (`0.78–0.92`) provide reliable input masks for an isolated Phase 04 indoor-floor depth & perspective prototype.
- **Wall / Bathroom / Exterior Production Cutover**: **NOT READY** — remain experimental behind `VISUALIZER_DETECTION_PROVIDER=legacy`.
