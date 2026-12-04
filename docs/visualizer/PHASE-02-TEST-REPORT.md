# INTIOSS Phase 02 Test Report

- **Python `pytest` (`services/computer-vision/tests`)**: **16 / 16 PASSED** (`26.10s`):
  - `test_health.py` (3/3), `test_images.py` (6/6), `test_security.py` (2/2), `test_segmentation.py` (5/5).
- **Real Model Integration Benchmark (`scripts/generate_evidence_package.py`)**: **12 / 12 executed** on `IDEA-Research/grounding-dino-tiny` + `facebook/sam2.1-hiera-tiny` (`Apache-2.0`, CPU-only), exporting original, semantic map, floor/wall/target/protected masks, overlay, selection point, and ground-truth/FP-FN diagnostics (`Mean Floor IoU=0.6631`, `Mean Floor Recall=0.7747`, `Mean Wall IoU=0.6254`, `Mean Wall Recall=0.6978`, `Protected Leakage=0.0`).
- **Next.js Visualizer Unit Tests (`tests/visualizer.test.js`)**: **14 / 14 PASSED** (`306.4ms`).
- **Browser Verification (`/ai-visualizer/dev/surface-detection`)**: Verified live end-to-end Next.js -> FastAPI `POST /v1/surfaces/detect` (`200 OK`) across interior flooring (`87,944ms` including cold model load), exterior flooring (`39,654ms`), and interior wall cladding (`37,908ms`), with sequential screenshots and `.webm` demo recording captured.
