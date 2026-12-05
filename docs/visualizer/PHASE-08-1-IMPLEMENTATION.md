# INTIOSS AI Visualizer — Phase 08.1 Implementation Summary

## Objective
Resolve all software defects surfaced during the Phase 08 local acceptance trial while preserving all Phase 01–08 geometry, texture preparation, lighting, and trusted rendering functionality.

## Fixes Implemented
1. **Exterior Grass, Lawn & Landscaping Protection**:
   - `services/computer-vision/app/services/segmentation/taxonomy.py`: Added `"grass"` to `NORMALIZED_TAXONOMY`, mapped `"grass"`, `"lawn"`, `"grass lawn"`, `"turf"`, `"garden"`, `"landscaping"`, `"shrub"`, `"bushes"`, and `"hedge"` to `"grass"`, added `"grass"` to `protected_classes` for `"flooring"` and `"exterior-flooring"`, and added `"grass"`, `"lawn"`, `"shrub"` to `"exterior-flooring"` `detector_prompts`.
   - `services/computer-vision/app/services/segmentation/grounded_sam2_provider.py`: Added an exterior vegetation HSV protection guard after label collection for `"flooring"` and `"exterior-flooring"` scenes so green lawn/grass/landscaping regions (>= 0.5% image area) are added to `protected_infer` and subtracted cleanly from the floor mask.
2. **Exact-Match & Prefix-Match Search Priority (`StoneCatalogDrawer.tsx`)**:
   - `components/visualizer/StoneCatalogDrawer.tsx`: When a search query is active under default relevance sorting, results are ranked deterministically: exact name/slug match (`0`) → prefix name/slug match (`1`) → name/slug substring match (`2`) → origin/color/category match (`3`). Searching `"Statuario Marble"` now returns **Statuario Marble** first instead of `"Golden Statuario Marble"`.
3. **Accurate Backend Readiness Reporting**:
   - `services/computer-vision/app/services/segmentation/grounded_sam2_provider.py`: `get_status` now checks `segmentation_cache_dir` for cached HuggingFace `models--*` snapshots (`weights_cached`).
   - `services/computer-vision/app/api/health.py`: `/ready` now returns `status="ready"` once Grounding DINO + SAM 2.1 and Depth Anything V2 are both initialized and inference-tested (instead of hardcoded `"partial"`).
4. **Deterministic Precision Engine Initialization (`VisualizerStudioWorkspace.tsx`)**:
   - `components/visualizer/VisualizerStudioWorkspace.tsx`: Stored `engineHealthPromiseRef` so `executeRenderPipeline` awaits any in-flight `/api/visualizer/engine-health` check before deciding between the trusted Python precision renderer, backend-unavailable error banner, or legacy fallback — eliminating the race condition where fast user clicks could trigger legacy rendering.
