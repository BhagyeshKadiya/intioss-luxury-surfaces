# INTIOSS AI Visualizer — Phase 07 Test Report

## 1. Python Computer Vision & Lighting Suite (`pytest`)
- **Command:** `python -m pytest tests -v` (in `services/computer-vision`, offline HF cache)
- **Result:** **56 passed, 0 failed** (`pytest_output.txt`)
- **Phase 07 Coverage (`tests/test_phase07_lighting.py`, 5 new tests):**
  - Exact IEC 61966-2-1 `srgb_to_linear` / `linear_to_srgb` round-trip.
  - Paired old-material illumination separation (`veined` vs `tiled` vs `plain`, MAE `< 0.03`, old-vein correlation `|corr| < 0.15`).
  - Contact shadow & AO boundary isolation (`1.0` everywhere outside `effective_mask`, zero protected-pixel changes).
  - Cache-disabled (`disable_cache=True`) material switching (`Orig -> Thassos` == `Orig -> Golden -> Thassos`), finish profile differentiation (`polished` vs `matte`), and fresh asset IDs on cache hits.
  - `panda-white` 1.5% quad inset fix (`EDGE_INTERPOLATION_INVALID_SAMPLES` resolved, `materialValidationStatus == "accepted"`).

## 2. Live Playwright Browser Verification (`Tests A–N` on `/ai-visualizer/dev/lighting`)
- **Tests A–D (Lit Material Switching):** `Thassos White` -> `Golden Statuario` -> `Thassos White` -> `Golden Statuario` (`100.00%` coverage, `0/0 px` leakage).
- **Test E (Finishes):** `Polished` -> `Honed` -> `Matte` verified (`test_E1_honed.png`, `test_E2_matte.png`).
- **Tests F–G (Toggles):** Contact shadows OFF/ON & Specular reflection OFF/ON verified (`test_F1/F2`, `test_G1/G2`).
- **Tests H–I (Grand Salon window light + furniture):** `montano-pulchiano-marble` (`completed`, `100.00%`, `0/0 px` leakage).
- **Test M (Cache-Disabled Switch):** `panda-white` with `disableCache=true` (`807 ms · FRESH`, `completed`).
- **Test L (AbortController):** `vatican-grey` -> `patagonia` aborted stale request (`Aborted Stale Requests: 1`, `772 ms · FRESH`).
- **Test N (Lossless PNG Download):** Downloaded `intioss-space-hotel-reception-lobby-patagonia-polished-p07.png` (`1,153,664` bytes).
- **Test K (Rejected Surface):** `wall` rejected with `UNSUPPORTED_SURFACE_FOR_PHASE06_RENDER`.
- **Browser Console Errors:** `0`.
