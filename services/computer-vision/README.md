# INTIOSS Computer Vision Service (Phase 01 Foundation)

Independent Python FastAPI service for architectural image validation, preprocessing, and future semantic segmentation / depth / perspective / rendering pipelines.

## Local Setup (Windows PowerShell)

```powershell
cd services/computer-vision
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

## Cross-Platform Setup (macOS / Linux)

```bash
cd services/computer-vision
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

## Run Tests

```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

## Endpoints (Phase 01)

- `GET /health` — Service liveness
- `GET /ready` — Dependency & model readiness (honest reporting)
- `GET /v1/capabilities` — Active capability flags
- `POST /v1/images/analyze` — Image validation, EXIF normalization, metadata & preview sizing (requires `X-API-Key`)
- `POST /v1/surfaces/detect` — Phase 02 contract stub (`501 CAPABILITY_NOT_IMPLEMENTED`)
