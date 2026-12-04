# Material Fidelity & Strict Material Lock Policy

## Strict Material Lock Rules

INTIOSS stone visualization requires that every rendered stone surface faithfully represents the real quarry slab sold by INTIOSS:

1. **Zero Color Manipulation**: No brightness/contrast stretching, no CLAHE, no white-balance shifts, no saturation boosts, and no color grading are applied to prepared textures.
2. **Zero Generative Modification**: No AI inpainting, outpainting, texture synthesis, or vein invention is permitted.
3. **No Upscaling Beyond Source Resolution**: `rectify_slab_perspective` caps the output long edge to `min(max_edge, max(apparent_w, apparent_h))`.
4. **Opaque RGB Guarantee**: Prepared textures are stored as opaque RGB (`alphaStatus = "opaque_rgb"`). Sources containing transparent holes flag `SOURCE_HAD_TRANSPARENCY_ALPHA` (`transparent_defects`).
5. **Quantitative Fidelity Checks (`compute_material_fidelity`)**:
   - `colorHistogramCorrelation`: Measured across RGB histograms between the clean interior source crop and the rectified slab texture. Across the 8-slab Phase 05 benchmark, correlations ranged from `0.9868` to `0.9991`.
   - `veinStructureSsim`: Structural similarity check between interior crop and rectified slab.
   - `backgroundLeakageRatio`: Overlap between final `slab_mask` and `stand_bg_mask` (`0.0` across all 8 benchmarked slabs).
6. **Honest Bookmatch Disclaimer**: Digital bookmatch previews (`two_slab`, `four_slab`, etc.) carry `isSimulatedDigitalBookmatch: true` and explicitly state that they are simulated from a single prepared slab texture and do not guarantee physical consecutive-slab inventory.
