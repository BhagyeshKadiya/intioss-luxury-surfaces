# INTIOSS AI Visualizer — Phase 05 Implementation Summary

**Phase:** 05 — Original Natural Stone Texture Preparation, Material Fidelity, Catalog Integration & Geometry Contract Hardening  
**Branch:** `feature/intioss-stone-texture-engine` (from `feature/intioss-depth-perspective-engine` at `4f26caf`)  
**Production Safety:** `VISUALIZER_ENGINE=legacy` and `VISUALIZER_DETECTION_PROVIDER=legacy` remain unchanged. `/ai-visualizer/dev/texture-lab` and `/api/visualizer/textures/*` return `404` / `503` in `NODE_ENV=production`.

## Key Deliverables

1. **Phase 04 Geometry Contract Hardening**:
   - Removed 6-decimal truncation on `homographyPlaneToImage` and `homographyImageToPlane` in `services/computer-vision/app/services/geometry/geometry_service.py` (preserving full `float64` precision).
   - Added `lineEvidenceUsed`, `orientationConsistencyStatus`, `roundTripMaxErrorPx`, and `roundTripP95ErrorPx` to `services/computer-vision/app/schemas/geometry.py`.
   - Updated `render_diagnostic_grid` in `services/computer-vision/app/services/geometry/plane_geometry.py` to measure actual modified pixels vs `effective_mask` and `protected_mask`, added VP-vs-depth-horizon consistency validation (`ORIENTATION_LINE_CONTRADICTION`), and explicitly labeled the 30% grid preview blend as diagnostic-only.

2. **FastAPI Stone Texture Preparation Engine (`services/computer-vision/app/services/texture/`)**:
   - `color_management.py`: ICC profile conversion to `sRGB` via `Pillow` (`ImageCms`), EXIF orientation normalization, and alpha transparency detection.
   - `slab_detection.py`: Grounding DINO + SAM 2.1 stone slab localization, stand/rack/floor exclusion, and installed room photograph rejection (`INSTALLED_ROOM_NOT_SLAB`).
   - `slab_geometry.py`: Convex quadrilateral corner ordering (`TL, TR, BR, BL`), self-intersection rejection, `INTER_LANCZOS4` perspective rectification (no upscaling beyond source edge), clean interior crop extraction, and deterministic bookmatch rendering (`original`, `horizontal_mirror`, `vertical_mirror`, `two_slab`, `four_slab`).
   - `texture_validation.py`: Enforces Strict Material Lock (`colorHistogramCorrelation`, `veinStructureSsim`, `backgroundLeakageRatio`, `standExclusionVerified`, `alphaOpaqueVerified`).
   - `texture_preparation.py` + `app/api/textures.py`: Exposes `POST /v1/textures/prepare`, `GET /v1/textures/{textureId}`, `GET /v1/textures/{textureId}/validation`, and `POST /v1/textures/{textureId}/bookmatch-preview` with `PrivateTextureStore` cross-project isolation and `BoundedTextureCache`.

3. **Next.js Integration & Dev Texture Lab**:
   - Extended `lib/visualizer/cvServiceClient.ts` with `prepareStoneTextureWithCvService` and `previewBookmatchWithCvService`.
   - Added `app/api/visualizer/textures/prepare/route.ts` and `app/api/visualizer/textures/bookmatch/route.ts` (resolving canonical catalog slugs via `findCatalogStoneBySlug` — never accepting arbitrary external URLs).
   - Built dev-only `/ai-visualizer/dev/texture-lab` (`app/ai-visualizer/dev/texture-lab/page.tsx` + `components/visualizer/TextureLabClient.tsx`) with `AbortController` stale-request cancellation.
