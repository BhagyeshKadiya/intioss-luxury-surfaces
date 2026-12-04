# INTIOSS Phase 04 Geometry Benchmark Report

**Depth Model**: `depth-anything/Depth-Anything-V2-Small-hf` (rev `5426e4f0f36572d16453bbda7a8389317b1bef99`, Apache-2.0, CPU)  
**Hardware**: Intel Core i7-1185G7 (4 cores / 8 threads, 15.4 GB RAM, CPU-only)  
**Peak RSS (`50 ms` poll, all 3 models)**: `3,171.9 MB`  
**Latency**: Median Depth **`2,254 ms`** (P95 **`3,018 ms`**) | Median Geometry **`4,324 ms`** | Median Combined **`24,032 ms`** | Cache Hit **`71–243 ms`**

## 1. Controlled Mathematical Geometry Fixtures (`4 / 4` Expected Outcomes)
| Fixture ID | Status | Inlier Ratio | Round-Trip Error (px) | Full-Mask Coverage | Protected Leakage |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `ctrl_01_front_planar` | `completed` | `1.0` | `0.0` | `1.0` | `0` px |
| `ctrl_02_noisy_oblique` | `completed` | `1.0` | `0.0` | `1.0` | `0` px |
| `ctrl_03_invalid_nan_depth` | `failed` (rejected) | `0.0` | `null` | `0.0` | `0` px |
| `ctrl_04_upside_down_nonplanar` | `failed` (rejected) | `1.0` | `null` | `0.0` | `0` px |

## 2. Indoor Floor Scenes (`8 / 8` Completed — Visual Geometry Review)
| Scene ID | Provenance | Status | Method | Inlier Ratio | Coverage | RT Err (px) | Seg / Depth / Geom (ms) | Cache (ms) |
| :--- | :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| `01_salon_living_floor` | website_asset | `completed` | `method_c_depth_assisted_plane` | `1.0` | `1.0` | `0.0` | `18873 / 2371 / 3127` | `243` |
| `02_statuario_grey_floor` | website_asset | `completed` | `method_c_depth_assisted_plane` | `1.0` | `1.0` | `0.0` | `19924 / 3018 / 4998` | `237` |
| `03_montano_pulchiano_floor` | website_asset | `completed` | `method_c_depth_assisted_plane` | `1.0` | `1.0` | `0.0` | `19770 / 2457 / 3904` | `235` |
| `04_white_living_room_syn` | synthetic_ai_fixture | `completed` | `method_c_depth_assisted_plane` | `1.0` | `1.0` | `0.0` | `17798 / 2244 / 1101` | `71` |
| `05_golden_statuario_floor` | website_asset | `completed` | `method_c_depth_assisted_plane` | `1.0` | `1.0` | `0.0` | `16105 / 2136 / 3920` | `215` |
| `06_michael_angelo_floor` | website_asset | `completed` | `method_c_depth_assisted_plane` | `1.0` | `0.9996` | `0.0` | `16787 / 2125 / 4807` | `225` |
| `07_statuario_rb4384_floor` | website_asset | `completed` | `method_c_depth_assisted_plane` | `1.0` | `1.0` | `0.0` | `16103 / 2189 / 4727` | `219` |
| `08_thassos_lounge_floor` | website_asset | `completed` | `method_c_depth_assisted_plane` | `1.0` | `1.0` | `0.0` | `16936 / 2263 / 5145` | `222` |

> **Honest Note**: Uncalibrated photographs use approximate `60°` FOV intrinsics and visual geometry review; physical scale (meters) is not claimed without user room-dimension calibration.
