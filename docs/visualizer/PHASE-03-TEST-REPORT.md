# INTIOSS Phase 03 Test Report

## 1. Python Automated Tests (`pytest -v`)
- **Result**: **24 / 24 PASSED** (`6.18s`):
  - `test_health.py` (`3/3`), `test_images.py` (`6/6`), `test_security.py` (`2/2`), `test_segmentation.py` (`5/5`), `test_phase03_refinement.py` (`8/8`: positive/negative point sampling, candidate ranking, conservative refinement & disconnected floor preservation, duplicate resolution & exclusive ownership, transparent glass uncertainty, selection point validity, cross-project cache isolation & LRU/TTL eviction, production diagnostics guard).

## 2. Real Model Integration Benchmark (`scripts/run_phase03_benchmark.py`)
- **Result**: **24 / 24 executed** (`12` dev Phase 02 vs Phase 03 + `12` held-out Phase 03) on `IDEA-Research/grounding-dino-tiny` + `facebook/sam2.1-hiera-tiny` (CPU-only, `PROVISIONAL` reference annotations).
- **Latency & RAM**: Cold load `9,726 ms`, Median uncached `19,120 ms`, P95 `21,391 ms`, Cache hit `17–79 ms`, Periodic 50ms-polled Peak RAM `2,731.4 MB`.

## 3. Next.js Automated Checks
- **`tsc --noEmit`**: **PASS** (`0` errors).
- **`tests/visualizer.test.js`**: **14 / 14 PASSED** (`609.8 ms`).
- **`next lint`**: **PASS** (`No ESLint warnings or errors`).
- **`next build`**: **PASS** (verified after final edits).

## 4. Live Browser Verification (`/ai-visualizer/dev/surface-detection`)
- **Executed via Playwright** against live FastAPI (`127.0.0.1:8000`) + Next.js (`127.0.0.1:3099`):
  - `01_living_room_floor_p03`: `COMPLETED`, `cacheHit: false` — **PASS**
  - `02_living_room_cache_hit`: `cacheHit: true` (`1.1s` roundtrip) — **PASS**
  - `03_panda_bedroom_wall_p03`: `COMPLETED` (covers both dark/light veins, excludes bed/lamps/nightstands) — **PASS**
  - `04_vatican_bathroom_p03`: `COMPLETED` — **PASS**
  - `05_golden_statuario_bathroom_p03`: `COMPLETED` — **PASS**
  - `06_exterior_facade_sky_p03`: `COMPLETED` — **PASS**
  - `07_no_valid_surface_rejection`: Returned `COMPLETED` (false positive wall detection behind dining table) — **FAIL (documented)**
  - `08_race_condition_abort`: Changing `useCase` while inference was in-flight aborted cleanly and restored UI (`raceConditionButtonRestored: true`) — **PASS**
  - Browser Console Errors: `0` | HTTP >= 400 Network Errors: `0`.
