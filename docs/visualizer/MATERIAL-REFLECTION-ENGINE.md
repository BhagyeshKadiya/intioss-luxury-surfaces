# Material Reflection Engine (`reflection_estimator.py`, `finish_profiles.py`)

## Single-Image Specular Approximation
- **Finish Hierarchy**:
  - `polished`: `specular_strength=0.14`, `highlight_spread=0.24`, `reflection_enabled=True`
  - `honed`: `specular_strength=0.05`, `highlight_spread=0.55`, `reflection_enabled=False`
  - `matte`: `specular_strength=0.015`, `highlight_spread=0.85`, `reflection_enabled=False`
- **Schlick Fresnel Weighting**: Extracts bright architectural openings strictly above the floor horizon (`lum > 0.55`), projects vertically with roughness-scaled Gaussian blur, and applies Schlick Fresnel attenuation (`F0 + (1 - F0) * (1 - cos_theta)^3`, clamped `[0.18, 1.0]`).

## Honest Physical Limitations
Single-image reflection estimation cannot reconstruct occluded 3D scene geometry behind the camera or off-screen light emitters. Therefore, `reflection_estimator.py` produces a conservative, blurred horizon-projected architectural sheen (`schlick_fresnel_horizon_specular`, capped at `0.24` linear) rather than claiming physically exact raytraced mirror reflections.
