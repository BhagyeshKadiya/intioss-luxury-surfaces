# INTIOSS AI Visualizer — Catalog Texture Precomputation

## 1. Purpose
Preparing raw stone slab photographs through Grounding DINO + SAM 2.1 slab border detection, perspective rectification, and ICC color normalization takes several seconds per slab on CPU. Precomputing all canonical INTIOSS catalog textures into `services/computer-vision/.texture_registry/` eliminates cold-start texture latency during customer visualization.

## 2. Precomputation Script
Run:
```powershell
$env:HF_HUB_OFFLINE="1"
$env:TRANSFORMERS_OFFLINE="1"
$env:CV_SEGMENTATION_CACHE_DIR=(Resolve-Path "services\computer-vision\.hf_cache").Path
Set-Location services\computer-vision
.\.venv\Scripts\python.exe scripts\prewarm_catalog_textures.py --out-manifest "..\..\INTIOSS_COMPLETE_DEVELOPMENT_EVIDENCE\03_Texture_Precomputation\catalog_prewarm_manifest.json"
```

## 3. Verified Registry Behavior
- Iterates through all 21 entries in `CANONICAL_CATALOG_SLABS`.
- Reads the canonical source slab file, prepares and validates the rectified texture (`max_edge=1024`), and persists the contract + RGB buffer into `.texture_registry/` via `persist_catalog_texture()`.
- Verified result: `totalCatalogSlabs: 21`, `readyCount: 21`, `failedCount: 0`.
- `texture_service.get_texture_with_rgb(None, "public-catalog", stone_id=stone_id)` loads persisted textures directly from `.texture_registry/` on subsequent render calls.
