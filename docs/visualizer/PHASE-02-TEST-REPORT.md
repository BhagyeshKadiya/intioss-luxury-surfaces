# INTIOSS Phase 02 Test Report

- **Python `pytest` (`services/computer-vision/tests`)**: **16 / 16 PASSED** (`9.84s`):
  - `test_health.py` (3/3), `test_images.py` (6/6), `test_security.py` (2/2), `test_segmentation.py` (5/5).
- **Real Model Integration Benchmark (`scripts/run_benchmark.py`)**: **3 / 3 executed** on `IDEA-Research/grounding-dino-tiny` + `facebook/sam2.1-hiera-tiny` (CPU), exporting diagnostic PNGs (`01`..`11`) to private artifact storage.
- **Next.js Checks**: `tsc --noEmit`, `tests/visualizer.test.js` (`14/14`), `next lint`, and `next build` (`57/57` routes).
