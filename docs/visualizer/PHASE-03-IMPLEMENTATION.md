# INTIOSS Phase 03 Implementation Report

**Branch**: `feature/intioss-mask-refinement` (branched from `feature/intioss-semantic-segmentation` at `22a1011`)  
**Models**: `IDEA-Research/grounding-dino-tiny` + `facebook/sam2.1-hiera-tiny` (`Apache-2.0`, CPU-only)  
**Production Flags**: Preserved at `VISUALIZER_ENGINE=legacy` and `VISUALIZER_DETECTION_PROVIDER=legacy`

## Confirmed Phase 02 Weaknesses Addressed
1. **Single-box SAM 2.1 limitation**: High-contrast marble veins (e.g. `04_panda_bedroom_wall`) and cove lighting split surfaces into partial masks; Phase 02 picked solely by `argmax(iou_scores)`.
2. **Repeated encoder cost**: No image embedding reuse across refinement passes.
3. **Duplicate surface detections**: Overlapping detections for the same wall/floor returned duplicate surfaces with identical selection points.
4. **Cross-project cache leakage & unbounded cache**: `_cache` returned cached `SurfaceDetectionResponse` objects containing another project's `maskAssetId` and had no LRU/TTL bounds.
5. **Frontend stale-request race**: Changing `useCase` in `/ai-visualizer/dev/surface-detection` did not increment `requestSeqRef` or abort in-flight requests.
6. **Flawed Phase 02 benchmark methodology**: Generic bottom-half rectangles without cutouts, circular protected-leakage metric, mislabeled `terrace-exterior` on an interior room, and end-of-run RSS sampling instead of periodic peak RAM monitoring.

## Key Implementation Changes
- [grounded_sam2_provider.py](../../services/computer-vision/app/services/segmentation/grounded_sam2_provider.py):
  - Image embedding reuse via `Sam2Model.get_image_embeddings()`.
  - Adaptive multi-point refinement (up to 2 rounds) with `sample_positive_points` and `sample_negative_points`.
  - Multi-factor heuristic candidate ranking (`score_candidate_mask`).
  - Duplicate surface resolution & exclusive pixel ownership (`resolve_duplicate_surfaces`).
  - Explicit status states (`completed`, `needs_review`, `low_confidence`, `no_surface_detected`, `failed`).
  - Project-isolated `BoundedDetectionCache` + fresh `PrivateMaskAssetStore` IDs per request + in-flight deduplication.
- [mask_utils.py](../../services/computer-vision/app/services/segmentation/mask_utils.py): Added point sampling, candidate scoring, conservative `3x3` edge refinement, transparent glass uncertainty detection, and thread-safe LRU+TTL stores.
- [taxonomy.py](../../services/computer-vision/app/services/segmentation/taxonomy.py): Added bathroom-specific prompts (`bathroom floor`, `tiled floor`, `shower floor`, `bathtub`, `toilet`) and bedroom wall protection prompts (`bed`, `lamp`, `curtain`).
- [page.tsx](../../app/ai-visualizer/dev/surface-detection/page.tsx): Added `AbortController` request cancellation, `useCase` invalidation, object URL cleanup, and Phase 02 vs Phase 03 diagnostic visualization.
