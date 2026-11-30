# INTIOSS AI Visualizer Studio — Architecture Overview

## 1. Design Philosophy
INTIOSS AI Visualizer Studio is integrated directly inside the existing Next.js 14 App Router codebase (`intioss_final_web_App`) to ensure:
- Single catalog source of truth (`data/products.ts`, 21+ natural stones with real dimensions, finishes, thicknesses, and applications).
- Zero duplicated product registries or fabricated pricing/stock claims.
- Original INTIOSS brand identity (`#541B2A` Maroon, `#300C16` Deep Maroon, `#DDB62B` Imperial Gold, `#FAF7F2` Ivory, `Marcellus` + `Montserrat` + `Poppins` typography).

## 2. Route Map
| Route | Indexing | Role |
|---|---|---|
| `/ai-visualizer` | Public SSR (`index, follow`) | Showcase landing page, SEO/AEO/GEO content, interactive before/after preview, JSON-LD |
| `/ai-visualizer/spaces` | Public SSR (`index, follow`) | Curated Space Library across 24 architectural categories + All Spaces |
| `/ai-visualizer/studio/[projectId]` | `noindex` | Main Full-Screen Interactive Stone Visualizer Workspace |
| `/ai-visualizer/upload/mobile/[token]` | `noindex` | QR Mobile Camera & Upload Handoff endpoint |
| `/ai-visualizer/projects` | `noindex` | My Saved Uploads & Studio Projects with rename/duplicate/filter |
| `/ai-visualizer/favorites` | `noindex` | Shortlisted stones, spaces & favorite studio projects |
| `/ai-visualizer/compare` | `noindex` | Side-by-side 2-up to 4-up stone and render comparison |
| `/ai-visualizer/shared/[token]` | `noindex` | Read-only shared client concept with Before/After slider & enquiry CTA |
| `/admin/visualizer` | `noindex` | Protected Operations Console (`VISUALIZER_ADMIN_KEY`) |

## 3. Core Subsystems
- **Client Rendering & Computer Vision (`lib/visualizer/cv/`)**:
  - `segmentation.ts`: Polygon rasterization, radial brightness/chroma Smart Wand flood-fill, soft-edge Brush/Eraser compositing, morphological expand/contract (`morphMask`), and gradient-guided floor/wall plane detection (`detectRoomSurfacePlanes`).
  - `bookmatch.ts`: 16 geometrically distinct 2-slab bookmatch configurations + 4-slab open/cross/diamond compositions built strictly from real INTIOSS stone pixels.
  - `rendering.ts`: Projective 2D perspective homography warping (`drawPerspectiveQuad`), tile/grid/herringbone/linear-vein layout patterns, physical finish optics, and **YCbCr luminance-preserving lighting compositing** (`compositeSurfacePixels`) so room shadows, reflections, furniture, and perspective geometry stay intact.
  - `visualSearch.ts`: Client-side 6-bin RGB histograms + spatial Sobel edge density descriptor for *Find Similar Stone*.
- **State, Persistence & Security (`lib/visualizer/`)**:
  - `clientStorage.ts`: Guest project ownership tokens, `localStorage` project persistence (up to 20 projects, binary pixel masks kept outside JSON state), favorite stones/spaces, recent stones, and customer-provided custom stone uploads.
  - `serverStore.ts`: In-memory + `/tmp/intioss-visualizer-store.json` runtime store for QR upload sessions, share tokens, enquiries, and analytics.
  - `pdfExport.ts`: Client-side jsPDF generator producing INTIOSS branded architectural specifications with geometric INTIOSS security watermarks, project disclaimer, and applied surface schedule.
