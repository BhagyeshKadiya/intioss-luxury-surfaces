# INTIOSS Phase 03 Foreground Occlusion, Edge Refinement & Duplicate Resolution

## 1. Foreground Protection & Fine-Edge Refinement
- Protected classes (`sofa`, `chair`, `table`, `rug`, `bed`, `cabinet`, `plant`, `tree`, `sky`, `window`, `door`, `railing`, `fixture`, `person`, `appliance`, `water`) are decoded first into `protected_infer`.
- **`refine_mask_edges_conservative`**:
  - Runs a bounded `3x3` morphological closing (`1` iteration) to heal 1–2 px marble vein pinholes inside the mask.
  - Immediately subtracts `protected_infer` so furniture, chair legs, and fixtures are never bridged over.
  - Prunes tiny `< 0.25%` isolated noise specks while preserving legitimate disconnected floor components (e.g., floor visible behind a sofa or between chair legs).

## 2. Transparent Glass Handling (`bathroom`)
- In `bathroom` mode (`enable_transparent_glass_check=True`), detected `glass` regions are tracked separately rather than blindly subtracted as opaque obstacles so visible shower floors behind clear glass panels are not erased.
- `detect_transparent_glass_uncertainty` flags `TRANSPARENT_GLASS_REGION` and marks status `needs_review` when target surfaces border or sit behind detected glass.

## 3. Duplicate Surface Resolution & Exclusive Ownership
- **`resolve_duplicate_surfaces`**:
  - Suppresses overlapping duplicate detections of the same `surfaceType` (`IoU >= 0.55` or `containment >= 0.70`).
  - Enforces exclusive pixel ownership across distinct returned surfaces so two surfaces never claim the same pixel.
