# INTIOSS AI Visualizer — Phase 08.1 Visual Acceptance Report

## 5-Room Visual & Quantitative Acceptance (`room_metrics.json`)
All 5 customer rooms were re-exported end-to-end with original photos, detection masks, protected masks, effective masks, geometry previews, generated PNGs, and before-and-after comparisons:

| Room | Stone Applied | Analyze (ms) | Render (ms) | Coverage | Protected Leakage | Outside Leakage | Visual Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `room1_living` | `thassos-white-marble` | `45127.1` | `1010.92` | `1.0` | `0` | `0` | **ACCEPTED** — Clean floor replacement; rug, sofa, tables & reflections preserved. |
| `room2_terrace` | `statuario-marble` | `26956.89` | `961.46` | `1.0` | `0` | `0` | **ACCEPTED** — Correct Statuario Marble selected & rendered; furniture, railing & sky preserved. |
| `room3_driveway` | `panda-white` | `26603.13` | `794.02` | `1.0` | `0` | `0` | **ACCEPTED** — Zero grass replacement on right-hand lawn; facade & trees preserved. |
| `room4_bathroom` | `montano-pulchiano-marble` | `25236.74` | `838.11` | `1.0` | `0` | `0` | **ACCEPTED** — Bathroom floor replaced cleanly; tub, shower, vanity & walls preserved. |
| `room5_restaurant` | `golden-statuario-marble` | `28027.68` | `680.06` | `1.0` | `0` | `0` | **ACCEPTED** — Terrace floor replaced cleanly; tables, chairs, columns & ocean preserved. |

## Backend Readiness After Initialization (`readiness_after_init.json`)
- `status`: `"ready"`
- `segmentation`: `weightsCached=true`, `modelInitialized=true`, `inferenceTested=true`
- `depth`: `modelInitialized=true`, `inferenceTested=true`
