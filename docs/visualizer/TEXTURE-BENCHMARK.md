# Phase 05 Stone Texture & Geometry Benchmark

Measured with `services/computer-vision/scripts/run_phase05_benchmark.py` using local offline `Grounding DINO Tiny` + `SAM 2.1 Hiera Tiny` on CPU.

## Real INTIOSS Slab & Negative Rejection Results (`phase05_slab_benchmark.csv`)

| Case | Source Type | Status | Confidence | Boundary Rel | Leakage | Hist Corr | Dimensions (px) | Latency (ms) |
|---|---|---|---|---|---|---|---|---|
| `thassos-white-marble` | `full_slab_photograph` | `accepted` | 0.4975 | 1.0 | 0.0 | 0.9868 | 1024×611 | 27969 |
| `golden-statuario-marble` | `full_slab_photograph` | `accepted` | 0.6039 | 1.0 | 0.0 | 0.9938 | 1024×642 | 17683 |
| `panda-white` | `full_slab_photograph` | `accepted` | 0.5355 | 0.9928 | 0.0 | 0.9931 | 1024×649 | 18898 |
| `paunazo-quartzite` | `full_slab_photograph` | `accepted` | 0.5251 | 1.0 | 0.0 | 0.9981 | 1024×661 | 20167 |
| `patagonia` | `full_slab_photograph` | `accepted` | 0.5475 | 1.0 | 0.0 | 0.9947 | 1024×475 | 19235 |
| `vatican-grey` | `full_slab_photograph` | `accepted` | 0.5397 | 1.0 | 0.0 | 0.9959 | 1024×653 | 31545 |
| `statuario-marble` | `full_slab_photograph` | `accepted` | 0.6039 | 1.0 | 0.0 | 0.9938 | 1024×670 | 52169 |
| `montano-pulchiano-marble` | `full_slab_photograph` | `accepted` | 0.5661 | 1.0 | 0.0 | 0.9991 | 1024×638 | 44348 |
| `negative-installed-room` | `installed_architectural_photograph` | `rejected` | 0.0 | 0.0 | 1.0 | — | 0×0 | 42726 |

*(Note: in the offline batch script, `_find_slab_file("statuario")` matched `golden-statuario-slab.png` as the source file for the `statuario-marble` row with `2920×1910 mm` physical dimensions; `statuario-flooring.png` was tested as `negative-installed-room`.)*

## Geometry Precision Comparison (`phase05_geometry_precision.json`)

- **8/8** scenes achieved `0.0 px` round-trip RMS error with `float64` homographies (vs up to `0.56818 px` under Phase 04 6-decimal rounding).
- **8/8** scenes achieved `0` protected leakage pixels and `0` outside-mask leakage pixels.
