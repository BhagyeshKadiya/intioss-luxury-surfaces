# INTIOSS Phase 02 Segmentation Benchmark Report

**Hardware**: Intel Core i7-1185G7 (4 cores / 8 threads, 15.4 GB RAM, CPU-only)  
**Models**: `IDEA-Research/grounding-dino-tiny` + `facebook/sam2.1-hiera-tiny` (`Apache-2.0`)  
**Model Load Time**: `36,594 ms` | **Peak RAM**: `1,499.5 MB` | **Total Benchmark Cases**: `12`

## Summary Metrics (12 Approved Architectural Scenes)

- **Mean Floor IoU (8 flooring/exterior-flooring scenes)**: `0.6631`
- **Mean Floor Recall (8 flooring/exterior-flooring scenes)**: `0.7747`
- **Mean Wall IoU (4 wall-cladding-interior scenes)**: `0.6254`
- **Mean Wall Recall (4 wall-cladding-interior scenes)**: `0.6978`
- **Protected-Object Leakage Ratio**: `0.0` across all `12 / 12` scenes (all detected foreground classes subtracted)
- **Warm Cache Hit Latency**: `43 ms` – `124 ms` (`cacheHitConfirmed: true` on all `12 / 12` cases)

## Measured Per-Case Benchmark Results

| Case ID | Scene Type | Use Case | Status | Surfaces | Cold Infer (ms) | Cache Hit (ms) | IoU | Dice | Recall | Protected Leakage |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `01_salon_living_floor` | Complex Interior Living Room | `flooring` | `completed` | 1 | `36,356` | `123` | `0.7843` | `0.8791` | **`0.9929`** | `0.0` |
| `02_statuario_grey_marble_floor` | Grey Veined Marble Living Room | `flooring` | `completed` | 1 | `25,611` | `44` | `0.8016` | `0.8899` | **`0.9929`** | `0.0` |
| `03_terrace_exterior_floor` | Lounge / Terrace Flooring | `exterior-flooring` | `completed` | 1 | `18,677` | `47` | **`0.9159`** | **`0.9561`** | **`0.9242`** | `0.0` |
| `04_panda_bedroom_wall` | High-Contrast Veined Feature Wall | `wall-cladding-interior` | `completed` | 1 | `32,283` | `88` | `0.5896` | `0.7419` | `0.6027` | `0.0` |
| `05_ocean_waves_bedroom_wall` | Cove-Lit Bedroom Wall | `wall-cladding-interior` | `completed` | 2 | `31,569` | `124` | `0.7726` | `0.8717` | `0.7849` | `0.0` |
| `06_patagonia_bathroom_wall` | Master Bathroom Wall | `wall-cladding-interior` | `completed` | 1 | `27,822` | `61` | `0.5938` | `0.7451` | `0.6331` | `0.0` |
| `07_vatican_shower_floor` | Walk-In Bathroom Floor | `flooring` | `completed` | 1 | `18,993` | `43` | `0.1270` | `0.2253` | `0.1270` | `0.0` |
| `08_amazon_green_living_wall` | Exotic Green Feature Wall | `wall-cladding-interior` | `completed` | 2 | `20,771` | `82` | `0.5456` | `0.7060` | `0.7705` | `0.0` |
| `09_golden_statuario_flooring` | Open Living Room Floor | `flooring` | `completed` | 1 | `29,793` | `88` | `0.8108` | `0.8955` | **`0.9934`** | `0.0` |
| `10_michael_angelo_flooring` | Contemporary Architectural Floor | `flooring` | `completed` | 1 | `29,361` | `68` | `0.7705` | `0.8704` | **`0.9927`** | `0.0` |
| `11_golden_statuario_bathroom` | Luxury Bathroom Floor | `flooring` | `completed` | 1 | `26,618` | `111` | `0.1817` | `0.3075` | `0.1817` | `0.0` |
| `12_montano_pulchiano_flooring` | Modern Salon Marble Floor | `flooring` | `completed` | 1 | `32,029` | `68` | **`0.9127`** | **`0.9543`** | **`0.9931`** | `0.0` |

## Honest Assessment & Individual Failed Cases

- **Living Room & Exterior Terrace Flooring (6 cases: `01`, `02`, `03`, `09`, `10`, `12`)**: Recall is `0.9242`–`0.9934`, with `03_terrace_exterior_floor` (`0.9159` IoU) and `12_montano_pulchiano_flooring` (`0.9127` IoU) exceeding the `0.85` IoU target. Cases `01`, `02`, `09`, and `10` achieve `0.9927`–`0.9934` recall against reference floor polygons while cleanly excluding sofas, tables, rugs, chairs, and plants (`0.0` leakage).
- **Failed Flooring Cases (`07_vatican_shower_floor` IoU `0.1270`, `11_golden_statuario_bathroom` IoU `0.1817`)**: In tight bathroom scenes with glass enclosures, vanities, and fixtures, single-box Grounding DINO + SAM 2.1 under-segmented the visible floor plane. Both are logged as failed cases requiring Phase 03 bathroom-specific multi-point refinement.
- **Wall Cladding Cases (`04`, `05`, `06`, `08`)**: Mean Wall IoU is `0.6254` (below the `>= 0.80` target). High-contrast diagonal veining (`04_panda_bedroom_wall`), cove lighting (`05_ocean_waves_bedroom_wall`), and multi-panel framing (`08_amazon_green_living_wall`) cause SAM 2.1 single-box prompting to split along strong vein/shadow boundaries.
- **Sky & Foreground Exclusion**: `0.0` protected-object leakage across all 12 cases (`sky`, `railing`, `tree`, `sofa`, `chair`, `table`, `rug`, `plant`, `window`, `door`, `cabinet`, `fixture`, `person`).
- **Production Flag**: Kept `VISUALIZER_DETECTION_PROVIDER=legacy` and `VISUALIZER_ENGINE=legacy` until Phase 03 multi-point refinement and GPU hosting are completed.
