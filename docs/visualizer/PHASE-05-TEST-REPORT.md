# INTIOSS AI Visualizer — Phase 05 Test Report

## 1. Python Computer Vision Test Suite (`pytest`)
- **Command:** `python -m pytest tests -v` (in `services/computer-vision`, offline HF cache)
- **Result:** **43 passed, 0 failed** (`pytest_output.txt`)
- **Phase 05 Coverage (`tests/test_phase05_texture_engine.py`, 9 tests):**
  - Full `float64` homography serialization & `<0.5 px` round-trip (`test_geometry_homography_full_precision_round_trip`).
  - Actual pixel leakage measurement in `render_diagnostic_grid` (`test_diagnostic_grid_measures_actual_pixel_leakage`).
  - Convex quad corner ordering & bowtie self-intersection rejection (`test_corner_ordering_and_convex_quad_validation`).
  - Perspective rectification without upscaling + clean interior crop + fidelity correlation (`test_rectification_no_upscale_and_clean_interior_crop`).
  - ICC profile conversion to `sRGB` and alpha transparency detection (`test_icc_color_management_and_alpha_detection`).
  - Deterministic 2-slab & 4-slab bookmatch mirroring (`test_bookmatch_deterministic_mirroring`).
  - Cross-project private texture isolation (`test_private_texture_cross_project_isolation`).
  - Real `thassos-slab.png` end-to-end API preparation, cache hit, & bookmatch (`test_api_prepare_real_thassos_slab_and_bookmatch`).
  - Real `statuario-flooring.png` installed-room rejection (`test_api_rejects_installed_room_photograph`).

## 2. Next.js TypeScript, Unit Tests, Lint & Production Build
- **TypeScript (`tsc --noEmit`):** **0 errors** (`tsc_noemit.txt`)
- **Visualizer Unit Tests (`node --test -r ./tests/register-alias.cjs .tmp-test/tests/visualizer.test.js`):** **14/14 passed** (`nextjs_visualizer_tests.txt`)
- **ESLint (`npm run lint`):** **0 errors** (`nextjs_lint.txt`; 3 standard `@next/next/no-img-element` warnings on base64 preview `<img>` elements)
- **Production Build (`npm run build`):** **63/63 static pages + dynamic `/ai-visualizer/dev/texture-lab` & `/api/visualizer/textures/*` built cleanly** (`nextjs_build.txt`)

## 3. Live Playwright Browser Verification (`Tests A–J` on `/ai-visualizer/dev/texture-lab`)
- **Tests A–E (Real Slabs):** `thassos-white-marble`, `golden-statuario-marble`, `panda-white`, `montano-pulchiano-marble`, `paunazo-quartzite` — all prepared and captured (`test_A`–`test_E`).
- **Tests F–G (Bookmatch):** 2-Slab & 4-Slab bookmatch previews rendered on `paunazo-quartzite` (`test_F`, `test_G`).
- **Test H (Installed Room Rejection):** `statuario-flooring.png` rejected with `INSTALLED_ROOM_NOT_SLAB` (`test_H_installed_room_rejected.png`).
- **Test I (Cache Hit):** `thassos-white-marble` warm pass `41053 ms · FRESH` -> second pass `2 ms · CACHE HIT` (`test_I_cache_hit.png`).
- **Test J (AbortController Recovery):** Switching from `vatican-grey` to `patagonia` aborted the stale request (`Aborted Stale Requests: 1`) and settled cleanly on `patagonia` (`accepted`) with **0 browser console errors** (`browser_test_results.json`).
