# Advanced Lighting & Cast Shadow Engine

## Linear-Light Architecture (`color_pipeline.py`, `illumination_estimator.py`)
1. **Exact IEC 61966-2-1 sRGB ↔ Linear RGB**: All diffuse illumination, contact shadow, ambient occlusion, and specular reflection compositing executes in linear RGB (`srgb_to_linear` -> `R_lit = A_new * L_diffuse * C_contact * Q_ao + S_specular` -> soft highlight roll-off above `0.92` -> `linear_to_srgb`).
2. **Material-Independent Illumination Extraction**:
   - Fits a 6-DOF 2D quadratic surface via 5-iteration Huber-IRLS over linear floor luminance.
   - Extracts a low-frequency cast-shadow residual (`MORPH_CLOSE` 9×9 + `GaussianBlur` `sigma = max(9.0, min(H, W) * 0.028)`, clamped `[0.72, 1.08]`) to preserve broad directional sunlight and cast shadows without ever copying original floor veins.
   - Combined field clamped to `[0.62, 1.32]`.
3. **Two-Tier Contact Shadows (`contact_shadows.py`)**:
   - Tight umbra (`0.55 * exp(-0.5 * (d / sigma_tight)^2)`) + soft penumbra (`0.45 * exp(-0.5 * (d / sigma_soft)^2)`) strictly inside `effective_mask` along protected foreground contact edges.
