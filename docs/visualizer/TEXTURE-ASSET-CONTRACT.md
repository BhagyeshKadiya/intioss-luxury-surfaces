# Phase 05 Texture Asset Contract (`PreparedTextureContract`)

Defined in `services/computer-vision/app/schemas/texture.py`:

## `PreparedTextureContract`
- `textureId`: Unique identifier (`tex-<hash>`).
- `stoneId`: Canonical catalog slug (or `custom-upload`).
- `sourceAssetId`, `sourceImageHash`: Source provenance and SHA-256 content hash.
- `textureVersion`: `1`, `processingVersion`: `"p05-tex-v1"`.
- `sourceImageDimensions`: `{ width, height }`.
- `sourceAssetType`: `"full_slab_photograph" | "rectified_slab_photograph" | "material_closeup" | "installed_architectural_photograph" | "unsupported_asset"`.
- `slabCorners`: Ordered list of 4 normalized corners (`top_left`, `top_right`, `bottom_right`, `bottom_left`).
- `textureDimensions`: `{ width, height }` of the prepared rectified texture.
- `physicalSlabDimensions`: `{ slabWidthMm, slabHeightMm, slabThicknessMm, dimensionsVerified, dimensionsSource, aspectRatio, scaleStatus }`.
- `colorSpace`: e.g. `"sRGB (converted_from_embedded_icc)"` or `"sRGB (untagged_assumed)"`.
- `alphaStatus`: `"opaque_rgb" | "transparent_defects" | "invalid"`.
- `materialValidationStatus`: `"accepted" | "needs_review" | "rejected"`.
- `validationReport`: `TextureValidationReport` (`slabDetectionConfidence`, `boundaryReliability`, `cornersValid`, `backgroundLeakageRatio`, `standExclusionVerified`, `alphaOpaqueVerified`, `usableWidth`, `usableHeight`, `colorHistogramCorrelation`, `veinStructureSsim`, `warnings`, `rejectionReasons`).
- `cacheHit`, `processingTimeMs`, `preparedTexturePngBase64`, `interiorTexturePngBase64`, `diagnostics`.

## `BookmatchPreviewResponse`
- `textureId`, `arrangement` (`original | horizontal_mirror | vertical_mirror | two_slab | four_slab`), `isSimulatedDigitalBookmatch` (`true`), `disclaimer`, `dimensions`, `previewPngBase64`, `processingTimeMs`.
