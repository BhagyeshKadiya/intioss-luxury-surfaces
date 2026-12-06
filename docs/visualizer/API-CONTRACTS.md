# INTIOSS Computer Vision API Contracts (Phase 01)

## 1. Python FastAPI Endpoints

### `GET /health`
Returns liveness status.
```json
{
  "status": "ok",
  "service": "intioss-computer-vision",
  "version": "0.1.0",
  "environment": "development"
}
```

### `GET /ready`
Reports honest dependency & model readiness.
```json
{
  "status": "partial",
  "service": "intioss-computer-vision",
  "version": "0.1.0",
  "dependencies": {
    "serviceRunning": true,
    "imagePreprocessingReady": true,
    "semanticSegmentationConfigured": false,
    "depthEstimationConfigured": false,
    "materialRenderingImplemented": false
  }
}
```

### `GET /v1/capabilities`
```json
{
  "service": "intioss-computer-vision",
  "capabilities": {
    "imagePreprocessing": true,
    "semanticSegmentation": false,
    "maskRefinement": false,
    "depthEstimation": false,
    "perspectiveEstimation": false,
    "materialRendering": false,
    "aiImageEditing": false
  }
}
```

### `POST /v1/images/analyze` (Requires `X-API-Key`)
Multipart `file` (`JPEG`, `PNG`, `WEBP`, <= 15 MB, <= 30 MP).
Normalizes EXIF orientation, preserves original, computes aspect-ratio-preserving preview bounds (<= 1536px long edge).

### `POST /v1/surfaces/detect` (Phase 02 Contract — Requires `X-API-Key`)
Currently returns HTTP `501` with `CAPABILITY_NOT_IMPLEMENTED`.

## 2. Next.js Server Endpoint
### `GET /api/visualizer/engine-health`
Server-side health check querying `/health`, `/ready`, and `/v1/capabilities` with `CV_SERVICE_TIMEOUT_MS` (default `15000ms`). Never exposes `CV_SERVICE_API_KEY` or stack traces to the browser.

## 3. Standardized Error Codes
- `INVALID_IMAGE` (400)
- `IMAGE_DECODE_FAILED` (400)
- `UNAUTHORIZED_REQUEST` (401)
- `IMAGE_TOO_LARGE` (413)
- `UNSUPPORTED_FORMAT` (415)
- `CAPABILITY_NOT_IMPLEMENTED` (501)
- `SERVICE_UNAVAILABLE` (503)
- `REQUEST_TIMEOUT` (504)
- `INTERNAL_PROCESSING_ERROR` (500)
