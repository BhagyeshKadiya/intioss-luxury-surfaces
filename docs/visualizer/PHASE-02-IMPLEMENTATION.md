# INTIOSS AI Visualizer — Phase 02 Implementation

**Branch**: `feature/intioss-semantic-segmentation`  
**Selected Models (Apache-2.0)**:
- Detector: `IDEA-Research/grounding-dino-tiny`
- Pixel Mask Generator: `facebook/sam2.1-hiera-tiny`

## 1. Architecture Implemented
1. **`services/computer-vision/app/services/segmentation/taxonomy.py`**:
   - 26 normalized INTIOSS taxonomy classes (`floor`, `wall`, `exterior_wall`, `ceiling`, `sky`, `window`, `door`, `countertop`, `tabletop`, `vanity`, `staircase`, `rug`, `sofa`, `chair`, `table`, `cabinet`, `bed`, `person`, `plant`, `tree`, `railing`, `glass`, `water`, `appliance`, `fixture`, `unknown`).
   - Application-specific rules (`flooring`, `wall-cladding-interior`, `exterior-flooring`, plus extensible stubs for `bathroom`, `wall-cladding-exterior`, `table-top`, `kitchen-countertop`).
2. **`services/computer-vision/app/services/segmentation/grounded_sam2_provider.py`**:
   - Lazy singleton loader with `threading.Lock()`, `trust_remote_code=False`, CPU thread capping (`CV_CPU_THREADS=4`), `torch.inference_mode()`, aspect-ratio-preserving 1024px inference resize + original-dimension mask restoration.
   - SHA-256 detection cache (`image_hash + orientation + use_case + requested_surface_types + model_ids`).
3. **`services/computer-vision/app/services/segmentation/mask_utils.py`**:
   - Protected-object mask subtraction (`Target - Protected`), Euclidean distance-transform interior `selectionPoint` with 1px zero-border padding, lossless PNG base64 encoding, and project-scoped TTL `PrivateMaskAssetStore`.
4. **Next.js Integration**:
   - `lib/visualizer/cvServiceClient.ts` (`detectSurfacesWithCvService`)
   - `app/api/visualizer/surfaces/detect/route.ts` (experimental multipart AI route, gated by `VISUALIZER_DETECTION_PROVIDER=python-cv` or dev `forceAi`)
   - `app/ai-visualizer/dev/surface-detection/page.tsx` (Development-only Surface Detection Lab comparing Legacy vs. AI Semantic masks).
   - Production remains safely on `VISUALIZER_ENGINE=legacy` and `VISUALIZER_DETECTION_PROVIDER=legacy`.
