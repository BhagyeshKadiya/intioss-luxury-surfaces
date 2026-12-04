# INTIOSS AI Visualizer — Phase 02 Readiness

## 1. Phase 01 Completion Summary
- Python FastAPI service (`services/computer-vision/`) initialized with isolated `.venv`, pinned dependencies, Dockerfile, structured logging, security (`X-API-Key`), health/readiness/capabilities endpoints, and Module A image validation/preprocessing.
- Next.js server client (`lib/visualizer/cvServiceClient.ts`) and `GET /api/visualizer/engine-health` verified end-to-end against local FastAPI.
- Production visualizer remains safely on `VISUALIZER_ENGINE=legacy`.

## 2. Phase 02 Scope (Semantic Segmentation & Mask Refinement)
1. **License & Model Audit**: Evaluate commercially permissive pretrained semantic segmentation models (e.g., SegFormer / OneFormer / Mask2Former ADE20K checkpoints) + SAM 2 license for mask refinement.
2. **Implement `SemanticSegmentationProvider` & `MaskRefinementProvider`** inside `services/computer-vision/app/services/segmentation/` and `mask_refinement/`.
3. **Foreground Exclusion**: Explicitly separate `floor`, `wall`, `countertop` from `sofa`, `chair`, `table`, `rug`, `plant`, `sky`, `window`, `railing`.
4. **Benchmarking**: Validate against curated library space masks (`data/visualizerSpaces.ts`) and previously failing terrace/restaurant/living-room fixtures before enabling `VISUALIZER_ENGINE=python-cv`.

## 3. Infrastructure & Blockers
- Local dev machine is CPU-only (`Intel Core i7-1185G7`, no CUDA GPU) and does not have Docker installed locally.
- Phase 02+ GPU model inference will require either CPU ONNX Runtime testing locally or provisioned GPU hosting (to be authorized in Phase 02+).
