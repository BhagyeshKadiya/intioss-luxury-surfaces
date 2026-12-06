# WebGL Interactive Preview Integration (`lib/visualizer/webglFloorPreview.ts`)

## Design Role
The Python Trusted Precision Rendering Engine (`POST /v1/renderings/trusted-generate`) remains the authoritative renderer for final high-resolution output, lighting, contact shadows, specular reflections, and PNG downloads. `webglFloorPreview.ts` provides an optional client-side interactive preview layer for rapid UV scale/rotation/sheen adjustments.

## Capabilities & Safety
- `isWebGLPreviewSupported()`: Probes `webgl2` / `webgl` with `failIfMajorPerformanceCaveat: true`.
- `computePreviewUvMatrix(scale, rotationDeg)`: Computes the 2x2 column-major UV transform matrix (`cos/scale`, `sin/scale`), verified in `tests/test_phase08_trusted_cloud.py::test_webgl_uv_matrix_math_parity` (`det == 1 / scale^2`).
- `renderWebGLFloorPreviewToDataUrl(params)`: Listens for `webglcontextlost` and returns `null` cleanly if WebGL is unsupported, context is lost, or shader compilation fails, allowing seamless fallback to the Python reference renderer or Canvas 2D.
