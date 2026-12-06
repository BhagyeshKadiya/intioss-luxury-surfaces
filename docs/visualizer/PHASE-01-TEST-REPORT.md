# INTIOSS AI Visualizer — Phase 01 Test Report

**Date**: 2026-12-04  
**Branch**: `feature/intioss-computer-vision-foundation`

## 1. Python FastAPI Automated Tests (`pytest`)
Command: `.\.venv\Scripts\python.exe -m pytest -v` (in `services/computer-vision`)  
Result: **11 / 11 PASSED** (`2.81s`)

- `test_health_endpoint` — PASS
- `test_readiness_endpoint_reports_honest_phase_01_status` — PASS
- `test_capabilities_endpoint` — PASS
- `test_analyze_valid_jpeg_preserves_aspect_ratio_and_resizes_preview` — PASS
- `test_analyze_valid_png_and_webp` — PASS
- `test_analyze_exif_orientation_normalization` — PASS
- `test_analyze_rejects_corrupt_and_unsupported_files` — PASS
- `test_analyze_rejects_oversized_upload` — PASS
- `test_surfaces_detect_returns_explicit_not_implemented` — PASS
- `test_unauthorized_request_rejected_when_missing_or_wrong_key` — PASS
- `test_fail_closed_when_service_api_key_unconfigured` — PASS

## 2. Local Next.js ↔ FastAPI Integration Tests
- Python service stopped → `GET /api/visualizer/engine-health` returns `503` (`SERVICE_UNAVAILABLE`). — **PASS**
- Python service running → `GET /api/visualizer/engine-health` returns `200` (`cvServiceReachable: true`, `activeEngine: "legacy"`, `capabilities.imagePreprocessing: true`, `semanticSegmentation: false`). — **PASS**
- Invalid `X-API-Key` to `POST /v1/images/analyze` → `401 UNAUTHORIZED_REQUEST`. — **PASS**

## 3. Next.js Regression & Build Checks
- `tsc --noEmit`: 0 errors — **PASS**
- `node --test .tmp-test/tests/visualizer.test.js`: **14 / 14 PASSED** — **PASS**
- `npm.cmd run lint`: 0 warnings/errors — **PASS**
- `npm.cmd run build`: 57/57 routes compiled — **PASS**
