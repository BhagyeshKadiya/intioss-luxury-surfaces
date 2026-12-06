# Phase 08.2 Visual Acceptance Report (25-Scene Dataset)

## Acceptance Summary (`benchmark_25_scenes.json`)
- **Total Scenes Evaluated**: `25` (`5` Phase 08.1 regression scenes + `20` repository scenes)
- **Completed Renders**: `22/25` (`7/8` **Indoor Flooring** — `s25_hero_kitchen` is a countertop/backsplash closeup without a floor and was correctly rejected as `no_floor_detected`; `15/17` **Bathroom & Outdoor Exploratory**; `3` scenes total returned `no_floor_detected`)
- **Mask & Leakage Integrity on All 22 Completed Renders**: `coverageRatio = 1.0`, `protectedLeakagePixels = 0`, `outsideMaskLeakagePixels = 0`, `reflectionMethod = schlick_fresnel_horizon_specular`.

## Visual Improvements Over Phase 08.1 (`06_Phase08_1_Vs_Phase08_2_Comparisons/`)
- **Living Room (`s01_p081_living`)**: Richer window-light gradient across foreground Thassos White slabs, deeper rug/chair contact shadows, and Schlick Fresnel window sheen.
- **Outdoor Terrace (`s02_p081_terrace`)**: Pergola cast shadow and planter/pouf contact shadows integrate Statuario Marble naturally into the terrace lighting.
- **Driveway (`s03_p081_driveway`)**: Deeper overhang cast shadow on Panda White driveway with **0** grass pixels replaced (`drivewayGrassProtectedAccuracy = 1.0`).
- **Scope Honesty**: Dedicated non-flooring applications (walls, countertops, staircases, facades, tabletops) remain outside Phase 08.2 flooring acceptance and are deferred to later phases.
