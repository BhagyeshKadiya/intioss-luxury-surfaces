"""
Phase 05 Slab Corner Estimation, Perspective Rectification, Clean Interior Cropping,
and Deterministic Bookmatch Reference Transformations.
"""

from __future__ import annotations

import math
import cv2
import numpy as np


def order_quad_corners(pts: np.ndarray) -> np.ndarray:
    """
    Orders 4 (x, y) points deterministically as:
    [Top-Left, Top-Right, Bottom-Right, Bottom-Left].
    """
    pts_f = np.array(pts, dtype=np.float64).reshape(4, 2)
    s = pts_f.sum(axis=1)
    diff = np.diff(pts_f, axis=1).reshape(4)
    tl = pts_f[np.argmin(s)]
    br = pts_f[np.argmax(s)]
    tr = pts_f[np.argmin(diff)]
    bl = pts_f[np.argmax(diff)]
    return np.array([tl, tr, br, bl], dtype=np.float64)


def is_valid_convex_quad(quad: np.ndarray, img_w: int, img_h: int) -> bool:
    """Rejects degenerate, collinear, or self-intersecting quadrilaterals."""
    if quad.shape != (4, 2) or not np.all(np.isfinite(quad)):
        return False
    # Check edge lengths
    for i in range(4):
        p1, p2 = quad[i], quad[(i + 1) % 4]
        if math.hypot(p2[0] - p1[0], p2[1] - p1[1]) < max(16.0, 0.04 * min(img_w, img_h)):
            return False
    # Cross products must all have same sign (strictly convex & ordered)
    signs = []
    for i in range(4):
        p0, p1, p2 = quad[i], quad[(i + 1) % 4], quad[(i + 2) % 4]
        cross = (p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0])
        signs.append(cross > 0)
    if not (all(signs) or not any(signs)):
        return False
    area = cv2.contourArea(quad.astype(np.float32))
    return area >= 0.05 * img_w * img_h


def estimate_slab_corners(
    slab_mask: np.ndarray,
) -> tuple[bool, np.ndarray | None, float, str]:
    """
    Estimates ordered 4 corners [TL, TR, BR, BL] from the slab mask contour.
    Returns (corners_valid, corners_px_4x2, boundary_reliability, provenance).
    """
    h, w = slab_mask.shape[:2]
    binary = (slab_mask > 0).astype(np.uint8) * 255
    contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return (False, None, 0.0, "no_contour")

    largest = max(contours, key=cv2.contourArea)
    c_area = float(cv2.contourArea(largest))
    if c_area < 0.05 * w * h:
        return (False, None, 0.0, "contour_too_small")

    hull = cv2.convexHull(largest)
    peri = cv2.arcLength(hull, True)
    approx = cv2.approxPolyDP(hull, 0.02 * peri, True)

    if len(approx) == 4:
        ordered = order_quad_corners(approx.reshape(4, 2))
        if is_valid_convex_quad(ordered, w, h):
            quad_area = float(cv2.contourArea(ordered.astype(np.float32)))
            rel = round(min(1.0, c_area / max(1.0, quad_area)), 4)
            return (True, ordered, rel, "approx_poly_quad")

    # Fallback to minimum-area rotated bounding rectangle
    rect = cv2.minAreaRect(hull)
    box = cv2.boxPoints(rect)
    ordered = order_quad_corners(box)
    if is_valid_convex_quad(ordered, w, h):
        quad_area = float(cv2.contourArea(ordered.astype(np.float32)))
        rel = round(min(1.0, c_area / max(1.0, quad_area)), 4)
        return (True, ordered, rel, "min_area_rect_quad")

    return (False, None, 0.0, "invalid_quad")


