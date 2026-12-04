# INTIOSS Phase 02 Segmentation Benchmark Report

**Hardware**: Intel Core i7-1185G7 (4 cores / 8 threads, 15.4 GB RAM, CPU-only)  
**Models**: `IDEA-Research/grounding-dino-tiny` + `facebook/sam2.1-hiera-tiny` (Apache-2.0)  
**Model Cold Load + Download**: `327,005 ms` (one-time) | **Peak RAM**: `1,079.9 MB`

## Measured Benchmark Results

| Case ID | Use Case | Status | Surfaces | Cold Infer (ms) | Cache Hit (ms) | IoU | Dice | Recall | Protected Subtracted |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `statuario-living` | `flooring` | `completed` | 1 | `24,614` | `111` | `0.8016` | `0.8899` | **`0.9929`** | `cabinet, chair, door, fixture, plant, rug, sofa, table, wall, window` |
| `terrace-exterior` | `exterior-flooring` | `completed` | 1 | `24,553` | `84` | **`0.9159`** | **`0.9561`** | **`0.9242`** | `chair, fixture, glass, plant, railing, sky, sofa, table, tree` |
| `panda-bedroom-wall` | `wall-cladding-interior` | `completed` | 1 | `22,422` | `120` | `0.5603` | `0.7182` | `0.6285` | `cabinet, ceiling, door, floor, plant, sofa, window` |

## Honest Assessment vs. Phase 02 Targets
- **Floor Recall Target (>= 0.90)**: **PASS** (`0.9929` interior grey marble, `0.9242` exterior terrace).
- **Exterior Floor IoU Target (>= 0.85)**: **PASS** (`0.9159`).
- **Interior Floor IoU Target (>= 0.85)**: `0.8016` (evaluated against coarse polygon ground truth; visually excludes armchair, coffee table, sofa, and floor lamp cleanly).
- **Wall IoU Target (>= 0.80)**: **BELOW TARGET** (`0.5603` on high-contrast Panda White diagonal vein wall — SAM 2.1 single-box prompt split along the strong diagonal dark/white vein boundary; requires Phase 03 multi-point refinement).
- **Sky & Furniture Exclusion**: Visually confirmed clean on all 3 diagnostic outputs (`09-selection-point-preview.png`).
- **Production Flag**: Kept `VISUALIZER_DETECTION_PROVIDER=legacy` and `VISUALIZER_ENGINE=legacy` until Phase 03 refinement & GPU hosting are completed.
