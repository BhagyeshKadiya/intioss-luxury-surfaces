# Customer Upload & Space Selection Flow

## Supported Inputs
1. **Curated Architectural Spaces**: Selected from `VISUALIZER_SPACES` (`data/visualizerSpaces.ts`), e.g. `space-salon-floor` (`Grand Salon & Double-Height Living Hall`).
2. **Customer Room Photographs**: Uploaded via `UploadSpaceModal` (file upload, camera capture, or mobile QR upload) and validated server-side in `app/api/visualizer/jobs/analyze-space/route.ts` for JPEG/PNG/WebP magic bytes and size <= 20 MB.

## Wizard Progression (`VisualizerStudioWorkspace.tsx`)
1. **Space**: Choose curated space or upload custom room photo.
2. **Use Case**: Select `Flooring` (or other architectural application).
3. **Surface**: Review or refine floor surface selection.
4. **Stone**: Browse `StoneCatalogDrawer` and click `APPLY STONE` (e.g., `Thassos White Marble`, `Golden Statuario Marble`).
5. **Result**: Click `Generate Image`. When `precisionFlooringEnabled && application === "Flooring"`, the client submits `/api/visualizer/jobs/analyze-space`, polls `/api/visualizer/jobs/[jobId]`, and renders via `/api/visualizer/renderings/trusted`.

## Error Handling
- If floor detection fails or confidence is insufficient, the UI displays `"We couldn't reliably identify a suitable floor in this photograph. Please try another image."` without exposing raw stack traces.
- If the CV backend is unreachable in staging mode (`stagingEnabled && !cvServiceReachable`), the UI displays `"Our visualization engine is temporarily unavailable. Please retry in a moment."`.
