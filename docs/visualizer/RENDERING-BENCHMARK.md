# Phase 06 Rendering Benchmark (Track A & Track B)

Measured via `services/computer-vision/scripts/run_phase06_benchmark.py` on Windows CPU (`Intel i7-1185G7`, 15.4 GB RAM, offline Hugging Face models).

## Real-Room Serialized Homography Precision (`phase06_real_room_homography_precision.json`)
- **8/8** real indoor photographs achieved **`0.0 px`** serialized `float64` round-trip RMS error (`orientationConsistency: consistent`).

## Track B — Automatic End-to-End Pipeline (8 Indoor Rooms)
- **8/8** rooms achieved **`1.0` (100%)** valid floor coverage, **`0`** protected-region leakage pixels, **`0`** outside-mask leakage pixels, and **`0`** invalid projection pixels.
- **7/8** completed with `renderStatus = "completed"`; `golden_statuario_living` with `panda-white` honestly flagged `needs_review` (`EDGE_INTERPOLATION_INVALID_SAMPLES` from Phase 05 texture edge validation).

## Track A — Material-Only Switch Latency (Cached Projection Map)
- **Median render latency:** **`422.0 ms`** (including PNG encoding & validation).
- **P95 render latency:** **`754 ms`** (CPU target `< 2000 ms` met).
- **Cache hit latency:** **`16 ms`** (`statuario_grey_living`).
- **Peak traced Python RAM:** **`1559.1 MB`**.
