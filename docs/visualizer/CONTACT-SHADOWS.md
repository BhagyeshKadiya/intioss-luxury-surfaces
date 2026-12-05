# Contact Shadows & Ambient Occlusion Approximation

## Contact Shadows (`contact_shadows.py`)
- Identifies genuine floor-contacting edges where `protected_mask` pixels sit 1–2 px directly above visible `effective_mask` floor pixels (avoiding uniform outlines around elevated surfaces).
- Computes Euclidean distance transform (`cv2.DIST_L2`) from contact edges with Gaussian falloff (`sigma = max(4.0, 0.016 * H)`) strictly inside `effective_mask` (`protected_mask` remains untouched).

## Ambient Occlusion (`ambient_occlusion.py`)
- Computes a restrained 2D boundary-distance occlusion factor (`sigma = max(8.0, 0.032 * H)`, `Q in [0.68, 1.0]`) from non-floor wall/architecture boundaries (`~target_mask & ~protected_mask`).
- Explicitly documented as a 2D geometric approximation (not ray-traced physical AO) and toggleable independently for diagnostics.
