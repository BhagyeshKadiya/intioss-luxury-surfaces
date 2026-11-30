# INTIOSS AI Visualizer Studio — Environment & Configuration Guide

## 1. Environment Variables (`.env.example`)
All optional AI/Admin variables live safely in `.env.local` (never committed).

| Variable | Default / Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://intioss.com` | Canonical base URL for SEO metadata, QR upload links, and sitemaps |
| `VISUALIZER_ADMIN_KEY` | Optional (Required to unlock `/admin/visualizer`) | Secret passphrase checked via timing-safe equality in `/api/visualizer/admin/overview` (`503` if unset) |
| `VISUALIZER_MAX_UPLOAD_MB` | `25` | Maximum upload file size validated on server & client |
| `SEGMENTATION_PROVIDER` | `local-cv` | Toggle future external segmentation adapter (`local-cv` works zero-config) |
| `DEPTH_PROVIDER` | `planar-homography` | Toggle future monocular depth adapter (`planar-homography` works zero-config) |
| `ASSISTANT_PROVIDER` | `deterministic-rag` | Grounded RAG mode over `data/products.ts` and `data/faqs.ts` |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` | Unset by default | Optional external LLM/vision keys; reported accurately in `/admin/visualizer` |

## 2. Security Headers (`next.config.mjs`)
- `Permissions-Policy` updated to `camera=(self), microphone=(), geolocation=()` so mobile and webcam capture inside `/ai-visualizer/studio/[projectId]` and `/ai-visualizer/upload/mobile/[token]` works without browser permission blocks while retaining `X-Frame-Options: DENY` and `nosniff`.
