# Phase 09A — Mandatory Preflight Corrections

## 1. Benchmark Accuracy & Category Clarification
- Raw Phase 08.2 benchmark (`benchmark_25_scenes.json`):
  - **25 scenes evaluated**, **22 completed**, **3 `no_floor_detected`**.
  - **Indoor flooring**: `7/8` completed (`s25_hero_kitchen`, `Intioss_Ice-Berg_Kitchen-Countertop-Backsplash_05.png`, is a countertop/backsplash closeup without a visible floor, so `no_floor_detected` is a correct rejection rather than a missed floor).
  - **Bathroom & outdoor exploratory**: `15/17` completed.
  - Rendering completion (`22/25`) is tracked separately from segmentation IoU / protected-region accuracy.

## 2. Reproducible Test Fixtures & Green-Floor Safety
- Removed hardcoded `C:\Users\DC\...` user-directory paths from `test_phase08_1_acceptance.py` and `test_phase08_2_photorealistic.py`.
- Added repository-relative fixtures under `services/computer-vision/tests/fixtures/` (`living_room.jpg`, `driveway.jpg`) with strict `assert path.exists()`.
- Fixed the `grounded_sam2_provider.py` vegetation guard: it now requires `scene_ctx.context in ("building_exterior", "open_terrace", "outdoor_architectural_space")` AND `not ({"rug", "sofa", "bed"} & protected_labels_found)` AND outdoor semantics (`sky`, `tree`, `grass`, `exterior_wall`, `water`) so indoor rooms with green marble floors AND outdoor trees/sky visible through windows are **never** falsely excluded.
- Added shaded/brown grass driveway protection test (`protectedAccuracy >= 0.99`).

## 3. Material Download Verification (PNG & JPEG)
- Fixed `onDownloadModified(false)` in `VisualizerStudioWorkspace.tsx` to encode genuine JPEG (`image/jpeg`, quality `0.92`) from `mainCanvasRef.current` instead of saving a PNG data URL with a `.jpg` extension.
- Verified in `download_verification.json`:
  - Lossless PNG: `pngMagicOk=true` (`89 50 4E 47`), `pngFormat="PNG"`, `pngDims=[1024, 683]`, **`pngMaxPixelDiffVsBackend=0`** (exact pixel parity with Python backend).
  - Standard JPEG: `jpgMagicOk=true` (`FF D8 FF`), `jpgFormat="JPEG"`, `jpgDims=[1024, 683]`.

## 4. Slow Material Rendering Root Cause (`light-grey-quartzite` & `white-crystal-quartz`)
- Profiled cold vs warm texture loading:
  - `light-grey-quartzite`: `coldPrepareMs = 39843.3 ms` (3.1 MB slab photo undergoing first-time Grounding DINO + SAM 2.1 slab detection & rectification), **`warmLoadMs = 35.64 ms`**.
  - `white-crystal-quartz`: `coldPrepareMs = 24890.07 ms`, **`warmLoadMs = 38.35 ms`**.
- **Conclusion**: Slow renders were caused by cold-start slab preparation on uncached catalog stones. Pre-warming all canonical catalog slabs into the GPU image / Supabase `visualizer-canonical-textures` bucket eliminates this overhead.

## 5. Model Parity & Commercial Licensing (`MODEL_MANIFEST.json`)
- Pinned exact local CPU checkpoints and immutable HuggingFace revisions (Apache-2.0):
  - `IDEA-Research/grounding-dino-tiny` (`a2bb814dd30d776dcf7e30523b00659f4f141c71`)
  - `facebook/sam2.1-hiera-tiny` (`de431c4043854a71d8101e17995dfe596bf101a5`)
  - `depth-anything/Depth-Anything-V2-Small-hf` (`5426e4f0f36572d16453bbda7a8389317b1bef99`)
