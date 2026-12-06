# INTIOSS AI Visualizer — Seven Applications Architecture (Phase 11)

## 1. Overview
Phase 11 completes all seven architectural surface applications on the trusted Python Computer Vision backend (`services/computer-vision`) and the customer-facing Next.js Studio (`components/visualizer/VisualizerStudioWorkspace.tsx`), running locally on CPU with offline Hugging Face checkpoints (`IDEA-Research/grounding-dino-tiny`, `facebook/sam2.1-hiera-tiny`, `depth-anything/Depth-Anything-V2-Small-hf`).

## 2. Supported Applications
| UI Application | Normalized `useCase` Key | Target Surface Types | Protected Classes |
| :--- | :--- | :--- | :--- |
| Flooring | `flooring` | `floor` | `rug`, `sofa`, `chair`, `table`, `tabletop`, `cabinet`, `bed`, `plant`, `tree`, `grass`, `person`, `fixture`, `appliance`, `wall`, `exterior_wall`, `ceiling`, `window`, `door`, `glass`, `sky`, `railing`, `water` |
| Bathroom | `bathroom` | `floor`, `wall`, `vanity` | `mirror`, `fixture`, `glass`, `window`, `door`, `plant`, `person`, `rug`, `cabinet` |
| Wall Cladding — Interior | `wall-cladding-interior` | `wall` | `floor`, `ceiling`, `window`, `door`, `glass`, `sofa`, `chair`, `table`, `cabinet`, `bed`, `plant`, `person`, `fixture`, `appliance`, `sky` |
| Wall Cladding — Exterior | `wall-cladding-exterior` | `exterior_wall`, `wall` | `sky`, `tree`, `plant`, `grass`, `window`, `door`, `glass`, `floor`, `railing`, `water`, `ceiling`, `bed`, `sofa`, `table`, `chair`, `rug`, `fixture` |
| Table Top | `table-top` | `tabletop`, `table` | `chair`, `floor`, `wall`, `plant`, `fixture`, `person` |
| Kitchen Countertop | `kitchen-countertop` | `countertop` | `appliance`, `sink`, `fixture`, `cabinet`, `chair`, `floor`, `wall`, `person`, `plant` |
| Exterior Flooring | `exterior-flooring` | `floor` | `grass`, `tree`, `plant`, `water`, `person`, `chair`, `table`, `sofa`, `fixture`, `wall`, `exterior_wall`, `window`, `door`, `sky`, `railing` |

## 3. End-to-End Pipeline
1. **Studio Routing**: `VisualizerStudioWorkspace.tsx` maps `project.application` via `mapApplicationToUseCase()` and submits `/api/visualizer/jobs/analyze-space` with `{ projectId, spaceId | imageDataUrl, useCase }`.
2. **Backend Job Execution**: `app/api/jobs.py` normalizes `useCase` via `normalize_use_case_key()`, loads `APPLICATION_RULES[norm_use_case]`, runs Grounding DINO + SAM 2.1 segmentation, Depth Anything V2 relative depth estimation, and `evaluate_surface_geometry()` for every accepted surface.
3. **Trusted Asset Persistence**: Each accepted surface (`surfaceId`, `target_mask`, `protected_mask`, `geometryId`, `H_p2i`, `H_i2p`) is persisted in `TrustedAssetRegistry` scoped by `projectId`.
4. **Precision Rendering**: `/api/visualizer/renderings/trusted` renders the selected canonical INTIOSS stone onto the active `surfaceId` + `geometryId` using `precision_renderer.py`, preserving original lighting, contact shadows, specular highlights, and strict protected-object masking.
5. **No Silent Legacy Fallback**: When `VISUALIZER_ENGINE=python-cv` is active and the CV service is unreachable or rejects a photograph, the UI reports a clear customer-friendly error instead of falling back to an unverified canvas heuristic.
