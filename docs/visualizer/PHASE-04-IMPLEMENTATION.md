# INTIOSS Phase 04 Implementation Report

**Branch**: `feature/intioss-depth-perspective-engine` (branched from `feature/intioss-segmentation-stabilization` at `7f80054`)  
**Depth Model**: `depth-anything/Depth-Anything-V2-Small-hf` (rev `5426e4f0f36572d16453bbda7a8389317b1bef99`, Apache-2.0, CPU-only, safetensors)  
**Production Flags**: `VISUALIZER_ENGINE=legacy`, `VISUALIZER_DETECTION_PROVIDER=legacy`

## Key Phase 04 Additions
1. **Depth Anything V2 Small Provider (`depth_anything_provider.py`)**:
   - Lazy-loaded CPU inference with `AutoImageProcessor` + `AutoModelForDepthEstimation`, `trust_remote_code=False`, EXIF orientation normalization, and bicubic interpolation back to `(orig_w, orig_h)` for 1:1 mask alignment.
   - Bounded project-agnostic `BoundedDepthCache` + project-scoped `PrivateDepthAssetStore` storing compressed `.npz` `float32` relative inverse-depth arrays.
2. **Floor Plane & Homography Engine (`plane_geometry.py`)**:
   - RANSAC affine inverse-depth plane fitting (`d(x_n, y_n) = a*x_n + b*y_n + c`) on conservative interior samples.
   - OpenCV LSD architectural line detection (suppressing interior marble veins) & vanishing-point estimation.
   - 3x3 projective homography `H_plane_to_image = K @ [u_axis, v_axis, P0]` + inverse `H_image_to_plane`, conditioning & round-trip validation (`< 0.5 px`).
   - Full-mask procedural diagnostic grid projection covering disconnected floor regions while preserving protected cutouts.
3. **FastAPI Endpoints (`api/geometry.py`) & Next.js Geometry Lab (`/ai-visualizer/dev/geometry`)**:
   - `POST /v1/depth/estimate`, `POST /v1/geometry/estimate`, `POST /v1/geometry/grid-preview`, `GET /v1/geometry/results/{geometryId}`, plus updated `/ready` and `/v1/capabilities`.
