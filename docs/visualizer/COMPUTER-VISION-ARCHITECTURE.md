# INTIOSS Computer Vision Backend Architecture (Phase 01)

## 1. Target System Architecture

```text
Existing INTIOSS Next.js Frontend (Vercel)
  ↓  (Server-only HTTP + X-API-Key, VISUALIZER_ENGINE flag)
Next.js Backend API (/api/visualizer/engine-health, future /api/visualizer/v2/*)
  ↓
Independent Python FastAPI Computer Vision Service (services/computer-vision/)
  ├── Module A: Image Validation & Preprocessing        [ACTIVE - Phase 01]
  ├── Module B: Semantic Segmentation Provider          [CONTRACT - Phase 02]
  ├── Module C: Mask Refinement (SAM 2 / Edge Refine)   [CONTRACT - Phase 02]
  ├── Module D: Foreground Occlusion Detection          [CONTRACT - Phase 02]
  ├── Module E: Depth Estimation                        [CONTRACT - Phase 03]
  ├── Module F: Plane & Perspective Estimation          [CONTRACT - Phase 03]
  ├── Module G: Stone Texture Preparation               [CONTRACT - Phase 04]
  ├── Module H: Material Rendering                      [CONTRACT - Phase 04]
  ├── Module I: Lighting Estimation                     [CONTRACT - Phase 05]
  ├── Module J: Final Compositing                       [CONTRACT - Phase 05]
  ├── Module K: Quality Validation                      [CONTRACT - Phase 06]
  └── Module L: Optional AI Editing (n8n / Gemini)      [CONTRACT - Future]
```

## 2. Production Isolation (Phase 01)
- `VISUALIZER_ENGINE` defaults to `legacy`.
- Production visualization continues running on the existing Next.js client canvas renderer until Phases 02–05 are implemented, benchmarked, and explicitly promoted.

## 3. Security & Hosting
- **Auth**: Constant-time `X-API-Key` validation (`hmac.compare_digest`), failing closed when `CV_SERVICE_API_KEY` is empty.
- **Limits**: 15 MB max upload, 30 MP max decoded pixels (`Image.MAX_IMAGE_PIXELS`), `1536px` max preview long edge, magic-byte validation (`JPEG`, `PNG`, `WEBP`).
- **Temp Files**: Scoped `tempfile.mkstemp` with guaranteed `finally` cleanup.
- **Hosting**: Containerized via `services/computer-vision/Dockerfile`. GPU inference (Phase 02+) will run on dedicated GPU compute, not inside Vercel serverless functions.
