# Opaque Material Compositing Specification

- **Formula:** `O = I × (1 − M) + R × M` in sRGB uint8 space.
- **No Original Luminance Bleed-Through:** Multiply, overlay, soft-light, screen, and grayscale luminance transfer are strictly disabled in Phase 06 (`lightingMode = "unlit_opaque_replacement"`).
- **Interior Opacity:** `M = 1.0` for 100% of interior effective-mask pixels (`T − P`), guaranteeing complete replacement of prior marble veins and tile joints.
- **Boundary Antialiasing:** Only a 1px morphological perimeter (`hard_bool & ~erode(hard_bool, 3x3)`) blends 75% stone + 25% original pixel, strictly inside `T` and strictly excluding `P`.
- **Hard-Mask Diagnostic Output:** `hardMaskPngBase64` is retained alongside `renderedPngBase64` for independent leakage verification.
