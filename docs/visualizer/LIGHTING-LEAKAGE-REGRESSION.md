# Lighting Old-Vein Leakage & Determinism Regression

1. **Paired Old-Material Illumination Separation:**
   - Tested paired synthetic rooms with identical known illumination gradients (`veined` dark diagonal marble vs `tiled` joints vs `plain` neutral floor).
   - Recovered illumination MAE between `veined` and `plain`: **`0.0008`** (`< 0.03` gate), with near-zero correlation (`|corr| < 0.15`) against the removed diagonal veins.
2. **Cache-Disabled Material Switching (`disable_cache=True`):**
   - `Orig -> Thassos White (lit)` vs `Orig -> Golden Statuario (lit) -> Thassos White (lit)` produced **byte-for-byte identical** lossless PNG outputs (`cacheDisabledSwitchIdentical: true`).
3. **Contact Shadow & AO Mask Integrity:**
   - All pixels outside `effective_mask` (including `protected_mask`) remain exactly `1.0` in both `C_contact` and `Q_ao`.
