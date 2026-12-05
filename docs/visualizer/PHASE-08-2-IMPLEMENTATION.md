# INTIOSS AI Visualizer — Phase 08.2 Implementation Summary

## Scope
Phase 08.2 upgrades the lighting, contact shadow, specular reflection, semantic vegetation protection, and customer export experience without rebuilding the existing architecture or provisioning paid cloud resources.

## Key Engineering Upgrades
- **Advanced Illumination & Cast Shadow Extraction** (`illumination_estimator.py`): Expanded physical linear-light dynamic range to `[0.62, 1.32]` and added a low-frequency directional cast-shadow residual (`cv2.morphologyEx(MORPH_CLOSE)` + large `GaussianBlur`, clamped `[0.72, 1.08]`) to preserve pergola/window/furniture cast shadows while excluding high-frequency original marble veins.
- **Two-Tier Contact Shadows** (`contact_shadows.py`): Combined crisp tight umbra (`sigma_tight = max(2.0, H * 0.0045)`) with soft penumbra (`sigma_soft = max(6.0, H * 0.022)`) around floor-contacting protected edges.
- **Schlick Fresnel Specular Reflections** (`reflection_estimator.py`): Upgraded from grayscale linear attenuation to color-tinted architectural opening reflection with Schlick Fresnel grazing-angle weighting (`F0 = 0.04`).
- **Semantic-Gated Vegetation Protection** (`taxonomy.py`, `grounded_sam2_provider.py`): Added `"sky"` to `"flooring"` detector prompts and gated the green-grass guard strictly on outdoor semantic evidence (`sky`, `tree`, `grass`, `exterior_wall`, `water`) so indoor green marble, green tile, and green architectural concrete floors are never falsely excluded.
- **Studio UX & Lossless PNG Download** (`CompareShareModals.tsx`, `VisualizerStudioWorkspace.tsx`): Surfaced explicit **Lossless PNG** and **Standard JPEG** export options and awaited `engineHealthPromiseRef` to prevent legacy fallback races.
