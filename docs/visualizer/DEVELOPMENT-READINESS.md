# INTIOSS AI Visualizer — Development Readiness Summary

## 1. Current Status
The INTIOSS AI Visualizer is **development-ready** locally across all seven applications on branch `feature/intioss-complete-seven-applications-dev`:
- `Flooring`
- `Bathroom`
- `Wall Cladding — Interior`
- `Wall Cladding — Exterior`
- `Table Top`
- `Kitchen Countertop`
- `Exterior Flooring`

## 2. Zero-Cost & Safety Compliance
- **Zero paid cloud/API dependencies**: No RunPod, Supabase, Vercel upgrades, OpenAI, Gemini, or n8n required.
- **Offline CPU inference**: Runs on `IDEA-Research/grounding-dino-tiny`, `facebook/sam2.1-hiera-tiny`, and `depth-anything/Depth-Anything-V2-Small-hf` cached in `services/computer-vision/.hf_cache`.
- **Pre-warmed catalog**: All 21 canonical INTIOSS stone slabs are precomputed and persisted in `services/computer-vision/.texture_registry/`.
- **Production isolation**: `main` branch and Vercel production were not modified or deployed.

## 3. Running Locally
- Python CV service: `http://127.0.0.1:8000`
- Next.js Studio: `http://localhost:3000/ai-visualizer` and `http://localhost:3000/ai-visualizer/studio/new`
- Lifecycle scripts: `scripts/dev/install-backend.ps1`, `scripts/dev/start-dev.ps1`, `scripts/dev/verify-health.ps1`, `scripts/dev/stop-dev.ps1`.
