# Asynchronous Job & Queue Architecture

## Why Async Jobs
Running Grounding DINO, SAM 2.1, Depth Anything V2, and RANSAC plane geometry takes ~46.7s on CPU (measured `46689.9 ms` in `phase08_benchmark.json`). Synchronous HTTP requests would exceed serverless gateway timeouts.

## Endpoints
- **Python CV (`services/computer-vision/app/api/jobs.py`)**:
  - `POST /v1/jobs/analyze-space`: Validates upload, enqueues work on a bounded `ThreadPoolExecutor(max_workers=2)`, returns `jobId` immediately.
  - `GET /v1/jobs/{jobId}?projectId=...`: Returns status (`queued | processing | completed | failed | cancelled`), current `stage`, `completedStages`, and `result` (`originalImageId`, `imageVersion`, `surfaceId`, `geometryId`, `geometryVersion`). Enforces `projectId` ownership (404 on mismatch).
  - `POST /v1/jobs/{jobId}/cancel?projectId=...`: Cancels queued/processing jobs.
- **Next.js Proxy (`app/api/visualizer/jobs/`)**:
  - `POST /api/visualizer/jobs/analyze-space`
  - `GET /api/visualizer/jobs/[jobId]`
  - `DELETE /api/visualizer/jobs/[jobId]` (cancels job)

## Stage Progression
`uploading_space` -> `identifying_floor` -> `analyzing_perspective` -> `preparing_visualization` -> `ready_for_stone_selection`.
