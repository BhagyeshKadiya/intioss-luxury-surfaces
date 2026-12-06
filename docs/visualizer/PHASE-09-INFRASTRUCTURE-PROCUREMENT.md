# Phase 09B — Cloud Infrastructure Procurement Report & Approval Gate

> **STATUS**: **STOPPED AT PROCUREMENT APPROVAL GATE** — Zero billable cloud resources have been provisioned. No credentials or payment authorization have been requested in chat.

---

## 1. Actual Storage & Runtime Sizing (Measured)
- **Local HuggingFace Model Cache (`.hf_cache` for 3 Tiny/Small checkpoints)**: `901.60 MB` (`~0.90 GB`).
- **CUDA 12.1 + PyTorch 2.5.1+cu121 + Transformers + OpenCV Container Layer**: `~7.5–9.0 GB`.
- **Canonical Prepared Stone Registry + Working Asset Buffer**: `~0.5–2.0 GB`.
- **Conclusion**: A 5 GB Network Volume is **not** sufficient for full container/model + asset + temp cache headroom; **20 GB Network Volume** is recommended.

---

## 2. Recommended Initial Trial Configuration (1× Scale-to-Zero GPU Worker)
- **GPU Tier**: **NVIDIA L4 (24 GB VRAM)** (preferred) or **RTX 4090 / A10G (24 GB VRAM)** on RunPod Serverless.
- **Scaling Policy**: `min_workers = 0` (scale-to-zero when idle), `max_workers = 1`.
- **Execution Guardrails**: `execution_timeout = 120s`, `max_retries = 1` (bounded), `HF_HUB_OFFLINE = 1`, `TRANSFORMERS_OFFLINE = 1`.

---

## 3. Estimated Official Pricing & Controlled Trial Budget (USD)
*(Reference pricing as of late 2025/2026; verify exact live rates in your RunPod/Supabase/Vercel billing dashboards before enabling)*:
1. **RunPod Serverless GPU**:
   - **NVIDIA L4 (24 GB VRAM)**: ~$0.00024–$0.00038/sec active (~$0.86–$1.37/hr active; $0/hr when scaled to zero).
   - **RTX 4090 (24 GB VRAM)**: ~$0.00031–$0.00044/sec active (~$1.12–$1.58/hr active).
   - **Cold-start overhead**: ~10–25s per cold worker wake (~$0.003–$0.01 per cold wake).
   - **RunPod Network Volume (20 GB)**: ~$0.07/GB/month → **~$1.40/month** (~$0.05/day).
2. **Supabase**:
   - **Free Tier**: $0/month (500 MB PostgreSQL, 1 GB Storage, 5 GB egress) — sufficient for initial Phase 09 private staging trial.
   - **Pro Tier (recommended before customer traffic)**: **$25/month** (8 GB DB, 100 GB Storage).
3. **Vercel Hosting**:
   - **Hobby / Existing Team Plan**: Protected Preview deployments with Vercel Authentication / Password Protection (Pro plan **$20/seat/month** if commercial team/password protection is required).
4. **Proposed Maximum Controlled Trial Expenditure Cap**: **$25.00 USD hard cap** (set RunPod spending limit to **$15–$25** with auto-stop alert; Supabase Free $0 for initial staging).

---

## 4. Dashboard Setup Instructions (When Ready to Authorize)
1. **Supabase**: Create project → run `supabase/migrations/20261205_phase08_visualizer.sql` in SQL Editor → copy `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` into Vercel Preview env vars (server-only).
2. **RunPod**: Create a **20 GB Network Volume** → build & push `services/computer-vision/Dockerfile.gpu` with `MODEL_MANIFEST.json` weights → create Serverless Endpoint (`min_workers=0`, `max_workers=1`, L4 24 GB) → set `RUNPOD_API_KEY` and `RUNPOD_ENDPOINT_ID` in Vercel Preview env vars.
3. **Vercel**: Configure **Preview-only** environment variables on branch `feature/intioss-phase09-private-cloud-staging` (`VISUALIZER_ENGINE=python-cv`, `VISUALIZER_STAGING_ENABLED=true`, `VISUALIZER_PRECISION_RENDERING_ENABLED=true`, `VISUALIZER_SESSION_SECRET`), enable Preview Deployment Protection, and keep `main` untouched (`VISUALIZER_STAGING_ENABLED=false`).

---

## 5. Resource Deletion & Rollback Instructions
- **RunPod**: Delete Serverless Endpoint → Delete 20 GB Network Volume (stops all compute & $1.40/mo storage billing immediately).
- **Supabase**: Pause or delete staging project in Dashboard → Settings → General.
- **Vercel**: Cancel/delete Preview deployment; `main` public production remains untouched on `VISUALIZER_ENGINE=legacy` and `VISUALIZER_STAGING_ENABLED=false`.
