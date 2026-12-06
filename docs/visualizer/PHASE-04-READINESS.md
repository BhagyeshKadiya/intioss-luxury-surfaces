# INTIOSS Phase 04 Readiness Assessment

## Phase 03 Gates Met
- Multi-point SAM 2.1 prompting with `get_image_embeddings()` image embedding reuse implemented and verified (`19.1s` median CPU latency, `2,731.4 MB` peak RAM).
- Project-isolated `BoundedDetectionCache` (LRU + TTL + in-flight deduplication) and frontend `AbortController` request synchronization implemented and verified.
- Corrected 24-image benchmark (`12` dev + `12` held-out) with explicit `PROVISIONAL` annotation provenance and non-circular leakage reporting completed.

## Remaining Gaps Before Production Switch
1. **Human Pixel-Level Annotations**: Replace `PROVISIONAL` polygons with independently verified pixel-level masks (including open-air terrace and outdoor restaurant photographs).
2. **Wall & Bathroom Accuracy**: Interior Wall (`0.5220` provisional IoU) and Bathroom (`0.2415` provisional IoU) remain below `0.80` / `0.75` targets; negative-scene rejection (`val_12`) also triggered a false positive.
3. **Phase 04 Scope**: Proceed only to Phase 04 architectural plane/depth groundwork behind `VISUALIZER_ENGINE=legacy`; do **not** enable `python-cv` in production yet.
