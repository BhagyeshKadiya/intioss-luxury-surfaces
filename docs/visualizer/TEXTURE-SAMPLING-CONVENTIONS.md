# Texture Sampling Conventions

- **Pixel-Center Convention:** Inverse perspective mapping evaluates `[x + 0.5, y + 0.5, 1.0]` in `float64` and rejects homogeneous denominators with `|w| <= 1e-5`.
- **Aspect Ratio Preservation:** Plane coordinates `(u_plane, v_plane)` map to slab tile units preserving the prepared texture's verified `slabWidthMm / slabHeightMm` aspect ratio.
- **Vectorized Chunked Remapping (`texture_sampler.py`):** Evaluates `cv2.remap` in `16,384`-pixel strips to remain safely under OpenCV's `SHRT_MAX` (`32,767`) dimension limit at any image resolution.
- **Sampling Modes:** `nearest` (diagnostics), `bilinear`, `bicubic`, and default `bicubic_mip` (80% `INTER_CUBIC` + 20% half-res 5×5 Gaussian-filtered `INTER_LINEAR` mip to suppress distant-floor moiré without blurring veins).
