# INTIOSS AI Visualizer — Phase 06 Implementation Summary

**Phase:** 06 — Precision Material Rendering Engine, Perspective Texture Mapping, Complete Surface Coverage & Opaque Marble Replacement  
**Branch:** `feature/intioss-precision-rendering-engine` (from `feature/intioss-stone-texture-engine` at `0369775`)  
**Production Safety:** `VISUALIZER_ENGINE=legacy`, `VISUALIZER_DETECTION_PROVIDER=legacy`, and `VISUALIZER_PRECISION_RENDERING_ENABLED=false` remain unchanged. `/ai-visualizer/dev/precision-rendering` and `/api/visualizer/renderings/*` are disabled in production.

## 1. Confirmed Phase 05 Corrections Implemented
- **Explicit Canonical Product-to-Asset Registry (`catalog_registry.py`):** Replaced substring discovery with explicit `CANONICAL_CATALOG_SLABS` mapping all `21` products from `data/products.ts`. Verified distinct SHA-256 hashes for `golden-statuario-marble` (`golden-statuario-slab.png`) and `statuario-marble` (`statuario-slab.png`), and added persistent `.texture_registry/` storage for approved catalog textures across service restarts.
- **Geometrically Aligned Material Fidelity (`texture_validation.py`):** Replaced global luminance comparison on mismatched crops with an independent `INTER_LINEAR` reference warp (`H_src_to_rect`) and true 11×11 Gaussian-windowed SSIM (`Wang et al. 2004`) over valid interior pixels.
- **Warped Texture Validity Mask (`slab_geometry.py`):** Warped `slab_mask` (with 1px boundary erosion) using `H_src_to_rect` and `BORDER_CONSTANT` (`0`) instead of `BORDER_REPLICATE` to measure actual invalid edge/background samples (`invalid_warped_ratio`).
- **100%-Valid Clean Interior Crop (`extract_clean_interior_crop`):** Iteratively shrinks crop bounds until 100% of pixels are verified inside `slab_mask`, returning `None` if no `>= 64×64` valid rectangle exists.
- **Authorization & Cache Key Hardening (`texture_preparation.py`):** Enforced server-side `is_authorized_catalog_stone` (never trusting client `isPublicCatalog`), and expanded cache keys with `source_asset_id`, `slab_thickness_mm`, `effective_public`, `include_diagnostics`, and model IDs.
- **Real-Room Homography Precision & Reflection Flagging:** Reran serialized `float64` homography validation across 8 real indoor rooms (`0.0 px` RMS across 8/8) and added `BAKED_IN_LIGHT_REFLECTION_DETECTED` detection without altering stone pixels.

## 2. Phase 06 Precision Rendering Engine (`services/computer-vision/app/services/rendering/`)
- `precision_renderer.py`: Validates mask (`M = T - P`), geometry (`float64` homographies, conditioning, orientation consistency), and authorized prepared texture; caches reusable plane-coordinate projection maps `(u_plane, v_plane)` for fast material switching.
- `material_layout.py`: Plane-space scale, rotation (`0°, 90°, 180°, 270°`), and deterministic layout (`continuous`, `repeated_slab`, `grid`) with `bookmatch="off"` by default (`two_slab` / `four_slab` opt-in).
- `texture_sampler.py`: Chunked (`<= 16384` px strips) `cv2.remap` supporting `nearest`, `bilinear`, `bicubic`, and `bicubic_mip` (Gaussian 2x mip blend to suppress moiré on distant floors).
- `compositor.py`: Strict unlit opaque replacement `O = I * (1 - M) + R * M` (`M = 1` on interior, 1px morphological edge AA strictly inside `M` and outside `P`, plus lossless hard-mask diagnostic output).
- `render_validation.py` & `render_store.py`: Measures real output diffs for outside-mask & protected-region leakage, enforces cross-project render isolation, and caches renders by full configuration hash.
