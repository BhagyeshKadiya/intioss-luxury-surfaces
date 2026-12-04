# INTIOSS AI Visualizer — Phase 01 Existing Code Audit

**Branch**: `feature/intioss-computer-vision-foundation` (branched from `draft-4` at `5a986cd`)  
**Audit Date**: 2026-12-04  
**Scope**: Existing Next.js visualizer audit, detection/rendering technology inventory, and root-cause separation.

---

## 1. Existing Implementation Inventory (Actual Files & Functions)

### Frontend
- **Entry & Studio Routes**:
  - `app/ai-visualizer/page.tsx` — Visualizer landing page.
  - `app/ai-visualizer/studio/[projectId]/page.tsx` — Renders `VisualizerStudioWorkspace`.
  - `app/ai-visualizer/spaces/page.tsx` — Curated space library browser.
  - `app/ai-visualizer/compare/page.tsx` — Multi-stone comparison page.
  - `app/ai-visualizer/favorites/page.tsx`, `projects/page.tsx`, `shared/[token]/page.tsx`, `upload/mobile/[token]/page.tsx`.
- **UI & Canvas Components**:
  - `components/visualizer/VisualizerStudioWorkspace.tsx` — 5-step guided wizard (`space` → `application` → `surface` → `stone` → `result`), `<canvas ref={mainCanvasRef}>`, `executeRenderPipeline`, `handleGenerateImage`, `handleCanvasClick`.
  - `components/visualizer/UploadSpaceModal.tsx`, `StoneCatalogDrawer.tsx`, `BookmatchModal.tsx`, `LayoutFinishModals.tsx`, `BeforeAfterSlider.tsx`, `EstimateModal.tsx`, `EnquiryModal.tsx`, `CompareShareModals.tsx`, `AssistantToolsDrawer.tsx`.

### Surface Detection (`lib/visualizer/cv/segmentation.ts`)
- **Curated Library Spaces**: `data/visualizerSpaces.ts` (`VISUALIZER_SPACES`, 20+ spaces) stores normalized `[0..1]` `polygon`, `excludePolygons` (furniture/mirror/sink cutouts via `boxHole` / ellipse helpers), and 4-point `quad`. Consumed by `rasterizePolygonMask`.
- **Customer Uploads**: `detectRoomSurfacePlanes(imageData, targetApplication)` and `smartWandSegment(imageData, normX, normY, colorTolerance, edgeBarrier)`:
  - **Technology**: Conventional client-side CV — `downsampleImageData` (320px), `boxBlurRGBA`, `computeSobelMagnitude`, 4-connected BFS flood fill, `morphCloseMask`, `fillEnclosedHoles`, `isSkyLikeRegion`, `upsampleMask`, `computeQuadFromMask`.
  - **Not ML**: No semantic segmentation, instance segmentation, ONNX Runtime, TensorFlow.js, or external AI model is executed.

### Rendering (`lib/visualizer/cv/rendering.ts` & `bookmatch.ts`)
- `extractPureSlabCanvas(img)` (`lib/visualizer/cv/bookmatch.ts`) — Crops warehouse rafters, lights, concrete floor, and wooden A-frame blocks from stockyard slab photos.
- `createBookmatchTileCanvas(img, bookmatch, tileSize)` — Builds 16 bookmatch variants.
- `createPatternCanvas(stoneImg, surface, canvasSize)` — Applies layout patterns (`full-slab`, `large-format`, `brick`, `herringbone`, etc.), grout joints, rotation, scale, offset.
- `computeInverseHomography(quad)` & `warpPerspectivePixels(srcCanvas, quad, dstW, dstH, mask)` — Inverse projective homography with bilinear sampling.
- `compositeSurfacePixels(origData, warpedStoneData, mask, w, h, finish, outputData)` — Computes separable 2D box-blurred luminance map (`BLUR_RADIUS = ~4%` min dim) for broad lighting/shadow transfer and alpha-blends inside `mask`.

### State Management & Backend
- `lib/visualizer/store.ts` (`useVisualizerStore`, Zustand) — Holds `project`, `activeSurfaceId`, `undoStack`, `redoStack`, `wizardStep`, `hasGenerated`, modals. Pixel buffers stay in React refs (`masksRef`, `origImageDataRef`, `stoneImgCacheRef`).
- Next.js API routes (`app/api/visualizer/*`): `surfaces/detect`, `uploads/validate`, `projects`, `share`, `estimate`, `enquiry`, `assistant`, `analytics`, `qr/session`, `spaces`, `stones`, `admin/overview`, and new Phase 01 `engine-health`.

---

## 2. Root-Cause Findings (Confirmed vs. Hypotheses)

### Defect 1: Fragmented Patches / Unmasked Veins on Veined Uploaded Floors
- **Issue**: Uploaded veined marble floors showed fragmented stone patches with original grey veins remaining.
- **Observed Behavior**: `Detected Floor Plane` on veined uploads stopped at internal vein edges when unsmoothed Sobel + narrow color flood-fill was used.
- **Expected Behavior**: Continuous floor segmentation across veins/grout while excluding furniture, railings, and sky.
- **Actual File / Function**: `lib/visualizer/cv/segmentation.ts` → `smartWandSegment`, `detectRoomSurfacePlanes`.
- **Confirmed Root Cause**: Heuristic RGB flood fill + Sobel edges have no semantic understanding of "floor" vs "vein" vs "furniture" vs "wall" vs "sky". Even with 320px box-blur smoothing and horizon guards (`y >= 0.46`), color-similar furniture legs, rugs, or adjacent walls can still be misclassified without semantic/depth cues.
- **Proposed Correction**: Replace heuristic flood-fill for uploaded images with a dedicated semantic segmentation + depth + mask refinement pipeline in Python FastAPI.
- **Target Phase**: Phase 02 (Semantic Segmentation) & Phase 03 (Depth & Perspective).
- **Current Status**: Legacy heuristic mitigated in-place; genuine semantic segmentation `NOT IMPLEMENTED` (scheduled Phase 02).

### Defect 2: Lack of Independent Foreground Occlusion Mask & Depth Plane Separation
- **Issue**: Uploaded images lack an independent foreground object mask (tables, chairs, sofas, planters) and 3D depth plane.
- **Confirmed Root Cause**: `detectRoomSurfacePlanes` produces a single binary mask per candidate and an approximate 4-point bounding quad rather than true semantic instance masks + depth-derived plane normals.
- **Target Phase**: Phase 02 & Phase 03.
- **Current Status**: `NOT IMPLEMENTED` for arbitrary customer uploads (curated library spaces use pre-authored `excludePolygons`).
