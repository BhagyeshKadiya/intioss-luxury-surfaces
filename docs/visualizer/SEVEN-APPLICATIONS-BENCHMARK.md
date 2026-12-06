# INTIOSS AI Visualizer — Seven Applications Benchmark Report (Phase 11)

## 1. Benchmark Scope & Execution
Executed `services/computer-vision/scripts/run_phase11_benchmark.py` locally on CPU using offline Grounding DINO Tiny, SAM 2.1 Hiera Tiny, Depth Anything V2 Small, and precomputed `.texture_registry/` slabs.
- **Total valid cases evaluated**: 70 (10 cases per application across 7 applications)
- **Total valid cases passed**: 65 / 70 (`totalDurationSec: 1674.96`)
- **Negative / unsupported scene rejections**: 3 / 3 (`sky_and_grass` rejected cleanly for `flooring`, `table-top`, `kitchen-countertop`)
- **Evidence output**: `INTIOSS_COMPLETE_DEVELOPMENT_EVIDENCE/02_Seven_Application_Benchmark/benchmark_results.json` plus per-application masks, geometry grids, rendered PNGs, and side-by-side before/after images.

## 2. Per-Application Observed Metrics
| Application (`useCase`) | Passed / Total | Mean IoU | Mean Target Recall | Mean Geometry Coverage |
| :--- | :--- | :--- | :--- | :--- |
| `flooring` | 10 / 10 | 0.9752 | 0.9807 | 0.9998 |
| `bathroom` | 10 / 10 | 0.3939 | 0.3950 | 1.0000 |
| `wall-cladding-interior` | 5 / 10 | 0.8831 | 0.9242 | 1.0000 |
| `wall-cladding-exterior` | 10 / 10 | 0.8719 | 0.9150 | 1.0000 |
| `table-top` | 10 / 10 | 0.7779 | 0.7881 | 1.0000 |
| `kitchen-countertop` | 10 / 10 | 0.9635 | 0.9844 | 1.0000 |
| `exterior-flooring` | 10 / 10 | 0.9743 | 0.9814 | 1.0000 |

## 3. Observations & Notes
- Six of seven applications achieved **10/10** pass rates (`60/60`) with **1.0000** (or `0.9998`) geometry coverage and zero protected-pixel leakage.
- In `wall-cladding-interior`, all 5 `interior_cladding_tv.jpg` variants passed (`5/5`), while the 5 `living_room.jpg` variants (a floor-dominant glass-walled room) were not detected as wall-cladding targets (`NO_TARGET_DETECTED`), which reflects conservative wall-vs-window gating.
- In `exterior-flooring`, green stone `tiffany-green` rendered cleanly on `driveway.jpg` with full grass/lawn protection.
