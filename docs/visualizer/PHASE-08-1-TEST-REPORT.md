# INTIOSS AI Visualizer — Phase 08.1 Test Report

## Automated Test Results
- **Python CV Suite (`pytest tests -v`)**: **64 passed, 0 failed, 0 skipped** in `250.25s` (`pytest_output.txt`), including 4 new tests in `tests/test_phase08_1_acceptance.py`:
  - `test_grass_taxonomy_protected_for_flooring_and_exterior`
  - `test_canonical_stone_ids_and_distinct_source_hashes` (verifies distinct SHA-256 hashes for `thassos-white-marble`, `golden-statuario-marble`, `statuario-marble`, `panda-white`, `montano-pulchiano-marble`)
  - `test_negative_exterior_sky_foliage_scene_rejected_for_flooring` (synthetic sky + lawn negative exterior scene returns 0 floor surfaces)
  - `test_driveway_zero_grass_leakage_and_readiness_ready` (verifies grass pixels in `0959f7ff.jpg` have mean pixel diff `< 3.0` after rendering `panda-white`, and `/ready` returns `status="ready"` with `weightsCached=True`, `modelInitialized=True`, `inferenceTested=True`)
- **TypeScript (`tsc --noEmit`)**: **0 errors** (`tsc_output.txt`).
- **ESLint (`next lint`)**: **0 errors** (5 pre-existing `<img>` warnings in dev lab files) (`nextjs_lint.txt`).
- **Next.js Visualizer Unit Tests (`tests/visualizer.test.ts`)**: **14/14 passed** (`nextjs_visualizer_tests.txt`).
- **Clean Production Build (`next build`)**: **Passed** across all 68 routes (`nextjs_build.txt`).
- **Playwright Phase 08.1 Regression (`playwright_phase08_1_regression.json`)**:
  - `statuarioSearchFirstResult`: `"Statuario Marble"`
  - `drivewayUiPassed`: `true` (`pageErrors: []`)
  - `backendFailureMessage`: `"Our visualization engine is temporarily unavailable. Please retry in a moment."`
