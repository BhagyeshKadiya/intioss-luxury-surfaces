# INTIOSS Stone Texture Preparation Pipeline

## Pipeline Stages (`POST /v1/textures/prepare`)

1. **Upload & Format Validation**: Validates magic bytes and `max_upload_bytes` limit (`app/api/textures.py`).
2. **EXIF & ICC Color Management (`color_management.py`)**:
   - Applies `ImageOps.exif_transpose`.
   - Detects embedded ICC profiles via `ImageCms` and converts to standard `sRGB` without contrast stretching or tone curves.
   - Records `alphaStatus` (`opaque_rgb` vs `transparent_defects`).
3. **Grounding DINO + SAM 2.1 Slab Segmentation (`slab_detection.py`)**:
   - Prompts Grounding DINO for slab targets (`marble slab`, `natural stone slab`, `stone panel`), stands/supports (`metal stand`, `wooden support`, `warehouse floor`), and room disqualifiers (`sofa`, `bed`, `dining table`, `chair`, `bathtub`, `toilet`).
   - Guards against merged token spans (e.g., `"marble slab natural stone slab sofa"`) by checking slab phrases before room disqualification.
   - Rejects installed room photographs (`sourceAssetType = "installed_architectural_photograph"`, `INSTALLED_ROOM_NOT_SLAB`).
   - Refines the slab boundary using SAM 2.1 (`facebook/sam2.1-hiera-tiny`) and subtracts stand/background masks.
4. **Corner Estimation & Perspective Rectification (`slab_geometry.py`)**:
   - Extracts contour hull -> `approxPolyDP` (or `minAreaRect` fallback), orders `[TL, TR, BR, BL]`, and verifies convexity (`is_valid_convex_quad`).
   - Rectifies via `cv2.getPerspectiveTransform` + `cv2.warpPerspective(..., cv2.INTER_LANCZOS4)` using verified catalog physical aspect ratio (`slabWidthMm / slabHeightMm`) when available, capped so output never upscales past apparent source edges.
   - Extracts a conservative `clean_interior_texture` crop (`margin_ratio = 0.06`).
5. **Material Validation & Deterministic Bookmatch (`texture_validation.py`, `slab_geometry.py`)**:
   - Computes color histogram correlation and SSIM between interior source crop and rectified texture.
   - Generates `original`, `horizontal_mirror`, `vertical_mirror`, `two_slab`, and `four_slab` previews with explicit `isSimulatedDigitalBookmatch = true` disclaimer.
