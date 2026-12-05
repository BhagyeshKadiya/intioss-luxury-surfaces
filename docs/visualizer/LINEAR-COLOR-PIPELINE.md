# Linear-Light Color Science Pipeline (`color_pipeline.py`)

1. **sRGB Decode:** IEC 61966-2-1 piecewise transfer function converts `uint8` sRGB `[0..255]` to `float32` linear RGB `[0..1]`.
2. **Linear Lighting Equation:** `R_lin = A_lin * L_diffuse * C_contact * Q_ao + S_specular`.
3. **Soft Highlight Roll-Off:** Linear values above `0.92` compress smoothly (`0.92 + over / (1 + 3.5 * over)`) to prevent harsh white clipping.
4. **sRGB Encode:** Piecewise linear-to-sRGB conversion with `nan_to_num` finite guards returns `uint8` sRGB. Unselected room pixels outside `effective_mask` remain untouched.
