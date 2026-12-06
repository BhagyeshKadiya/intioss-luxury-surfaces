# Phase 06 Render Asset Contract (`RenderGenerateResponse`)

Defined in `services/computer-vision/app/schemas/rendering.py`:
- `renderId`, `requestId`, `projectId`, `originalImageId`, `imageVersion`, `surfaceId`, `surfaceType`, `stoneId`, `textureId`, `textureVersion`, `geometryId`, `geometryVersion`.
- `renderStatus`: `"completed" | "needs_review" | "rejected"`.
- `outputDimensions`: `{ width, height }`, `rendererVersion`: `"p06-unlit-v1"`, `lightingMode`: `"unlit_opaque_replacement"`.
- `layout`: `"continuous" | "repeated_slab" | "grid"`, `rotationDegrees`, `scaleFactor`, `bookmatch`: `"off" | "two_slab" | "four_slab"`, `samplingMethod`: `"bicubic_mip"`.
- `coverageRatio`, `protectedLeakagePixels`, `outsideMaskLeakagePixels`, `invalidProjectionPixels`, `cacheHit`, `processingTimeMs`.
- `validationReport`: `RenderValidationReport`, `timing`: `RenderTimingBreakdown`.
- `renderedPngBase64` (plus dev-only `hardMaskPngBase64`, `warpedTexturePngBase64`, `effectiveMaskPngBase64`).
