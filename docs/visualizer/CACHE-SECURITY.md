# INTIOSS Phase 03 Cache Security & Frontend Synchronization

## 1. Cross-Project Cache Isolation (`mask_utils.py`, `grounded_sam2_provider.py`)
- **Phase 02 Vulnerability**: `_cache` stored `SurfaceDetectionResponse` including `maskAssetId`, allowing a cache hit for `project-beta` to return `project-alpha`'s `maskAssetId`.
- **Phase 03 Fix**: `BoundedDetectionCache` now stores only project-agnostic `CachedDetectionResult` (raw PNG mask bytes, bounding boxes, scores, timings) — **no `projectId` and no `maskAssetId`**.
- On every cache hit, `_materialize_response` mints **fresh** `PrivateMaskAssetStore` entries (`put(project_id, mask_png_bytes)`) scoped to the requesting `project_id`.
- Cache identity keys include: image SHA-256, EXIF orientation, normalized use case, requested target types, detector/SAM model IDs, detector thresholds, and prompt/preprocessing/refinement/postprocessing versions.

## 2. Bounded Memory, TTL Expiry & In-Flight Deduplication
- `BoundedDetectionCache` enforces `CV_CACHE_MAX_ENTRIES` (default `32`) via thread-safe `OrderedDict` LRU eviction and `CV_CACHE_TTL_SECONDS` (default `1800`) expiry.
- `PrivateMaskAssetStore` enforces matching TTL expiry and `max_entries` (`256`) LRU eviction; expired `maskAssetId` lookups return `None`.
- Concurrent identical requests share an in-flight `threading.Event` per `cache_key` so duplicate CPU/GPU inference is avoided.

## 3. Frontend Request Synchronization (`/ai-visualizer/dev/surface-detection`)
- `invalidateInFlightRequests()` increments `requestSeqRef`, aborts the active `AbortController`, and resets `loading` state whenever `useCase`, `enableRefinement`, space preset, or uploaded photo changes.
- `runLegacyHeuristic` validates `seq === requestSeqRef.current` before updating state, and replaced `URL.createObjectURL` handles are revoked via `URL.revokeObjectURL`.
