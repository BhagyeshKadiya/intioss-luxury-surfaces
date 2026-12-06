# INTIOSS AI Visualizer — Application-Specific Detection & Protection Rules

## 1. Taxonomy Normalization
`services/computer-vision/app/services/segmentation/taxonomy.py` defines `RAW_TO_TAXONOMY`, `APPLICATION_RULES`, and `normalize_use_case_key()`.

Key mappings added in Phase 11 ensure foreground clutter and architectural fixtures are segmented and subtracted from target masks:
- **Interior Cladding**: `tv`, `television`, `tv screen`, `painting`, `wall art`, `curtain`, `lamp` -> `fixture`.
- **Table Top**: `plate`, `bowl`, `vase`, `glass cup`, `cutlery` -> `fixture`; `stool` -> `chair`.
- **Kitchen Countertop**: `faucet`, `tap`, `pot`, `utensil`, `cutting board` -> `fixture`; `stove`, `oven`, `refrigerator` -> `appliance`; `backsplash` -> `wall` (protected).
- **Exterior Cladding**: `roof`, `shingles`, `car`, `vehicle` -> `fixture`; `grass`, `lawn`, `shrub`, `hedge` -> `grass`.
- **Bathroom**: `bathtub`, `toilet`, `sink` -> `fixture`; `mirror` -> `mirror`; `glass`, `glass door` -> `glass`; `vanity cabinet` -> `cabinet`.

## 2. Multi-Surface & Disconnected Component Support
- `bathroom` allows `("floor", "wall", "vanity")` with `allow_disconnected_components=True` and `enable_transparent_glass_check=True`, enabling independent floor and wall stone assignment.
- `kitchen-countertop` supports disconnected countertop runs (island + L-countertop) while subtracting sinks, faucets, stoves, pots, stools, and backsplashes.
- `exterior-flooring` preserves green stone safety (canonical `calacatta-verde` is never filtered out by outdoor grass protection because target vs. protected subtraction operates solely on the scene photograph prior to material synthesis).
