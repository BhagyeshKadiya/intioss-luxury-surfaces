# INTIOSS AI Visualizer — Local Windows Development Setup

## 1. Prerequisites
- Node.js 20+ (verified with Node v24.14.1) and `npm` dependencies installed (`npm install`).
- Python 3.11+ with `services/computer-vision/.venv` created and offline Hugging Face cache present in `services/computer-vision/.hf_cache`.
- `.env.local` configured with:
  - `VISUALIZER_ENGINE=python-cv`
  - `VISUALIZER_STAGING_ENABLED=true`
  - `CV_SERVICE_URL=http://127.0.0.1:8000`
  - `CV_SERVICE_API_KEY=intioss-local-trial-key`

## 2. Reproducible Scripts (`scripts/dev/`)
- **Install & Prewarm Backend**:
  `powershell -ExecutionPolicy Bypass -File scripts\dev\install-backend.ps1`
- **Start Both Servers** (Python CV on `127.0.0.1:8000` + Next.js on `127.0.0.1:3000`):
  `powershell -ExecutionPolicy Bypass -File scripts\dev\start-dev.ps1`
- **Verify Health**:
  `powershell -ExecutionPolicy Bypass -File scripts\dev\verify-health.ps1`
- **Stop Servers**:
  `powershell -ExecutionPolicy Bypass -File scripts\dev\stop-dev.ps1`

## 3. Offline Model Manifest
All inference runs locally on CPU using the exact Phase 09A checkpoints:
- `IDEA-Research/grounding-dino-tiny`
- `facebook/sam2.1-hiera-tiny`
- `depth-anything/Depth-Anything-V2-Small-hf`
