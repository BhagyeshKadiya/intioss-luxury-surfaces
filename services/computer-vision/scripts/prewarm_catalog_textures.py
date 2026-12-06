"""
Precomputes and validates all canonical INTIOSS catalog stone textures into the local
`.texture_registry/` cache so visualization requests avoid cold texture preparation latency.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys
import time

SERVICE_ROOT = Path(__file__).resolve().parents[1]
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))

from app.core.config import get_settings
from app.services.texture.catalog_registry import (
    CANONICAL_CATALOG_SLABS,
    REGISTRY_DIR,
    get_canonical_slab_path,
    load_persisted_catalog_texture,
    persist_catalog_texture,
)
from app.services.texture.texture_preparation import texture_service


def prewarm_all(force: bool = False) -> dict:
    settings = get_settings()
    t_total_start = time.perf_counter()
    results: list[dict] = []
    passed = 0
    failed = 0

    for stone_id, meta in CANONICAL_CATALOG_SLABS.items():
        t0 = time.perf_counter()
        slab_path = get_canonical_slab_path(stone_id)
        if slab_path is None or not slab_path.exists():
            failed += 1
            results.append(
                {
                    "stoneId": stone_id,
                    "status": "missing_source_file",
                    "sourceFile": meta.get("fileName"),
                    "durationMs": int((time.perf_counter() - t0) * 1000),
                }
            )
            continue

        cached_before = False if force else (load_persisted_catalog_texture(stone_id) is not None)
        if force or not cached_before:
            contract = texture_service.prepare_texture(
                raw_bytes=slab_path.read_bytes(),
                settings=settings,
                project_id="public-catalog",
                stone_id=stone_id,
                source_asset_id=f"catalog-{stone_id}",
                is_public_catalog=True,
                slab_width_mm=meta["widthMm"],
                slab_height_mm=meta["heightMm"],
                slab_thickness_mm=meta["thicknessMm"],
                max_edge=1024,
                include_diagnostics=False,
            )
            loaded = texture_service.get_texture_with_rgb(
                contract.textureId, "public-catalog", stone_id=stone_id
            )
            if loaded is not None:
                c_obj, rgb = loaded
                persist_catalog_texture(c_obj, rgb)
        else:
            loaded = load_persisted_catalog_texture(stone_id)

        verified = load_persisted_catalog_texture(stone_id)
        if verified is None:
            failed += 1
            results.append(
                {
                    "stoneId": stone_id,
                    "status": "failed_persistence",
                    "sourceFile": str(slab_path),
                    "durationMs": int((time.perf_counter() - t0) * 1000),
                }
            )
            continue

        c_ver, rgb_ver = verified
        passed += 1
        results.append(
            {
                "stoneId": stone_id,
                "name": meta.get("name"),
                "status": "ready",
                "validationStatus": c_ver.validationReport.materialValidationStatus,
                "wasAlreadyCached": cached_before,
                "preparedShape": list(rgb_ver.shape),
                "slabDimensionsMm": {
                    "width": meta["widthMm"],
                    "height": meta["heightMm"],
                    "thickness": meta["thicknessMm"],
                },
                "durationMs": int((time.perf_counter() - t0) * 1000),
            }
        )

    return {
        "registryDir": str(REGISTRY_DIR),
        "totalCatalogSlabs": len(CANONICAL_CATALOG_SLABS),
        "readyCount": passed,
        "failedCount": failed,
        "totalDurationMs": int((time.perf_counter() - t_total_start) * 1000),
        "slabs": results,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Prewarm INTIOSS catalog stone textures.")
    parser.add_argument("--force", action="store_true", help="Force recomputation of all textures.")
    parser.add_argument("--out-manifest", type=str, default="", help="Optional JSON manifest output path.")
    args = parser.parse_args()

    summary = prewarm_all(force=args.force)
    if args.out_manifest:
        out_p = Path(args.out_manifest)
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    print(json.dumps({"totalCatalogSlabs": summary["totalCatalogSlabs"], "readyCount": summary["readyCount"], "failedCount": summary["failedCount"], "totalDurationMs": summary["totalDurationMs"]}, indent=2))
    return 0 if summary["failedCount"] == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
