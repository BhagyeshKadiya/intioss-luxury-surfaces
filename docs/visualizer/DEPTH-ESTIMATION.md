# INTIOSS Phase 04 Relative Depth Estimation Specification

- **Model**: `depth-anything/Depth-Anything-V2-Small-hf` (`DepthAnythingForDepthEstimation`, rev `5426e4f0f36572d16453bbda7a8389317b1bef99`, Apache-2.0, safetensors).
- **Verified Output Convention**: **Relative inverse depth (`disparity-like`)** where **higher numeric values represent nearer pixels** (empirically verified on `statuario-flooring.png`: upper room mean `0.825`, bottom floor mean `9.274`, min `-0.133`, max `11.051`).
- **Scale & Shift Ambiguity**: Raw predictions are not metric distances and are never converted to meters. Visualizations (`grayscalePngBase64`, `colorizedPngBase64` with `COLORMAP_TURBO` and Near/Far legend) are strictly for diagnostics; numerical geometry consumes the aligned `float32` array (`np.savez_compressed`).
- **Validation**: `validate_depth_output` rejects non-finite (`>50%` NaN/Inf) or degenerate constant (`std < 1e-4`) outputs.
