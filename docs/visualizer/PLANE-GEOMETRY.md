# INTIOSS Phase 04 Floor Plane Reconstruction & Line Geometry

- **Camera Assumptions**: Uses caller-supplied pinhole intrinsics (`calibrated`) when provided, or documented approximate `60°` horizontal FOV pinhole intrinsics (`cx = w/2`, `cy = h/2`, zero distortion, `approximate_camera`).
- **Conservative Interior Sampling**: Erodes `effective_mask` (`target - protected - invalid_depth`) by `7x7` ellipse ONLY for RANSAC plane fitting (`<= 2500` stratified samples), preserving the full `effective_mask` for rendering and grid projection.
- **RANSAC Inverse-Depth Fitting**: Fits `d(x_n, y_n) = a*x_n + b*y_n + c` over `150` iterations + OLS refinement on inliers; enforces `inlierRatio >= 0.45`, `spatialCoverageRatio >= 0.18` (4x4 grid), and `b > 0.05` (downward floor slope).
- **Architectural Lines**: OpenCV LSD (`LSD_REFINE_STD`) runs outside the interior marble-vein core (or on structural segments `>= 18%` width) and filters near-vertical wall edges (`78°–102°`) before clustering vanishing directions.
