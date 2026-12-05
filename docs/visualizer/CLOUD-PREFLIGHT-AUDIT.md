# Cloud Deployment Preflight Audit (Zero-Cost Readiness)

## Inspected Artifacts
- **GPU Worker**: `services/computer-vision/runpod_handler.py`, `Dockerfile.gpu`, `requirements-gpu.txt`, `MODEL_MANIFEST.json`
- **Database & Storage**: `supabase/migrations/20261205_phase08_visualizer.sql` (9 RLS tables + 3 private storage buckets)
- **Trusted Assets & Async Jobs**: `trusted_assets.py` (`.asset_registry/`), `app/api/jobs.py`, `app/api/rendering.py`
- **Next.js & Vercel Config**: `.env.example`, `app/api/visualizer/jobs/analyze-space/route.ts`, `app/api/visualizer/renderings/trusted/route.ts`

## Key Preflight Findings
1. **Cross-Worker Asset Persistence**: Verified in `test_cross_worker_trusted_asset_registry_persistence` — `TrustedAssetRegistry` persists originals, masks, and float64 geometry to disk cleanly across independent worker instances when backed by a shared RunPod Network Volume or Supabase Private Storage.
2. **Vercel Body & Duration Limits**:
   - Vercel Serverless Functions enforce a **4.5 MB** request body limit and **10s–60s** execution timeout depending on plan.
   - *Preflight Action for Phase 09 Cloud Scale*: For >4.5 MB raw customer uploads on Vercel, issue a short-TTL Supabase signed upload URL directly from Next.js so the browser uploads straight to private storage (`visualizer-private-assets`) and passes only the asset reference to `/api/visualizer/jobs/analyze-space`.
3. **Checkpoint Parity**: `MODEL_MANIFEST.json` should pin the exact accepted CPU checkpoint IDs (`IDEA-Research/grounding-dino-tiny`, `facebook/sam2.1-hiera-tiny`, `depth-anything/Depth-Anything-V2-Small-hf`) for the first GPU parity benchmark before evaluating `-base` / `-base-plus` upgrades.
