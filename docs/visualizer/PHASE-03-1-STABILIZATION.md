# INTIOSS Phase 03.1 Stabilization & Benchmark Correction Report

**Branch**: `feature/intioss-segmentation-stabilization` (branched from `feature/intioss-mask-refinement` at `08d0876`)  
**Models**: `IDEA-Research/grounding-dino-tiny` + `facebook/sam2.1-hiera-tiny` (`Apache-2.0`, CPU-only)  
**Production Flags**: `VISUALIZER_ENGINE=legacy`, `VISUALIZER_DETECTION_PROVIDER=legacy`

## 1. Key Phase 03.1 Corrections
1. **Bathroom Surface Classification & `requestedSurfaceTypes` Filtering**:
   - Bathroom detection now filters strictly by `requestedSurfaceTypes` (`floor`, `wall`, `vanity`) across Next.js API, FastAPI, target filtering, and cache identity keys, and never merges unrelated classes in benchmark evaluation.
   - `real_bath_vatican_floor` IoU improved from `0.2432` (Phase 03) to **`0.5260`**; `real_bath_vatican_wall` achieved **`0.5925`** (`PROVISIONAL`).
2. **Architectural Scene-Context Validation (`scene_context.py`)**:
   - Multi-cue classifier distinguishes `indoor_room`, `dining_space`, `bathroom`, `open_terrace`, `building_exterior`, and `outdoor_architectural_space`.
   - `real_neg_dining_as_exterior_cladding` (`val_12`) and `syn_neg_01_living_as_exterior_cladding` are now **cleanly rejected** (`status=no_surface_detected`, `surfaces=0`).
3. **Duplicate Suppression & Multi-Point Completion (`mask_utils.py`)**:
   - `resolve_duplicate_surfaces` no longer lets a small high-scoring fragment suppress a larger valid architectural surface (`c_area > e_area * 1.30` and `quality >= existing - 0.15`), and `sample_positive_points` incorporates complementary SAM candidate masks.
4. **Protected Class Taxonomy Fixes (`taxonomy.py`)**:
   - Fixed `mirror -> mirror`, `vanity countertop -> vanity`, `vanity cabinet -> cabinet`, `corridor wall -> wall`, `ocean -> water`.
5. **Per-Surface Validation & Phase 04 Contract (`schemas/surfaces.py`)**:
   - Added `acceptanceStatus` (`accepted` / `needs_review` / `rejected`), `rejectionReason`, `sceneContextValid`, `completenessIndicator`, `sceneContext`, and `phase04GeometryContract`.
6. **Next.js Production Build Fix (`lib/fonts.ts` + `app/fonts/`)**:
   - Replaced network-dependent `next/font/google` calls with `next/font/local` using verified OFL-1.1 `.woff2` files in `app/fonts/`, preserving all 8 brand font families and CSS variables (`next build` **PASS**, `58/58` routes).

## 2. Honest Real vs. Synthetic Benchmark Summary (`PROVISIONAL` Annotations)
- **Real Photographs (`12` cases, separated from synthetic)**:
  - Strong flooring preserved: `real_floor_salon_living` (`0.7843`), `real_floor_statuario_grey` (`0.8017`), `real_floor_montano_pulchiano` (`0.9189`).
  - Negative rejections: `2/3` (`real_neg_dining_as_exterior_cladding` & `real_neg_bedroom_as_exterior_floor` rejected; `real_neg_living_as_bathroom` false-accepted due to Grounding DINO matching living room fixtures).
  - Remaining limitations: `real_dev12_stone_facade` (`0.0` due to `indoor_room` context classification on facade crop) and `real_reg_rhine_green_wall` (`no_surface_detected`).
- **Synthetic AI Fixtures (`10` cases, strictly separated)**:
  - `syn_02_beachfront_restaurant_floor`: **`0.6410`** IoU (`scene=open_terrace`).
  - `syn_04_bathroom_floor` (`0.5062`), `syn_04_bathroom_wall` (`0.2214`), `syn_04_bathroom_vanity` (`0.2547`).
  - `syn_05_white_living_room_floor`: **`0.6595`** IoU.
  - `syn_neg_01_living_as_exterior_cladding`: **Rejected cleanly** (`1.0`).
  - Remaining limitations: `syn_01_terrace_exterior_floor` (`no_surface_detected` via `indoor_room` misclassification), `syn_03_villa_exterior_wall` (`no_surface_detected`), `syn_neg_02` & `syn_neg_03` false positives.
- **Performance**: Median uncached latency `17,876 ms`, Peak RSS (`50 ms` poll) `3,184.9 MB`.
