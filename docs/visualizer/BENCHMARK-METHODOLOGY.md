# INTIOSS Phase 03 Benchmark Methodology & Annotation Provenance

## 1. Corrections to Phase 02 Methodology
1. **Corrected Mislabeled Scene**: `public/images/stones/thassos/thassos-flooring.png` was corrected from `exterior-flooring` to `flooring` (it is an interior living-room lounge, not an open-air terrace).
2. **Unavailable Exterior Flooring Categories**: Genuine open-air terrace and outdoor restaurant flooring photographs do not exist in `public/` and are explicitly logged as `BLOCKED` in `dataset_manifest.json` rather than substituting interior scenes.
3. **24-Image Split (`12` Dev + `12` Held-Out Validation)**: Distinct rooms/stones with zero near-duplicate interiors across splits, plus a negative rejection scene (`val_12_no_valid_surface_table`).
4. **Provisional Reference Provenance (`PROVISIONAL`)**: Because independently verified human pixel-level masks were not available, all reference polygons + foreground cutouts are explicitly tagged `annotationStatus: "PROVISIONAL"` and `reviewerStatus: "unverified_provisional_polygon"`. Metrics must **not** be represented as certified pixel-level ground-truth accuracy.
5. **Non-Circular Protected-Object Leakage**:
   - Retains `internalCompositingOverlapPx` (`|P ∩ M_prot_pred| = 0`) strictly as an internal compositing invariant.
   - Measures external provisional leakage (`|P ∩ O_prov| / |O_prov|` and `|P ∩ O_prov| / |P|`) against provisional foreground cutout polygons `O_prov`.
6. **True Periodic Peak RAM & Stage Timings**: Polls `psutil.Process().memory_info().rss` every `50 ms` on a background thread (`peakRamMb = 2,731.4 MB`) and logs `groundingDinoMs`, `samEncodeMs`, `samDecodeMs`, `refinementMs`, and `postprocessMs`, plus `medianUncachedMs` (`19,120 ms`) and `p95UncachedMs` (`21,391 ms`).
