"""
Mask postprocessing, multi-point sampling, candidate ranking, duplicate resolution,
distance-transform interior selection points, and bounded project-isolated cache.
"""

from __future__ import annotations

import base64
from collections import OrderedDict
from dataclasses import dataclass, field
import io
import threading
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
        return (round((float(xs[0]) + 0.5) / w, 4), round((float(ys[0]) + 0.5) / h, 4))

    px, py = max_loc
    if mask_u8[py, px] == 0:
        ys, xs = np.where(mask_u8 > 0)
        px, py = int(xs[len(xs) // 2]), int(ys[len(ys) // 2])

    return (round((px + 0.5) / w, 4), round((py + 0.5) / h, 4))


def subtract_protected_masks(
    target_mask: np.ndarray,
    protected_mask: np.ndarray | None,
) -> np.ndarray:
    """Computes Target Surface Mask minus Protected Object Regions."""
    target_bool = target_mask > 0
    if protected_mask is None or protected_mask.shape != target_mask.shape:
        return target_bool.astype(np.uint8) * 255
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


def decode_mask_png_bytes(png_bytes: bytes) -> np.ndarray:
    """Decodes lossless PNG bytes into binary 0/255 uint8 numpy array."""
    with Image.open(io.BytesIO(png_bytes)) as img:
        return (np.array(img.convert("L")) > 0).astype(np.uint8) * 255


def sample_positive_points(
    candidate_mask: np.ndarray,
    target_box: tuple[float, float, float, float],
    protected_mask: np.ndarray | None = None,
    image_gray: np.ndarray | None = None,
    complementary_masks: list[np.ndarray] | None = None,
    max_points: int = 6,
    min_dist: float = 28.0,
) -> list[tuple[int, int]]:
    """
    Generates spatially and tonally diverse positive prompt points strictly inside
    confident, non-protected regions of the candidate surface (and optional complementary
    SAM candidate regions). Never places points on protected objects or image borders.
    """
    h, w = candidate_mask.shape[:2]
    safe = (candidate_mask > 0).astype(np.uint8)
    if complementary_masks:
        for cm in complementary_masks:
            if cm is not None and cm.shape == safe.shape:
                safe = np.logical_or(safe > 0, cm > 0).astype(np.uint8)
    if protected_mask is not None and protected_mask.shape == safe.shape:
        safe = np.logical_and(safe > 0, protected_mask == 0).astype(np.uint8)

    # Stay slightly away from image border
    margin = max(4, min(12, min(h, w) // 20))
    safe[:margin, :] = 0
    safe[-margin:, :] = 0
    safe[:, :margin] = 0
    safe[:, -margin:] = 0

    if int(safe.sum()) == 0:
        return []

    padded = np.pad(safe, pad_width=1, mode="constant", constant_values=0)
    dist = cv2.distanceTransform(padded, cv2.DIST_L2, 5)[1:-1, 1:-1]

    points: list[tuple[int, int]] = []

    def _far_enough(px: int, py: int) -> bool:
        return all((px - qx) ** 2 + (py - qy) ** 2 >= min_dist**2 for qx, qy in points)

    # 1. Global deepest interior point
    _, max_val, _, max_loc = cv2.minMaxLoc(dist)
    if max_val > 0 and safe[max_loc[1], max_loc[0]] > 0:
        points.append((int(max_loc[0]), int(max_loc[1])))

    # 2. Tonal diversity (helps high-contrast veined marble walls like Panda White)
    if image_gray is not None and image_gray.shape == safe.shape and len(points) < max_points:
        valid_vals = image_gray[safe > 0]
        if valid_vals.size > 100:
            q25 = float(np.percentile(valid_vals, 25))
            q75 = float(np.percentile(valid_vals, 75))
            for tone_mask in (
                np.logical_and(safe > 0, image_gray <= q25),
                np.logical_and(safe > 0, image_gray >= q75),
            ):
                if len(points) >= max_points:
                    break
                if int(tone_mask.sum()) > 25:
                    masked_dist = np.where(tone_mask, dist, 0.0)
                    py, px = np.unravel_index(int(np.argmax(masked_dist)), masked_dist.shape)
                    if masked_dist[py, px] > 1.0 and _far_enough(int(px), int(py)):
                        points.append((int(px), int(py)))

    # 3. Spatial grid stratification inside target box
    x0, y0, x1, y1 = [int(round(v)) for v in target_box]
    x0 = max(margin, min(w - margin - 1, x0))
    x1 = max(x0 + 1, min(w - margin, x1))
    y0 = max(margin, min(h - margin - 1, y0))
    y1 = max(y0 + 1, min(h - margin, y1))

    cols, rows = 3, 2
    cw = max(1, (x1 - x0) // cols)
    ch = max(1, (y1 - y0) // rows)
    cell_candidates: list[tuple[float, int, int]] = []
    for r in range(rows):
        for c in range(cols):
            cx0, cx1 = x0 + c * cw, min(x1, x0 + (c + 1) * cw)
            cy0, cy1 = y0 + r * ch, min(y1, y0 + (r + 1) * ch)
            sub_dist = dist[cy0:cy1, cx0:cx1]
            if sub_dist.size == 0:
                continue
            ly, lx = np.unravel_index(int(np.argmax(sub_dist)), sub_dist.shape)
            val = float(sub_dist[ly, lx])
            if val > 1.5:
                cell_candidates.append((val, cx0 + int(lx), cy0 + int(ly)))

    cell_candidates.sort(reverse=True)
    for _, px, py in cell_candidates:
        if len(points) >= max_points:
            break
        if safe[py, px] > 0 and _far_enough(px, py):
            points.append((px, py))

    return points[:max_points]


def sample_negative_points(
    protected_mask: np.ndarray | None,
    target_box: tuple[float, float, float, float],
    max_points: int = 6,
    min_dist: float = 28.0,
) -> list[tuple[int, int]]:
    """
    Generates negative prompt points strictly inside detected protected foreground objects
    (furniture, rugs, sky, windows, fixtures) near or overlapping the target bounding box.
    """
    if protected_mask is None or int((protected_mask > 0).sum()) == 0:
        return []

    h, w = protected_mask.shape[:2]
    x0, y0, x1, y1 = target_box
    bw, bh = max(1.0, x1 - x0), max(1.0, y1 - y0)
    rx0 = max(0, int(x0 - 0.12 * bw))
    ry0 = max(0, int(y0 - 0.12 * bh))
    rx1 = min(w, int(x1 + 0.12 * bw))
    ry1 = min(h, int(y1 + 0.12 * bh))

    roi = np.zeros((h, w), dtype=np.uint8)
    roi[ry0:ry1, rx0:rx1] = (protected_mask[ry0:ry1, rx0:rx1] > 0).astype(np.uint8)
    if int(roi.sum()) < 16:
        return []

    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(roi, connectivity=8)
    comp_candidates: list[tuple[int, int, int]] = []
    for lbl in range(1, num_labels):
        area = int(stats[lbl, cv2.CC_STAT_AREA])
        if area < 25:
            continue
        comp_mask = (labels == lbl).astype(np.uint8)
        padded = np.pad(comp_mask, pad_width=1, mode="constant", constant_values=0)
        dist = cv2.distanceTransform(padded, cv2.DIST_L2, 5)[1:-1, 1:-1]
        _, max_val, _, max_loc = cv2.minMaxLoc(dist)
        if max_val > 0:
            comp_candidates.append((area, int(max_loc[0]), int(max_loc[1])))

    comp_candidates.sort(reverse=True)
    points: list[tuple[int, int]] = []
    for _, px, py in comp_candidates:
        if len(points) >= max_points:
            break
        if all((px - qx) ** 2 + (py - qy) ** 2 >= min_dist**2 for qx, qy in points):
            points.append((px, py))
    return points


def score_candidate_mask(
    candidate_mask: np.ndarray,
    sam_iou: float,
    det_conf: float,
    protected_mask: np.ndarray | None,
    min_area_ratio: float = 0.015,
) -> tuple[float, dict[str, float]]:
    """
    Heuristic multi-factor candidate quality score (NOT a calibrated model accuracy metric).
    Balances SAM predicted IoU, detector confidence, protected-object exclusion,
    spatial connectivity, and plausible architectural extent.
    """
    h, w = candidate_mask.shape[:2]
    total_px = max(1, h * w)
    raw_bool = candidate_mask > 0
    raw_px = int(raw_bool.sum())
    if raw_px == 0:
        return (0.0, {"areaRatio": 0.0, "protectedOverlap": 0.0, "connectivity": 0.0})

    if protected_mask is not None and protected_mask.shape == candidate_mask.shape:
        prot_overlap_px = int(np.logical_and(raw_bool, protected_mask > 0).sum())
        effective_bool = np.logical_and(raw_bool, protected_mask == 0)
    else:
        prot_overlap_px = 0
        effective_bool = raw_bool

    eff_px = int(effective_bool.sum())
    area_ratio = eff_px / total_px
    prot_overlap_ratio = prot_overlap_px / max(1, raw_px)

    # Connectivity: largest component fraction of effective mask
    if eff_px > 0:
        num_labels, _, stats, _ = cv2.connectedComponentsWithStats(
            effective_bool.astype(np.uint8), connectivity=8
        )
        if num_labels > 1:
            areas = stats[1:, cv2.CC_STAT_AREA]
            largest_ratio = float(areas.max()) / max(1, eff_px)
            frag_penalty = min(0.25, max(0, num_labels - 4) * 0.03)
            connectivity = max(0.0, largest_ratio - frag_penalty)
        else:
            connectivity = 0.0
    else:
        connectivity = 0.0

    # Plausible architectural extent: penalize tiny slivers or near-100% full-frame collapse
    if area_ratio < min_area_ratio:
        extent_score = area_ratio / max(1e-4, min_area_ratio) * 0.4
    elif area_ratio > 0.92:
        extent_score = max(0.2, 1.0 - (area_ratio - 0.92) * 8.0)
    else:
        extent_score = 1.0

    heuristic_score = (
        0.30 * max(0.0, min(1.0, sam_iou))
        + 0.20 * max(0.0, min(1.0, det_conf))
        + 0.25 * max(0.0, 1.0 - prot_overlap_ratio)
        + 0.15 * max(0.0, min(1.0, connectivity))
        + 0.10 * extent_score
    )
    return (
        round(float(max(0.0, min(1.0, heuristic_score))), 4),
        {
            "areaRatio": round(area_ratio, 4),
            "protectedOverlap": round(prot_overlap_ratio, 4),
            "connectivity": round(connectivity, 4),
            "extentScore": round(extent_score, 4),
        },
    )


def refine_mask_edges_conservative(
    mask: np.ndarray,
    protected_mask: np.ndarray | None,
    min_component_ratio: float = 0.0025,
) -> np.ndarray:
    """
    Bounded fine-edge refinement:
    1. Small 3x3 morphological closing (1 iteration) to heal tiny 1-2px marble vein pinholes.
    2. Immediate subtraction of protected foreground objects so furniture/legs are never bridged.
    3. Connected-component pruning removes tiny <0.25% noise specks while preserving
       legitimate disconnected floor regions (behind sofas / between chair legs).
    """
    binary = (mask > 0).astype(np.uint8) * 255
    if int((binary > 0).sum()) == 0:
        return binary

    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    closed = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=1)
    effective = subtract_protected_masks(closed, protected_mask)

    h, w = effective.shape[:2]
    min_px = max(32, int(h * w * min_component_ratio))
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(
        (effective > 0).astype(np.uint8), connectivity=8
    )
    cleaned = np.zeros((h, w), dtype=np.uint8)
    for lbl in range(1, num_labels):
        if int(stats[lbl, cv2.CC_STAT_AREA]) >= min_px:
            cleaned[labels == lbl] = 255
    return cleaned


def resolve_duplicate_surfaces(
    candidates: list[dict],
    iou_threshold: float = 0.55,
) -> list[dict]:
    """
    Resolves overlapping detections of the same semantic surfaceType without letting
    a small high-scoring fragment suppress a larger valid architectural candidate.
    Enforces exclusive pixel ownership across all returned surfaces.
    """
    if not candidates:
        return []

    ordered = sorted(candidates, key=lambda c: c["quality_score"], reverse=True)
    kept: list[dict] = []

    for cand in ordered:
        c_mask = cand["mask"] > 0
        c_area = int(c_mask.sum())
        if c_area == 0:
            continue

        merged_or_suppressed = False
        for idx, existing in enumerate(kept):
            if existing["surface_type"] != cand["surface_type"]:
                continue
            e_mask = existing["mask"] > 0
            e_area = int(e_mask.sum())
            inter = int(np.logical_and(c_mask, e_mask).sum())
            union = int(np.logical_or(c_mask, e_mask).sum())
            iou = inter / max(1, union)
            containment = inter / max(1, min(c_area, e_area))

            if iou >= iou_threshold or containment >= 0.70:
                # Never let a small fragment suppress a larger valid candidate of comparable quality
                if c_area > e_area * 1.30 and cand["quality_score"] >= existing["quality_score"] - 0.15:
                    merged_mask = np.logical_or(e_mask, c_mask).astype(np.uint8) * 255
                    updated = dict(cand)
                    updated["mask"] = merged_mask
                    kept[idx] = updated
                merged_or_suppressed = True
                break

        if not merged_or_suppressed:
            kept.append(dict(cand))

    # Enforce exclusive pixel ownership (higher-ranked surfaces own contested pixels)
    claimed = np.zeros_like(ordered[0]["mask"], dtype=bool)
    exclusive: list[dict] = []
    for item in kept:
        m = np.logical_and(item["mask"] > 0, np.logical_not(claimed))
        if int(m.sum()) == 0:
            continue
        claimed = np.logical_or(claimed, m)
        item["mask"] = m.astype(np.uint8) * 255
        exclusive.append(item)
    return exclusive


def detect_transparent_glass_uncertainty(
    target_mask: np.ndarray,
    glass_mask: np.ndarray | None,
) -> bool:
    """Flags when a target surface sits adjacent to or partially behind a detected glass region."""
    if glass_mask is None or glass_mask.shape != target_mask.shape:
        return False
    t_bool = target_mask > 0
    g_bool = glass_mask > 0
    if int(g_bool.sum()) == 0 or int(t_bool.sum()) == 0:
        return False
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
    g_dilated = cv2.dilate(g_bool.astype(np.uint8), kernel, iterations=1) > 0
    overlap = int(np.logical_and(t_bool, g_dilated).sum())
    return overlap > max(64, int(int(t_bool.sum()) * 0.01))


class PrivateMaskAssetStore:
    """Thread-safe, bounded, project-scoped private mask store with TTL expiry & LRU eviction."""

    def __init__(self, ttl_seconds: int = 1800, max_entries: int = 256) -> None:
        self._ttl = ttl_seconds
        self._max_entries = max(1, max_entries)
        self._lock = threading.Lock()
        self._store: OrderedDict[str, tuple[str, bytes, float]] = OrderedDict()

    def put(self, project_id: str, png_bytes: bytes) -> str:
        with self._lock:
            self._prune_locked()
            while len(self._store) >= self._max_entries:
                self._store.popitem(last=False)
            asset_id = f"mask-{uuid.uuid4().hex[:12]}"
            self._store[asset_id] = (project_id, png_bytes, time.time() + self._ttl)
            return asset_id

    def get(self, asset_id: str, project_id: str) -> bytes | None:
        with self._lock:
            self._prune_locked()
            entry = self._store.get(asset_id)
            if not entry:
                return None
            owner_proj, data, exp = entry
            if owner_proj != project_id or time.time() > exp:
                return None
            self._store.move_to_end(asset_id)
            return data

    def __len__(self) -> int:
        with self._lock:
            self._prune_locked()
            return len(self._store)

    def _prune_locked(self) -> None:
        now = time.time()
        expired = [k for k, (_, _, exp) in self._store.items() if exp < now]
        for k in expired:
            self._store.pop(k, None)


@dataclass
class CachedSurfaceArtifact:
    surface_id: str
    surface_type: str
    raw_label: str
    mask_png_bytes: bytes
    bbox: tuple[int, int, int, int]
    area_pixels: int
    area_ratio: float
    detection_method: str
    model_id: str
    model_version: str
    confidence: float
    sam_iou: float | None
    heuristic_quality_score: float | None
    refinement_rounds: int
    refinement_status: str
    positive_points_count: int
    negative_points_count: int
    selection_point: tuple[float, float]
    protected_regions_subtracted: list[str]
    acceptance_status: str = "accepted"
    rejection_reason: str | None = None
    scene_context_valid: bool = True
    completeness_indicator: float = 1.0


@dataclass
class CachedDetectionResult:
    status: str
    use_case: str
    width: int
    height: int
    provider: str
    detector_model: str
    segmentation_model: str
    device: str
    model_version: str
    license: str
    surfaces: list[CachedSurfaceArtifact]
    protected_mask_png_base64: str | None
    warnings: list[str]
    customer_message: str | None
    stage_timings_ms: dict[str, int]
    expires_at: float
    positive_points: list[tuple[float, float]] = field(default_factory=list)
    negative_points: list[tuple[float, float]] = field(default_factory=list)
    transparent_glass_overlap: bool = False
    scene_context: str = "unknown"


class BoundedDetectionCache:
    """
    Thread-safe LRU + TTL detection cache that stores project-agnostic geometry/masks
    so cached results NEVER leak another project's private maskAssetId.
    """

    def __init__(self, max_entries: int = 32, ttl_seconds: int = 1800) -> None:
        self._max_entries = max(1, max_entries)
        self._ttl = max(1, ttl_seconds)
        self._lock = threading.Lock()
        self._entries: OrderedDict[str, CachedDetectionResult] = OrderedDict()

    def get(self, key: str) -> CachedDetectionResult | None:
        with self._lock:
            self._prune_locked()
            entry = self._entries.get(key)
            if entry is None or time.time() > entry.expires_at:
                self._entries.pop(key, None)
                return None
            self._entries.move_to_end(key)
            return entry

    def put(self, key: str, value: CachedDetectionResult) -> None:
        with self._lock:
            self._prune_locked()
            if key in self._entries:
                self._entries.pop(key)
            while len(self._entries) >= self._max_entries:
                self._entries.popitem(last=False)
            self._entries[key] = value

    def clear(self) -> None:
        with self._lock:
            self._entries.clear()

    def __len__(self) -> int:
        with self._lock:
            self._prune_locked()
            return len(self._entries)

    def _prune_locked(self) -> None:
        now = time.time()
        expired = [k for k, v in self._entries.items() if v.expires_at < now]
        for k in expired:
            self._entries.pop(k, None)
