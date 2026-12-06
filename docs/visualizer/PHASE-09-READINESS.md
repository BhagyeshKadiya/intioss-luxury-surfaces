# Phase 09 Readiness & Controlled GPU Procurement Plan

## Local Software Readiness: APPROVED FOR PHASE 09 PREFLIGHT
- **Lighting & Reflections**: Linear RGB illumination + cast-shadow residual + two-tier contact shadows + Schlick Fresnel specular reflections verified.
- **Segmentation & Green-Floor Safety**: Driveway grass protection (`1.0` accuracy) and indoor green-marble non-exclusion both verified.
- **All Automated Checks**: `69/69` pytest, `14/14` Next.js unit tests, `tsc --noEmit` (0 errors), `next lint` (0 errors), clean `next build` (68 routes), Playwright UI regression.

## Controlled GPU Trial Plan (Blocked Pending Explicit Authorization)
1. Provision 1× RunPod Serverless GPU endpoint (`min_workers=0`, `max_workers=1`, 24 GB VRAM) with `MODEL_MANIFEST.json` weights pre-cached on a 5 GB Network Volume.
2. Provision 1× Supabase project and apply `supabase/migrations/20261205_phase08_visualizer.sql` (including direct-to-private-storage signed upload URLs for >4.5 MB images).
3. Deploy `feature/intioss-photorealistic-rendering-p082` to a **protected Vercel Preview URL** (`VISUALIZER_STAGING_ENABLED=true`) — keeping `main` / public production unchanged (`VISUALIZER_STAGING_ENABLED=false`).
