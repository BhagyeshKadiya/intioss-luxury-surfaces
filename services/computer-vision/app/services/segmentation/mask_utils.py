"""
Mask postprocessing, distance-transform interior selection points, and private mask storage (§19, §20, §21).
"""

import base64
import io
import time
import uuid
import cv2
import numpy as np
from PIL import Image


def compute_interior_selection_point(binary_mask: np.ndarray) -> tuple[float, float]:
    """
    Uses Euclidean distance transform to locate the deepest interior point strictly inside
    the binary mask (never landing on a protected furniture hole or outside an irregular contour).
    Returns normalized (x, y) in [0.0, 1.0].
    """
    h, w = binary_mask.shape[:2]
    if h == 0 or w == 0:
        return (0.5, 0.5)

    mask_u8 = (binary_mask > 0).astype(np.uint8)
    if int(mask_u8.sum()) == 0:
        return (0.5, 0.5)

    # Pad 1px zero border so image edges are treated as boundaries (keeps point in open center)
    padded = np.pad(mask_u8, pad_width=1, mode="constant", constant_values=0)
    dist = cv2.distanceTransform(padded, cv2.DIST_L2, 5)[1:-1, 1:-1]
    _, max_val, _, max_loc = cv2.minMaxLoc(dist)
    if max_val <= 0:
        ys, xs = np.where(mask_u8 > 0)
        return (round(float(xs[0]) / w, 4), round(float(ys[0]) / h, 4))

    px, py = max_loc
    # Guarantee coordinate lies inside mask
    if mask_u8[py, px] == 0:
        ys, xs = np.where(mask_u8 > 0)
        px, py = int(xs[len(xs) // 2]), int(ys[len(ys) // 2])

    return (round(px / w, 4), round(py / h, 4))


def subtract_protected_masks(
    target_mask: np.ndarray,
    protected_mask: np.ndarray,
) -> np.ndarray:
    """Computes Target Surface Mask minus Protected Object Regions."""
    target_bool = target_mask > 0
    if protected_mask is None or protected_mask.shape != target_mask.shape:
        return (target_bool.astype(np.uint8) * 255)
    effective = np.logical_and(target_bool, protected_mask == 0)
    return effective.astype(np.uint8) * 255


def compute_mask_bbox(binary_mask: np.ndarray) -> tuple[int, int, int, int]:
    """Returns (x, y, width, height) in pixels."""
    ys, xs = np.where(binary_mask > 0)
    if len(xs) == 0 or len(ys) == 0:
        return (0, 0, 0, 0)
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    return (x0, y0, x1 - x0 + 1, y1 - y0 + 1)


def encode_mask_png_base64(binary_mask: np.ndarray) -> str:
    """Encodes binary mask (0/255 uint8) as lossless PNG base64 string."""
    img = Image.fromarray((binary_mask > 0).astype(np.uint8) * 255, mode="L")
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return base64.b64encode(buf.getvalue()).decode("ascii")


class PrivateMaskAssetStore:
    """In-memory project-scoped private mask store with TTL expiry (never publicly exposed)."""

    def __init__(self, ttl_seconds: int = 1800) -> None:
        self._ttl = ttl_seconds
        self._store: dict[str, tuple[str, bytes, float]] = {}

    def put(self, project_id: str, png_bytes: bytes) -> str:
        self._prune()
        asset_id = f"mask-{uuid.uuid4().hex[:12]}"
        self._store[asset_id] = (project_id, png_bytes, time.time() + self._ttl)
        return asset_id

    def get(self, asset_id: str, project_id: str) -> bytes | None:
        self._prune()
        entry = self._store.get(asset_id)
        if not entry:
            return None
        owner_proj, data, exp = entry
        if owner_proj != project_id or time.time() > exp:
            return None
        return data

    def _prune(self) -> None:
        now = time.time()
        expired = [k for k, (_, _, exp) in self._store.items() if exp < now]
        for k in expired:
            self._store.pop(k, None)
