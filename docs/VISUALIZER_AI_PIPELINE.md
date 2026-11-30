# INTIOSS AI Visualizer Studio — Computer Vision & Rendering Pipeline

## 1. Material Fidelity Lock & Architectural Preservation Lock
- Every render uses the genuine high-resolution INTIOSS slab photography loaded directly from `/images/stones/...` (or verified customer-uploaded stone image flagged `isCustomerProvided`).
- No procedural texture generation alters natural veining patterns; lighting adaptation preserves room shadows and highlights without overwriting slab hue/vein structure.
- Non-selected room regions (furniture, fixtures, cabinetry, decor, windows, ceilings) remain untouched pixel-for-pixel from the user's or curated space's original photo.

## 2. Segmentation Tools (`lib/visualizer/cv/segmentation.ts`)
- **Predefined Curated Surfaces**: Normalized multi-point polygons and perspective quads matched to all 20 spaces in `data/visualizerSpaces.ts`.
- **Auto-Detect (`detectRoomSurfacePlanes`)**: Client-side luminance & Sobel gradient plane analysis identifying likely dominant floor and vertical wall regions when the user clicks Auto-Detect on uploaded photographs.
- **Smart Wand (`smartWandSegment`)**: Bounded radial BFS flood-fill constrained by RGB color-distance & local luminance tolerance (`tolerance = 32` default).
- **Manual Precision Tools**: Soft-radial Brush (`applyBrushToMask`), Eraser, custom Polygon vertex drawing (`rasterizePolygonMask`), Morphological Expand / Contract (`morphMask`), and interactive 4-corner Perspective Quad handles (`computeQuadFromMask`).

## 3. Projective Warping & Relighting (`lib/visualizer/cv/rendering.ts`)
- **Perspective Transform (`drawPerspectiveQuad`)**: 3×3 homography solver (`solveHomography8`) mapping rectangular tiled/bookmatched stone patterns onto arbitrary 4-corner architectural quadrilaterals with bilinear-like sampling.
- **YCbCr Relighting (`compositeSurfacePixels`)**: Transfers ambient room lighting and shadow variation onto the warped stone surface while keeping authentic INTIOSS slab chroma (`Cb`, `Cr`) and finish-specific specular highlights (`Polished`, `Honed`, `Leathered`, `Flamed`, `Matte`).

## 4. Provider Adapters (`lib/visualizer/providers/index.ts`)
Cleanly reports environment-configured cloud AI keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `SEGMENTATION_PROVIDER`, `DEPTH_PROVIDER`, `ASSISTANT_PROVIDER`) versus active deterministic local CV/RAG execution — never silently faking cloud inference.
