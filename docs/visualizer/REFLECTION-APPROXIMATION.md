# Specular Reflection Approximation

`reflection_estimator.py` never copies original floor RGB pixels (which contain old marble veins). Instead, when `finish.reflection_enabled` is `True` (`polished`):
1. Extracts bright architectural openings/windows strictly above the floor horizon `horizon_y` (`lum > 0.58`).
2. Projects that upper light evidence symmetrically below `horizon_y` and applies roughness-scaled Gaussian blur (`k_rad` proportional to `highlight_spread`).
3. Applies grazing-angle Fresnel attenuation and scales by `finish.specular_strength` (automatically attenuated by 70% if `SOURCE_BAKED_SPECULAR_HIGHLIGHTS` is present on the prepared slab, such as `thassos-white-marble`).
4. Disabled (`0.0`) for `honed` and `matte` finishes or when no bright opening evidence exists (`no_bright_opening_evidence`).
