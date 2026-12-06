# INTIOSS Phase 03 Multi-Point Segmentation & Candidate Ranking

## 1. Image Embedding Reuse
- `GroundedSam2SegmentationProvider.detect_surfaces` computes `Sam2Model.get_image_embeddings(pixel_values)` **once** per uncached image (`1024px` max long edge).
- Initial box decoding and up to `2` refinement rounds reuse those `image_embeddings`, avoiding repeated ViT backbone passes on CPU (reducing median uncached latency to `19,120 ms` and P95 to `21,391 ms`).

## 2. Positive & Negative Point Generation (`mask_utils.py`)
- **`sample_positive_points`**:
  - Operates strictly inside `(candidate_mask > 0) & (protected_mask == 0)` with an edge margin.
  - Selects the global Euclidean distance-transform peak first.
  - Samples dark (`<= 25th` percentile) and bright (`>= 75th` percentile) luminance regions so high-contrast marble veins (e.g. Panda White) receive positive prompts across both dark veins and white stone.
  - Stratified `3x2` grid sampling across the target bounding box with minimum Euclidean spacing (`28 px`).
- **`sample_negative_points`**:
  - Extracts connected components from `protected_mask` overlapping or within `12%` padding of the target box and places negative points (`label=0`) at each protected component's distance-transform peak.

## 3. Adaptive Refinement & Heuristic Candidate Ranking
- Refinement triggers only when `heuristicQualityScore < 0.78`, `protectedOverlap > 0.03`, `wall` area ratio `< 0.42`, or `bathroom` area ratio `< 0.16`.
- **`score_candidate_mask`** (explicitly a **heuristic**, not a calibrated model accuracy metric):
  - `0.30 * sam_iou + 0.20 * det_conf + 0.25 * (1 - protected_overlap) + 0.15 * connectivity + 0.10 * extent_plausibility`.
- A refined candidate replaces the initial mask only if it improves the heuristic score by `> 0.005`; failed refinement rounds retain the better initial mask.
