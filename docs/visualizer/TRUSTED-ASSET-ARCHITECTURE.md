# Trusted Asset Architecture (Phase 08)

## Security Principle
In production (`CV_ENVIRONMENT=production`), the browser is an untrusted client. It never supplies raw segmentation masks, protected obstacle masks, or planar homography matrices to the rendering engine.

## Flow
1. **Space Analysis (`POST /api/visualizer/jobs/analyze-space` -> `POST /v1/jobs/analyze-space`)**:
   - Next.js validates the signed `intioss_vis_sess` guest session cookie and scopes `projectId` via `scopeProjectIdToSession`.
   - Curated spaces are resolved from `VISUALIZER_SPACES` inside `public/`; custom uploads are validated by magic bytes (JPEG/PNG/WebP) and a 20 MB limit.
   - Python CV runs Grounding DINO + SAM 2.1 + Depth Anything V2 + plane geometry, then persists the original image, SHA-256 hash, target/protected masks, and float64 geometry into `services/computer-vision/.asset_registry/` via `TrustedAssetRegistry` (`trusted_assets.py`).
2. **Trusted Rendering (`POST /api/visualizer/renderings/trusted` -> `POST /v1/renderings/trusted-generate`)**:
   - Next.js validates `stoneId` against `findCatalogStoneBySlug` and forwards only IDs (`projectId`, `originalImageId`, `surfaceId`, `geometryId`, `stoneId`, `finishProfile`, `rotationDegrees`, `scaleFactor`).
   - Python CV resolves the bundle via `trusted_assets.resolve_bundle(...)`. Cross-project or missing references return HTTP 404 (`UNAUTHORIZED_REQUEST`).
   - Canonical catalog slabs are auto-prepared and persisted on cold start via `CANONICAL_CATALOG_SLABS` in `texture_preparation.py`.
