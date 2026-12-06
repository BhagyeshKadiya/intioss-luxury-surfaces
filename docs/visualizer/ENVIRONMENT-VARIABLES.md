# Environment Variables Reference (`.env.example`)

## Feature Flags (Server-Only)
- `VISUALIZER_ENGINE`: `legacy` (public production) | `python-cv` (staging/local)
- `VISUALIZER_DETECTION_PROVIDER`: `legacy` | `python-cv`
- `VISUALIZER_GEOMETRY_PROVIDER`: `legacy` | `python-cv`
- `VISUALIZER_PRECISION_RENDERING_ENABLED`: `false` (public production) | `true` (staging/local)
- `VISUALIZER_STAGING_ENABLED`: `false` (public production) | `true` (staging/local)

## Service & Security Secrets (Never `NEXT_PUBLIC_`)
- `CV_SERVICE_URL`: FastAPI / RunPod proxy URL (default `http://127.0.0.1:8000`)
- `CV_SERVICE_API_KEY`: Shared secret sent via `X-API-Key`
- `VISUALIZER_SESSION_SECRET`: 32+ char HMAC-SHA256 signing secret for `intioss_vis_sess`
- `RUNPOD_API_KEY`, `RUNPOD_ENDPOINT_ID`: RunPod Serverless worker credentials
- `SUPABASE_SERVICE_ROLE_KEY`: Server-side Supabase service role key
- `CV_ENVIRONMENT`: `development` | `production` (enforces production-safe endpoint restrictions)
- `CV_DEVICE`: `cpu` | `cuda`
- `HF_HUB_OFFLINE`, `TRANSFORMERS_OFFLINE`, `CV_SEGMENTATION_CACHE_DIR`: Offline HuggingFace cache controls
