# INTIOSS AI Visualizer — Application Geometry Engine

## 1. Supported Surface Types
`services/computer-vision/app/services/geometry/plane_geometry.py` defines:
- `HORIZONTAL_SURFACE_TYPES = ("floor", "tabletop", "table", "countertop", "vanity")`
- `VERTICAL_SURFACE_TYPES = ("wall", "exterior_wall")`
- `SUPPORTED_SURFACE_TYPES = HORIZONTAL_SURFACE_TYPES + VERTICAL_SURFACE_TYPES`

Both `evaluate_floor_geometry` and its Phase 11 alias `evaluate_surface_geometry` accept all 7 architectural surface classes while rejecting unsupported classes (e.g., `ceiling`) with `status="unsupported_surface"`.

## 2. Plane Fitting & Homography Strategy
1. **Flooring & Exterior Flooring (`floor`)**:
   - Uses `fit_inverse_depth_plane_ransac(..., surface_type="floor")` requiring downward inverse-depth gradient (`b > 0.05`) and `compute_depth_plane_homography()` from estimated camera intrinsics `K`.
2. **Elevated Horizontal Planes (`tabletop`, `table`, `countertop`, `vanity`)**:
   - Uses `fit_inverse_depth_plane_ransac` with relaxed gradient constraint (`inl_ratio >= 0.35`, `spatial_cov >= 0.12`).
   - If depth gradient is near-coplanar or small-span, cleanly falls back to `compute_legacy_quad_homography(eff_mask)` (`geometry_method="method_c_quad_assisted_plane"`, warning `"QUAD_PERSPECTIVE_FALLBACK"`), guaranteeing an invertible `3x3` homography with bounded round-trip error.
3. **Vertical Planes (`wall`, `exterior_wall`)**:
   - Uses `compute_vertical_wall_homography(eff_mask, depth_f32, w, h)` (`geometry_method="method_c_vertical_wall_plane"`), fitting a perspective trapezoid to left/right vertical wall spans so oblique walls foreshorten naturally without floor-horizon singularities.

## 3. Precision Renderer Contract
`services/computer-vision/app/services/rendering/precision_renderer.py` accepts all `SUPPORTED_SURFACE_TYPES` and enforces homography conditioning, warped validity coverage, and zero protected-pixel leakage before compositing.