def rectify_slab_perspective(
    rgb_arr: np.ndarray,
    corners_px: np.ndarray,
    slab_width_mm: float | None = None,
    slab_height_mm: float | None = None,
    max_edge: int = 2048,
) -> tuple[np.ndarray, np.ndarray, tuple[int, int], float, bool]:
    """
    Rectifies the photographed slab quadrilateral into a rectangular texture using
    OpenCV LANCZOS4 homography without upscaling beyond source edge lengths.
    Returns (rectified_rgb, H_3x3, (out_w, out_h), aspect_ratio, dimensions_verified).
    """
    tl, tr, br, bl = corners_px
    apparent_w = max(
        math.hypot(tr[0] - tl[0], tr[1] - tl[1]),
        math.hypot(br[0] - bl[0], br[1] - bl[1]),
    )
    apparent_h = max(
        math.hypot(bl[0] - tl[0], bl[1] - tl[1]),
        math.hypot(br[0] - tr[0], br[1] - tr[1]),
    )

    dims_verified = bool(slab_width_mm and slab_height_mm and slab_width_mm > 0 and slab_height_mm > 0)
    if dims_verified:
        aspect = float(slab_width_mm) / float(slab_height_mm)
    else:
        aspect = max(0.25, min(4.0, apparent_w / max(1.0, apparent_h)))

    # Never upscale beyond the measured apparent source crop dimensions
    src_long = min(float(max_edge), max(apparent_w, apparent_h))
    if aspect >= 1.0:
        out_w = max(256, int(round(src_long)))
        out_h = max(256, int(round(out_w / aspect)))
    else:
        out_h = max(256, int(round(src_long)))
        out_w = max(256, int(round(out_h * aspect)))

    dst = np.array(
        [[0.0, 0.0], [out_w - 1.0, 0.0], [out_w - 1.0, out_h - 1.0], [0.0, out_h - 1.0]],
        dtype=np.float32,
    )
    H = cv2.getPerspectiveTransform(corners_px.astype(np.float32), dst)
    rectified = cv2.warpPerspective(
        rgb_arr,
        H,
        (out_w, out_h),
        flags=cv2.INTER_LANCZOS4,
        borderMode=cv2.BORDER_REPLICATE,
    )
    return (rectified, H.astype(np.float64), (out_w, out_h), round(aspect, 4), dims_verified)


def extract_clean_interior_crop(
    rgb_arr: np.ndarray,
    slab_mask: np.ndarray,
    margin_ratio: float = 0.06,
) -> tuple[np.ndarray, tuple[int, int, int, int]]:
    """
    Extracts a conservative clean interior rectangle strictly inside slab_mask
    (Type B: clean_interior_texture).
    """
    h, w = slab_mask.shape[:2]
    ys, xs = np.where(slab_mask > 0)
    if len(xs) == 0:
        return (rgb_arr, (0, 0, w, h))

    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    mx = int((x1 - x0) * margin_ratio)
    my = int((y1 - y0) * margin_ratio)
    cx0 = max(0, x0 + mx)
    cx1 = min(w, x1 - mx)
    cy0 = max(0, y0 + my)
    cy1 = min(h, y1 - my)
    if cx1 - cx0 < 64 or cy1 - cy0 < 64:
        cx0, cy0, cx1, cy1 = x0, y0, x1 + 1, y1 + 1
    return (rgb_arr[cy0:cy1, cx0:cx1].copy(), (cx0, cy0, cx1 - cx0, cy1 - cy0))


def generate_bookmatch_image(rect_rgb: np.ndarray, arrangement: str) -> np.ndarray:
    """
    Deterministic bookmatch reference generator (no synthetic vein invention).
    """
    if arrangement == "original":
        return rect_rgb.copy()
    if arrangement == "horizontal_mirror":
        return np.fliplr(rect_rgb)
    if arrangement == "vertical_mirror":
        return np.flipud(rect_rgb)
    if arrangement == "two_slab":
        return np.concatenate([rect_rgb, np.fliplr(rect_rgb)], axis=1)
    if arrangement == "four_slab":
        top = np.concatenate([rect_rgb, np.fliplr(rect_rgb)], axis=1)
        bot = np.concatenate([np.flipud(rect_rgb), np.flipud(np.fliplr(rect_rgb))], axis=1)
        return np.concatenate([top, bot], axis=0)
    return rect_rgb.copy()
