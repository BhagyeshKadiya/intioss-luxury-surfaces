# Production Cost & Resource Measurement

## Measured Local CPU Baseline (`phase08_benchmark.json`)
- **Hardware**: Local CPU (`CV_DEVICE=cpu`), sample room `statuario-flooring.png`
- **Async Space Analysis (`POST /v1/jobs/analyze-space`)**: `46689.9 ms` (~46.7 s)
- **Cold Trusted Render (`thassos-white-marble`)**: `1127.38 ms`
- **Stone Switch Render (`golden-statuario-marble`)**: `683.03 ms`
- **Cached Trusted Render (`thassos-white-marble`)**: `140.4 ms`
- **Peak Process RSS**: `2739.25 MB` (~2.68 GB)

## Container & GPU Sizing Guidance
- Because Peak Process RSS reaches `2739.25 MB` with Grounding DINO + SAM 2.1 + Depth Anything V2 loaded simultaneously, GPU worker containers should be provisioned with at least **8 GB–16 GB system RAM** and **12 GB–24 GB VRAM** (e.g., RTX 4090 / A10G).
- On GPU (RTX 4090 / A10G), inference latency is expected to drop significantly vs the 46.7s CPU baseline; exact GPU timings and per-visualization USD cost will be measured once Gate B RunPod credentials are provisioned.
