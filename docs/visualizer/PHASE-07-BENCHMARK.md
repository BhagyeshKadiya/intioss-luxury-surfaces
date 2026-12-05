# Phase 07 Benchmark (`run_phase07_benchmark.py`)

Measured on Windows CPU (`Intel i7-1185G7`, offline Hugging Face models).

## Track A — Controlled Reference Isolation
- `pairedVeinMaeVsPlain`: **`0.0008`**
- `cacheDisabledSwitchIdentical`: **`true`**
- `coverageRatio`: **`1.0`**, `protectedLeakage`: **`0`**, `outsideLeakage`: **`0`**

## Track B — Automatic Pipeline Across 9 Indoor Scenes (`phase07_track_b_automatic.csv`)
- **9/9** scenes `completed` (including `panda-white` after the 1.5% quad inset fix), **`1.0` coverage**, **`0` protected leakage**, **`0` outside leakage**.
- **Initial Lit Render Latency:** Median **`1513 ms`**, P95 **`1887 ms`**.
- **Material-Switch Lit Latency (Cached Scene Lighting):** Median **`646 ms`**, P95 **`753 ms`** (under 2000 ms CPU target).
- **Full Automatic Pipeline Latency (Segmentation + Depth + Geometry + Lit Render):** Median **`31,738 ms`**.
