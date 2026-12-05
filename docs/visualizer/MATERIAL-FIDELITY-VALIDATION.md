# Stone Material Fidelity & Lineage Validation

## Authoritative Catalog Texture Pipeline
- All customer renders use canonical prepared slab textures from `CANONICAL_CATALOG_SLABS` (`catalog_registry.py`) and `texture_preparation.py` — never invented or AI-hallucinated marble veins.
- Verified distinct SHA-256 source hashes for core catalog stones (`test_canonical_stone_ids_and_distinct_source_hashes`), including `thassos-white-marble`, `golden-statuario-marble`, `statuario-marble`, `panda-white`, and `montano-pulchiano-marble`.
- `StoneCatalogDrawer.tsx` ranks exact name/slug matches ahead of prefix and substring matches so searching `"Statuario Marble"` selects `Statuario Marble` rather than `Golden Statuario Marble`.

## Physical Scale Note
Canonical physical slab dimensions (`widthMm`, `heightMm`, `thicknessMm`) from `CANONICAL_CATALOG_SLABS` govern slab aspect ratios and texture tiling. Where real-world camera focal length or room metric scale is absent from a customer upload, depth-guided RANSAC plane homography estimates relative perspective scale rather than claiming exact metric ruler calibration.
