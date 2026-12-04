"""
Canonical INTIOSS Catalog Stone Registry & Persistent Texture Store.
Replaces substring asset discovery with explicit product-to-asset mappings
and persists approved catalog prepared textures across service restarts.
"""

from __future__ import annotations

import json
from pathlib import Path
import cv2
import numpy as np

from app.schemas.texture import PreparedTextureContract

SERVICE_ROOT = Path(__file__).resolve().parents[3]
REPO_ROOT = SERVICE_ROOT.parents[1]
REGISTRY_DIR = SERVICE_ROOT / ".texture_registry"

# Explicit canonical mapping matching data/products.ts
CANONICAL_CATALOG_SLABS: dict[str, dict] = {
    "paunazo-quartzite": {
        "image": "public/images/stones/paunazo/paunazo-slab.png",
        "widthMm": 3020.0,
        "heightMm": 1950.0,
        "thicknessMm": 20.0,
    },
    "thassos-white-marble": {
        "image": "public/images/stones/thassos/thassos-slab.png",
        "widthMm": 2900.0,
        "heightMm": 1730.0,
        "thicknessMm": 20.0,
    },
    "golden-statuario-marble": {
        "image": "public/images/stones/golden-statuario/golden-statuario-slab.png",
        "widthMm": 2840.0,
        "heightMm": 1780.0,
        "thicknessMm": 20.0,
    },
    "statuario-marble": {
        "image": "public/images/stones/statuario/statuario-slab.png",
        "widthMm": 2920.0,
        "heightMm": 1910.0,
        "thicknessMm": 20.0,
    },
    "statuario-rb4384-marble": {
        "image": "public/images/stones/statuario-rb4384/statuario-rb4384-slab.png",
        "widthMm": 2540.0,
        "heightMm": 1800.0,
        "thicknessMm": 20.0,
    },
    "statuario-rb599a-marble": {
        "image": "public/images/stones/statuario-rb599a/statuario-rb599a-slab.png",
        "widthMm": 3180.0,
        "heightMm": 1960.0,
        "thicknessMm": 20.0,
    },
    "super-spider-marble": {
        "image": "public/images/stones/super-spider/super-spider-slab.png",
        "widthMm": 1960.0,
        "heightMm": 1220.0,
        "thicknessMm": 20.0,
    },
    "montano-pulchiano-marble": {
        "image": "public/images/stones/montano-pulchiano/montano-pulchiano-slab.png",
        "widthMm": 2360.0,
        "heightMm": 1470.0,
        "thicknessMm": 20.0,
    },
    "montano-pulchiano-86978-marble": {
        "image": "public/images/stones/montano-pulchiano-86978/montano-pulchiano-86978-slab.png",
        "widthMm": 2440.0,
        "heightMm": 1420.0,
        "thicknessMm": 20.0,
    },
    "michael-angelo-marble": {
        "image": "public/images/stones/michael-angelo/michael-angelo-slab.png",
        "widthMm": 3430.0,
        "heightMm": 1800.0,
        "thicknessMm": 20.0,
    },
    "white-crystal-quartz": {
        "image": "public/images/stones/white-crystal-quartz/white-crystal-quartz-slab.png",
        "widthMm": 2310.0,
        "heightMm": 1450.0,
        "thicknessMm": 20.0,
    },
    "light-grey-quartzite": {
        "image": "public/images/stones/light-grey-quartzite/light-grey-quartzite-slab.png",
        "widthMm": 3300.0,
        "heightMm": 2010.0,
        "thicknessMm": 20.0,
    },
    "patagonia": {
        "image": "public/images/stones/patagonia/patagonia-slab.png",
        "widthMm": 3450.0,
        "heightMm": 1600.0,
        "thicknessMm": 20.0,
    },
    "tiffany-green": {
        "image": "public/images/stones/tiffany-green/tiffany-green-slab.png",
        "widthMm": 2900.0,
        "heightMm": 2030.0,
        "thicknessMm": 20.0,
    },
    "panda-white": {
        "image": "public/images/stones/panda-white/panda-white-slab.png",
        "widthMm": 2920.0,
        "heightMm": 1850.0,
        "thicknessMm": 20.0,
    },
    "golden-sky": {
        "image": "public/images/stones/golden-sky/golden-sky-slab.png",
        "widthMm": 3230.0,
        "heightMm": 2010.0,
        "thicknessMm": 20.0,
    },
    "vatican-grey": {
        "image": "public/images/stones/vatican-grey/vatican-grey-slab.png",
        "widthMm": 3230.0,
        "heightMm": 2060.0,
        "thicknessMm": 20.0,
    },
    "sky-mirror": {
        "image": "public/images/stones/sky-mirror/sky-mirror-slab.png",
        "widthMm": 3120.0,
        "heightMm": 2010.0,
        "thicknessMm": 20.0,
    },
    "rhine-green": {
        "image": "public/images/stones/rhine-green/rhine-green-slab.png",
        "widthMm": 3480.0,
        "heightMm": 1980.0,
        "thicknessMm": 20.0,
    },
    "ocean-waves": {
        "image": "public/images/stones/ocean-waves/ocean-waves-slab.png",
        "widthMm": 3480.0,
        "heightMm": 2110.0,
        "thicknessMm": 20.0,
    },
    "amazon-green": {
        "image": "public/images/stones/amazon-green/amazon-green-slab.png",
        "widthMm": 2970.0,
        "heightMm": 1910.0,
        "thicknessMm": 20.0,
    },
}


def is_authorized_catalog_stone(stone_id: str, source_asset_id: str | None = None) -> bool:
    if stone_id not in CANONICAL_CATALOG_SLABS:
        return False
    if source_asset_id and source_asset_id.startswith("negative-"):
        return False
    return True


def get_canonical_slab_path(stone_id: str) -> Path | None:
    entry = CANONICAL_CATALOG_SLABS.get(stone_id)
    if not entry:
        return None
    p = REPO_ROOT / entry["image"]
    return p if p.exists() else None


def persist_catalog_texture(contract: PreparedTextureContract, prepared_rgb: np.ndarray) -> None:
    """Persists approved public catalog textures to disk for restart durability."""
    REGISTRY_DIR.mkdir(parents=True, exist_ok=True)
    meta_path = REGISTRY_DIR / f"{contract.stoneId}.json"
    png_path = REGISTRY_DIR / f"{contract.stoneId}.png"
    cv2.imwrite(str(png_path), cv2.cvtColor(prepared_rgb, cv2.COLOR_RGB2BGR))
    # Persist metadata without large base64 payloads
    slim = contract.model_copy(
        update={
            "preparedTexturePngBase64": None,
            "interiorTexturePngBase64": None,
            "diagnostics": None,
        }
    )
    meta_path.write_text(slim.model_dump_json(indent=2), encoding="utf-8")


def load_persisted_catalog_texture(stone_id: str) -> tuple[PreparedTextureContract, np.ndarray] | None:
    meta_path = REGISTRY_DIR / f"{stone_id}.json"
    png_path = REGISTRY_DIR / f"{stone_id}.png"
    if not meta_path.exists() or not png_path.exists():
        return None
    bgr = cv2.imread(str(png_path), cv2.IMREAD_COLOR)
    if bgr is None:
        return None
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    contract = PreparedTextureContract.model_validate_json(meta_path.read_text(encoding="utf-8"))
    return (contract, rgb)
