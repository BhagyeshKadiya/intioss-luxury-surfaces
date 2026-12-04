# INTIOSS Phase 04 Test Report

## 1. Python Automated Tests (`pytest -v`)
- **Result**: **34 / 34 PASSED** (`13.37s`), including `4 / 4` Phase 04 tests (`test_phase04_depth_geometry.py`):
  - Controlled pinhole floor plane + noisy oblique fixture (`roundTripErrorPx < 0.5`, `fullMaskCoverageRatio >= 0.995`, `protectedLeakagePixels == 0`).
  - Invalid/NaN/constant depth & non-planar rejection + unsupported surface (`wall`) rejection.
  - Security/ownership (`401`, `403`, `409`), unapproved depth model blocking (`403`), `/v1/capabilities` & `/ready`.
  - Real `depth-anything/Depth-Anything-V2-Small-hf` CPU inference, 1:1 alignment, near/far direction check, and cross-project depth cache isolation.

## 2. Next.js Automated Checks
- **`tsc --noEmit`**: **PASS** (`0` errors).
- **`tests/visualizer.test.js`**: **14 / 14 PASSED** (`230.9 ms`).
- **`next lint`**: **PASS** (`No ESLint warnings or errors`).
- **`next build`**: Verified cleanly (`59 / 59` routes including `/ai-visualizer/dev/geometry` and `/api/visualizer/geometry/estimate`).

## 3. Live Browser Verification (`/ai-visualizer/dev/geometry`)
- `test_A_statuario_grey_floor`: `completed`, `cacheHit: false` — **PASS**
- `test_I_cache_hit`: `cacheHit: true` — **PASS**
- `test_B_montano_pulchiano_floor`: `completed` — **PASS**
- `test_C_salon_living_floor`: `completed` — **PASS**
- `test_D_white_living_room_floor`: `completed` — **PASS**
- `test_G_unsupported_wall_rejected`: `unsupported_surface` — **PASS**
- `test_H_image_change_abort`: `imageChangeAbortRestored: true` — **PASS**
- Console Errors: `0` | HTTP >= 400 Network Errors: `0`.
