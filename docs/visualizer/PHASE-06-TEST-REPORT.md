# INTIOSS AI Visualizer — Phase 06 Test Report

## 1. Python Computer Vision & Precision Rendering Suite (`pytest`)
- **Command:** `python -m pytest tests -v` (in `services/computer-vision`, offline HF cache)
- **Result:** **51 passed, 0 failed** (`pytest_output.txt`)
- **Phase 06 Coverage (`tests/test_phase06_precision_rendering.py`, 8 new tests):**
  - Distinct canonical catalog mapping & SHA-256 verification for `golden-statuario-marble` vs `statuario-marble`.
  - 100%-valid `extract_clean_interior_crop` & `<64×64` rejection.
  - Warped source-validity mask + local 11×11 Gaussian SSIM fidelity check.
  - Server-side `is_authorized_catalog_stone` enforcement (ignoring untrusted client `isPublicCatalog` flag).
  - Uniform solid-color replacement test (`0` old-vein/luminance leakage, byte-for-byte identical unselected pixels).
  - Direct vs sequential material switching (`B == C`, `A == D`) & 10× repeat determinism.
  - Rotation (`90°`), bookmatch reset (`off -> two_slab -> off`), unsupported surface (`wall`), and invalid homography rejection.
  - Authenticated `/v1/renderings/generate`, `/v1/renderings/{id}`, `/validation`, `/image`, cross-project 404 isolation, and `/v1/capabilities` (`materialRendering=True`, `aiImageEditing=False`).

## 2. Live Playwright Browser Verification (`Tests A–L` on `/ai-visualizer/dev/precision-rendering`)
- **Tests A–D (Statuario Living switching):** `Thassos White` -> `Golden Statuario` -> `Thassos White` (`10 ms · CACHE HIT`) -> `Golden Statuario` (`16 ms · CACHE HIT`) — all `100.00%` coverage, `0 px / 0 px` leakage.
- **Test E (Grand Salon):** `montano-pulchiano-marble` (`completed`, `100.00%`, `0 px / 0 px` leakage).
- **Tests F–H (Hotel Lobby rug/furniture protection, 90° rotation, 2-slab bookmatch & reset):** `100.00%` coverage, `0 px / 0 px` leakage (`needs_review` due to `panda-white` edge sample warning).
- **Test I (AbortController):** Switching `vatican-grey` -> `patagonia` mid-request aborted stale request (`Aborted Stale Requests: 1`) and settled on `patagonia` (`completed`).
- **Test J (Cache Hit):** Repeated render returned in `15 ms · CACHE HIT`.
- **Test K (Rejected Surface):** Attempting render on `wall` returned `rejected` (`UNSUPPORTED_SURFACE_FOR_PHASE06_RENDER`).
- **Test L (Lossless PNG Download):** Downloaded `intioss-space-hotel-reception-lobby-patagonia-p06.png` (`1,122,958` bytes).
- **Browser Console Errors:** `0`.
