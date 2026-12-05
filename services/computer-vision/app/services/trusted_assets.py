"""
Phase 08 Trusted Server-Side Asset Registry & Private Storage Persistence.
Stores immutable customer originals, accepted floor masks, protected masks,
and full-precision float64 geometry records scoped strictly to projectId.
Survives worker restarts via disk persistence in .asset_registry/.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import threading
import uuid

import cv2
import numpy as np

SERVICE_ROOT = Path(__file__).resolve().parents[2]
ASSET_DIR = SERVICE_ROOT / ".asset_registry"


@dataclass
class TrustedSceneBundle:
    project_id: str
    original_image_id: str
    image_version: int
    original_hash: str
    original_rgb: np.ndarray
    surface_id: str
    surface_type: str
    mask_asset_id: str
    mask_provenance: str
    target_mask: np.ndarray
    protected_mask: np.ndarray | None
    geometry_id: str
    geometry_version: int
    geometry_provenance: str
    orientation_consistency_status: str
    H_p2i: np.ndarray
    H_i2p: np.ndarray


class TrustedAssetRegistry:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        ASSET_DIR.mkdir(parents=True, exist_ok=True)

    def _proj_dir(self, project_id: str) -> Path:
        safe = "".join(c for c in project_id if c.isalnum() or c in ("-", "_"))[:64] or "default"
        d = ASSET_DIR / safe
        d.mkdir(parents=True, exist_ok=True)
        return d

    def save_original_image(
        self, project_id: str, image_id: str, image_version: int, raw_bytes: bytes, rgb: np.ndarray
    ) -> dict:
        h, w = rgb.shape[:2]
        content_hash = hashlib.sha256(raw_bytes).hexdigest()
        pdir = self._proj_dir(project_id)
        img_path = pdir / f"orig_{image_id}_v{image_version}.png"
        meta_path = pdir / f"orig_{image_id}_v{image_version}.json"
        with self._lock:
            cv2.imwrite(str(img_path), cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR))
            meta = {
                "assetId": image_id,
                "ownerProjectId": project_id,
                "imageVersion": image_version,
                "contentHash": content_hash,
                "width": w,
                "height": h,
                "createdAt": datetime.now(timezone.utc).isoformat(),
            }
            meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")
        return meta

    def save_scene_analysis(
        self,
        project_id: str,
        image_id: str,
        image_version: int,
        surface_id: str,
        surface_type: str,
        mask_provenance: str,
        target_mask: np.ndarray,
        protected_mask: np.ndarray | None,
        geometry_id: str,
        geometry_version: int,
        geometry_provenance: str,
        orientation_consistency_status: str,
        H_p2i: np.ndarray,
        H_i2p: np.ndarray,
    ) -> dict:
        pdir = self._proj_dir(project_id)
        mask_asset_id = f"mask-{uuid.uuid4().hex[:12]}"
        t_path = pdir / f"tmask_{surface_id}_v{image_version}.png"
        p_path = pdir / f"pmask_{surface_id}_v{image_version}.png"
        g_path = pdir / f"geom_{geometry_id}_v{geometry_version}.json"

        with self._lock:
            cv2.imwrite(str(t_path), target_mask)
            if protected_mask is not None:
                cv2.imwrite(str(p_path), protected_mask)
            geom_meta = {
                "projectId": project_id,
                "originalImageId": image_id,
                "imageVersion": image_version,
                "surfaceId": surface_id,
                "surfaceType": surface_type,
                "maskAssetId": mask_asset_id,
                "maskProvenance": mask_provenance,
                "maskHash": hashlib.sha256(target_mask.tobytes()).hexdigest(),
                "geometryId": geometry_id,
                "geometryVersion": geometry_version,
                "geometryProvenance": geometry_provenance,
                "orientationConsistencyStatus": orientation_consistency_status,
                "H_p2i": H_p2i.tolist(),
                "H_i2p": H_i2p.tolist(),
                "createdAt": datetime.now(timezone.utc).isoformat(),
            }
            g_path.write_text(json.dumps(geom_meta, indent=2), encoding="utf-8")
        return geom_meta

    def resolve_bundle(
        self,
        project_id: str,
        original_image_id: str,
        image_version: int,
        surface_id: str,
        geometry_id: str,
        geometry_version: int,
    ) -> TrustedSceneBundle | None:
        pdir = self._proj_dir(project_id)
        img_path = pdir / f"orig_{original_image_id}_v{image_version}.png"
        meta_path = pdir / f"orig_{original_image_id}_v{image_version}.json"
        t_path = pdir / f"tmask_{surface_id}_v{image_version}.png"
        p_path = pdir / f"pmask_{surface_id}_v{image_version}.png"
        g_path = pdir / f"geom_{geometry_id}_v{geometry_version}.json"

        if not (img_path.exists() and meta_path.exists() and t_path.exists() and g_path.exists()):
            return None

        orig_meta = json.loads(meta_path.read_text(encoding="utf-8"))
        geom_meta = json.loads(g_path.read_text(encoding="utf-8"))
        if (
            orig_meta.get("ownerProjectId") != project_id
            or geom_meta.get("projectId") != project_id
            or geom_meta.get("originalImageId") != original_image_id
            or int(geom_meta.get("imageVersion", -1)) != image_version
            or geom_meta.get("surfaceId") != surface_id
        ):
            return None

        bgr = cv2.imread(str(img_path), cv2.IMREAD_COLOR)
        tmask = cv2.imread(str(t_path), cv2.IMREAD_GRAYSCALE)
        if bgr is None or tmask is None:
            return None
        orig_rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        pmask = cv2.imread(str(p_path), cv2.IMREAD_GRAYSCALE) if p_path.exists() else None

        return TrustedSceneBundle(
            project_id=project_id,
            original_image_id=original_image_id,
            image_version=image_version,
            original_hash=orig_meta["contentHash"],
            original_rgb=orig_rgb,
            surface_id=surface_id,
            surface_type=geom_meta["surfaceType"],
            mask_asset_id=geom_meta["maskAssetId"],
            mask_provenance=geom_meta["maskProvenance"],
            target_mask=(tmask > 127).astype(np.uint8) * 255,
            protected_mask=((pmask > 127).astype(np.uint8) * 255) if pmask is not None else None,
            geometry_id=geometry_id,
            geometry_version=geometry_version,
            geometry_provenance=geom_meta["geometryProvenance"],
            orientation_consistency_status=geom_meta["orientationConsistencyStatus"],
            H_p2i=np.array(geom_meta["H_p2i"], dtype=np.float64),
            H_i2p=np.array(geom_meta["H_i2p"], dtype=np.float64),
        )


trusted_assets = TrustedAssetRegistry()
