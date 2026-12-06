# INTIOSS Phase 03 Benchmark Results (PROVISIONAL Annotations)

> **Important**: Reference polygons and cutouts are **PROVISIONAL** (unverified). Do not interpret these scores as certified human pixel-level accuracy.

**Models**: `IDEA-Research/grounding-dino-tiny` + `facebook/sam2.1-hiera-tiny` (`Apache-2.0`, CPU-only)  
**Cold Model Load**: `9,726 ms` | **Warm Init**: `0 ms` | **Periodic Peak RAM (`50ms` poll)**: `2,731.4 MB`  
**Median Uncached Latency**: `19,120 ms` | **P95 Uncached Latency**: `21,391 ms` | **Cache Hit Latency**: `17`–`79 ms`

## Aggregate Summary (`24` Cases: `12` Dev + `12` Held-Out)

| Metric (PROVISIONAL) | Phase 02 Baseline (Dev) | Phase 03 Refined | Target | Status |
| :--- | :---: | :---: | :---: | :--- |
| Dev Mean IoU (`12` cases) | `0.6070` | `0.5992` | — | PROVISIONAL |
| Held-Out Mean IoU (`12` cases) | — | `0.4544` | — | PROVISIONAL |
| Interior Floor Mean IoU (`8` cases) | — | `0.8302` | `>= 0.85` | **FAIL (PROVISIONAL)** |
| Interior Floor Mean Recall (`8` cases) | — | `0.9898` | `>= 0.90` | **PASS (PROVISIONAL)** |
| Interior Wall Mean IoU (`9` cases) | — | `0.5220` | `>= 0.80` | **FAIL (PROVISIONAL)** |
| Panda White Feature Wall (`dev_04`) | `0.6063` | **`0.7488`** (`Recall 0.9281`) | `>= 0.80` | Improved (`+0.1425`), below `0.80` |
| Bathroom Mean IoU (`5` cases) | — | `0.2415` | `>= 0.75` | **FAIL (PROVISIONAL)** |
| Exterior Terrace Flooring | — | — | `>= 0.85` | **BLOCKED** (no fixture in repo) |
| Selection Point Validity | `100%` | **`100.0%`** | `100%` | **PASS** |
| Cross-Project Cache Isolation | Vulnerable | **Isolated (`100%`)** | Isolated | **PASS** |

## Notable Improvements & Honest Failure Cases
- **High-Contrast Panda White Wall (`dev_04_panda_bedroom_wall`)**: Tonal + spatial multi-point prompting lifted IoU from `0.6063` (Phase 02) to **`0.7488`** (`Recall = 0.9281`).
- **Vatican Bathroom (`dev_07_vatican_bath_floor`) & Golden Statuario Bathroom (`dev_11_golden_statuario_bath`)**: Bathroom-specific prompts lifted `dev_07` recall to `0.8962` and `dev_11` IoU from `0.2609` to `0.3713` (`Recall = 0.8254`); however, `bathroom` returns combined `floor + wall + vanity` surfaces while the provisional GT polygon covered floor only, and `val_11_paunazo_bath` scored `0.0265`.
- **Exterior Facade (`dev_12_stone_facade_exterior`)**: Dropped from `0.4659` to `0.0957` after refinement/protected subtraction.
- **Rhine Green Wall (`val_07_rhine_green_wall`)**: Returned `no_surface_detected` (`IoU = 0.0`).
- **Negative Rejection (`val_12_no_valid_surface_table`)**: Returned `completed` (false positive wall detection behind dining table, `IoU = 0.0`).
- **Production Verdict**: Keep `VISUALIZER_DETECTION_PROVIDER=legacy` and `VISUALIZER_ENGINE=legacy`.
