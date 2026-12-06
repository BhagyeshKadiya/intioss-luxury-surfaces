# Cloud Infrastructure Procurement Requirements (Gate B)

To promote Phase 08 from verified local integration (Gate A) to a private online staging deployment (Gate B), the following cloud resources and credentials must be provisioned with explicit authorization:

1. **RunPod Serverless GPU**:
   - 1x Serverless Endpoint (24 GB VRAM GPU such as RTX 4090 or A10G, `min_workers=0`, `max_workers=2` for staging).
   - Network Volume (~5 GB) for cached Grounding DINO, SAM 2.1, and Depth Anything V2 weights (`MODEL_MANIFEST.json`).
   - Required secrets: `RUNPOD_API_KEY`, `RUNPOD_ENDPOINT_ID`.
2. **Supabase PostgreSQL + Private Storage**:
   - 1x Supabase project with `supabase/migrations/20261205_phase08_visualizer.sql` applied.
   - 3 private storage buckets (`visualizer-private-assets`, `visualizer-private-renders`, `visualizer-canonical-textures`).
   - Required secrets: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
3. **Vercel Preview Staging**:
   - Preview deployment scoped to `feature/intioss-website-cloud-integration` with Vercel Password/SSO Protection enabled.
   - Production `main` remains on `VISUALIZER_STAGING_ENABLED=false`.
