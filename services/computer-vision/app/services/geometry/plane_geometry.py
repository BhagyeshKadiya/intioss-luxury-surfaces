"""
Phase 04 Floor-Plane Estimation, Architectural Line / Vanishing-Point Detection,
3x3 Homography Engine, and Full-Mask Procedural Diagnostic Grid Projection.
"""

from __future__ import annotations

import base64
from dataclasses import dataclass
import io
import math
from typing import Any

import cv2
import numpy as np
from PIL import Image

from app.schemas.geometry import (
    CameraAssumptions,
    GeometryQualityIndicators,
    PlaneEstimate,
    PlaneFitMetrics,
    ProjectionDomain,
    VanishingPointInfo,
)


@dataclass
class GeometryEvaluationResult:
    status: str  # completed | needs_review | low_confidence | unsupported_surface | failed
    geometry_method: str
    calibration_status: str
    camera_assumptions: CameraAssumptions
    plane_estimate: PlaneEstimate | None
    plane_fit_metrics: PlaneFitMetrics | None
    vanishing_points: list[VanishingPointInfo]
    h_plane_to_image: np.ndarray | None
    h_image_to_plane: np.ndarray | None
    projection_domain: ProjectionDomain | None
    quality_indicators: GeometryQualityIndicators
    warnings: list[str]
    inlier_mask: np.ndarray
    outlier_mask: np.ndarray
    lines_vis_rgb: np.ndarray
    vp_vis_rgb: np.ndarray
    legacy_grid_rgb: np.ndarray
    new_grid_rgb: np.ndarray


def _encode_rgb_png_b64(rgb: np.ndarray) -> str:
    buf = io.BytesIO()
    Image.fromarray(rgb, mode="RGB").save(buf, format="PNG", optimize=True)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def build_camera_intrinsics(
    w: int,
    h: int,
    fx: float | None = None,
    fy: float | None = None,
    cx: float | None = None,
    cy: float | None = None,
) -> tuple[np.ndarray, str, CameraAssumptions]:
    """Builds 3x3 pinhole camera matrix K with explicit calibration provenance."""
    if fx and fy and cx is not None and cy is not None and fx > 0 and fy > 0:
        k = np.array([[fx, 0.0, cx], [0.0, fy, cy], [0.0, 0.0, 1.0]], dtype=np.float64)
        assumptions = CameraAssumptions(
            assumedFovDeg=round(math.degrees(2.0 * math.atan(w / (2.0 * fx))), 2),
            principalPointPx=[round(cx, 2), round(cy, 2)],
            focalLengthPx=round(fx, 2),
            distortionAssumedZero=True,
            notes="Caller-supplied camera intrinsics.",
        )
        return (k, "calibrated", assumptions)

    fov_deg = 60.0
    f_approx = (w / 2.0) / math.tan(math.radians(fov_deg / 2.0))
    cx_a, cy_a = w / 2.0, h / 2.0
    k = np.array([[f_approx, 0.0, cx_a], [0.0, f_approx, cy_a], [0.0, 0.0, 1.0]], dtype=np.float64)
    assumptions = CameraAssumptions(
        assumedFovDeg=fov_deg,
        principalPointPx=[round(cx_a, 2), round(cy_a, 2)],
        focalLengthPx=round(f_approx, 2),
        distortionAssumedZero=True,
        notes="Uncalibrated monocular image; approximate 60-deg horizontal FOV pinhole intrinsics.",
    )
    return (k, "approximate_camera", assumptions)


SUPPORTED_SURFACE_TYPES = (
    "floor",
    "wall",
    "exterior_wall",
    "tabletop",
    "table",
    "countertop",
    "vanity",
)
HORIZONTAL_SURFACE_TYPES = ("floor", "tabletop", "table", "countertop", "vanity")
VERTICAL_SURFACE_TYPES = ("wall", "exterior_wall")


def fit_inverse_depth_plane_ransac(
    depth_f32: np.ndarray,
    effective_mask: np.ndarray,
    valid_depth_mask: np.ndarray,
    seed: int = 42,
    surface_type: str = "floor",
) -> tuple[bool, list[float], PlaneFitMetrics, np.ndarray, np.ndarray]:
    """
    Fits d(x_n, y_n) = a*x_n + b*y_n + c in relative inverse-depth space using RANSAC
    on conservative interior floor samples. Never modifies effective_mask itself.
    """
    h, w = depth_f32.shape[:2]
    inlier_vis = np.zeros((h, w), dtype=np.uint8)
    outlier_vis = np.zeros((h, w), dtype=np.uint8)

    valid = np.logical_and(effective_mask > 0, valid_depth_mask > 0)
    if int(valid.sum()) < 200:
        return (
            False,
            [],
            PlaneFitMetrics(sampleCount=0, inlierCount=0, inlierRatio=0.0, rmseResidual=0.0, spatialCoverageRatio=0.0),
            inlier_vis,
            outlier_vis,
        )

    # Conservative interior erosion for sampling only (avoids noisy mask edges)
    erode_k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    eroded = cv2.erode(valid.astype(np.uint8) * 255, erode_k, iterations=1) > 0
    sample_region = eroded if int(eroded.sum()) >= 150 else valid

    ys, xs = np.where(sample_region)
    n_total = len(xs)
    rng = np.random.default_rng(seed)
    if n_total > 2500:
        idx = rng.choice(n_total, size=2500, replace=False)
        xs_s, ys_s = xs[idx], ys[idx]
    else:
        xs_s, ys_s = xs, ys

    xn = (xs_s.astype(np.float64) - w / 2.0) / (w / 2.0)
    yn = (ys_s.astype(np.float64) - h / 2.0) / (h / 2.0)
    ds = depth_f32[ys_s, xs_s].astype(np.float64)

    d_span = max(1e-3, float(np.percentile(ds, 95) - np.percentile(ds, 5)))
    thresh = max(0.06 * d_span, 0.04)

    A_all = np.column_stack([xn, yn, np.ones_like(xn)])
    best_inliers = np.zeros(len(ds), dtype=bool)
    best_count = 0

    for _ in range(150):
        tri = rng.choice(len(ds), size=3, replace=False)
        A3 = A_all[tri]
        if abs(np.linalg.det(A3)) < 1e-8:
            continue
        coeffs = np.linalg.solve(A3, ds[tri])
        res = np.abs(A_all @ coeffs - ds)
        inl = res <= thresh
        cnt = int(inl.sum())
        if cnt > best_count:
            best_count = cnt
            best_inliers = inl

    if best_count < 30:
        return (
            False,
            [],
            PlaneFitMetrics(
                sampleCount=len(ds),
                inlierCount=best_count,
                inlierRatio=round(best_count / max(1, len(ds)), 4),
                rmseResidual=0.0,
                spatialCoverageRatio=0.0,
            ),
            inlier_vis,
            outlier_vis,
        )

    # OLS refinement on RANSAC inliers
    coeffs_ref, _, _, _ = np.linalg.lstsq(A_all[best_inliers], ds[best_inliers], rcond=None)
    final_res = np.abs(A_all @ coeffs_ref - ds)
    final_inliers = final_res <= thresh
    inl_count = int(final_inliers.sum())
    inl_ratio = inl_count / max(1, len(ds))
    rmse = float(np.sqrt(np.mean((A_all[final_inliers] @ coeffs_ref - ds[final_inliers]) ** 2)))

    # Spatial coverage across 4x4 grid over floor bounding box
    x0, x1 = int(xs_s.min()), int(xs_s.max())
    y0, y1 = int(ys_s.min()), int(ys_s.max())
    cells_hit = set()
    for px, py in zip(xs_s[final_inliers], ys_s[final_inliers]):
        gx = min(3, int(4 * (px - x0) / max(1, x1 - x0 + 1)))
        gy = min(3, int(4 * (py - y0) / max(1, y1 - y0 + 1)))
        cells_hit.add((gx, gy))
    spatial_cov = len(cells_hit) / 16.0

    # Populate diagnostic inlier/outlier masks across all valid floor pixels
    yn_full, xn_full = np.where(valid)
    xn_f = (xn_full.astype(np.float64) - w / 2.0) / (w / 2.0)
    yn_f = (yn_full.astype(np.float64) - h / 2.0) / (h / 2.0)
    pred_f = coeffs_ref[0] * xn_f + coeffs_ref[1] * yn_f + coeffs_ref[2]
    diff_f = np.abs(pred_f - depth_f32[yn_full, xn_full])
    is_inl_f = diff_f <= thresh
    inlier_vis[yn_full[is_inl_f], xn_full[is_inl_f]] = 255
    outlier_vis[yn_full[~is_inl_f], xn_full[~is_inl_f]] = 255

    metrics = PlaneFitMetrics(
        sampleCount=len(ds),
        inlierCount=inl_count,
        inlierRatio=round(inl_ratio, 4),
        rmseResidual=round(rmse, 4),
        spatialCoverageRatio=round(spatial_cov, 4),
    )

    # For a floor, inverse depth increases downward (b > 0).
    # Vertical walls and elevated tabletops/countertops can have smaller or horizontal depth gradients.
    if surface_type == "floor":
        is_plausible = (
            inl_ratio >= 0.45
            and spatial_cov >= 0.18
            and float(coeffs_ref[1]) > 0.05
        )
    else:
        is_plausible = inl_ratio >= 0.35 and spatial_cov >= 0.12
    return (is_plausible, [float(v) for v in coeffs_ref], metrics, inlier_vis, outlier_vis)


def detect_architectural_lines_and_vps(
    rgb_img: np.ndarray,
    effective_mask: np.ndarray,
) -> tuple[list[VanishingPointInfo], int, np.ndarray, np.ndarray]:
    """
    Detects structural architectural lines (ignoring interior marble veins) and
    estimates up to 2 dominant floor-plane vanishing points.
    """
    h, w = rgb_img.shape[:2]
    gray = cv2.cvtColor(rgb_img, cv2.COLOR_RGB2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 1.0)

    # Suppress interior floor marble veins by focusing line detection on boundary band + non-interior
    kernel_band = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    eroded_core = cv2.erode((effective_mask > 0).astype(np.uint8) * 255, kernel_band, iterations=1)
    structural_roi = eroded_core == 0

    lsd = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD)
    raw_lines, _, _, _ = lsd.detect(blurred)

    min_len = max(24.0, 0.045 * w)
    kept_segments: list[tuple[float, float, float, float, float]] = []
    if raw_lines is not None:
        for seg in raw_lines:
            x1, y1, x2, y2 = [float(v) for v in np.ravel(seg)[:4]]
            length = math.hypot(x2 - x1, y2 - y1)
            if length < min_len:
                continue
            mx, my = int(round((x1 + x2) / 2.0)), int(round((y1 + y2) / 2.0))
            mx = max(0, min(w - 1, mx))
            my = max(0, min(h - 1, my))
            # Ignore pure interior marble veins unless very long structural joint
            if not structural_roi[my, mx] and length < 0.18 * w:
                continue
            angle = math.degrees(math.atan2(y2 - y1, x2 - x1)) % 180.0
            # Filter out vertical wall/door edges (78..102 deg) for floor vanishing points
            if 78.0 <= angle <= 102.0:
                continue
            kept_segments.append((x1, y1, x2, y2, angle))

    lines_vis = rgb_img.copy()
    for x1, y1, x2, y2, _ in kept_segments:
        cv2.line(lines_vis, (int(x1), int(y1)), (int(x2), int(y2)), (16, 185, 129), 2)

    vp_vis = lines_vis.copy()
    vps: list[VanishingPointInfo] = []

    if len(kept_segments) >= 2:
        # Cluster into horizontal-ish vs receding oblique directions
        horiz = [s for s in kept_segments if s[4] <= 18.0 or s[4] >= 162.0]
        oblique = [s for s in kept_segments if 18.0 < s[4] < 162.0]

        for group in (oblique, horiz):
            if len(group) < 2:
                continue
            # Solve intersection A * [vx, vy]^T = b in least squares
            A_rows = []
            b_rows = []
            for x1, y1, x2, y2, _ in group:
                a_l = y2 - y1
                b_l = x1 - x2
                norm_l = math.hypot(a_l, b_l)
                if norm_l < 1e-6:
                    continue
                a_l /= norm_l
                b_l /= norm_l
                c_l = -(a_l * x1 + b_l * y1)
                A_rows.append([a_l, b_l])
                b_rows.append(-c_l)
            if len(A_rows) >= 2:
                A_mat = np.array(A_rows, dtype=np.float64)
                b_vec = np.array(b_rows, dtype=np.float64)
                cond = float(np.linalg.cond(A_mat))
                if cond > 80.0:
                    # Nearly parallel lines -> vanishing point at infinity
                    mean_ang = math.radians(group[0][4])
                    vps.append(
                        VanishingPointInfo(
                            x=round(math.cos(mean_ang), 4),
                            y=round(math.sin(mean_ang), 4),
                            atInfinity=True,
                            supportLines=len(group),
                        )
                    )
                else:
                    sol, _, _, _ = np.linalg.lstsq(A_mat, b_vec, rcond=None)
                    vx, vy = float(sol[0]), float(sol[1])
                    vps.append(
                        VanishingPointInfo(
                            x=round(vx / w, 4),
                            y=round(vy / h, 4),
                            atInfinity=False,
                            supportLines=len(group),
                        )
                    )
                    if -0.5 * w <= vx <= 1.5 * w and -0.5 * h <= vy <= 1.5 * h:
                        cv2.circle(vp_vis, (int(round(vx)), int(round(vy))), 10, (222, 185, 45), -1)

    return (vps, len(kept_segments), lines_vis, vp_vis)


def compute_legacy_quad_homography(
    effective_mask: np.ndarray,
) -> tuple[np.ndarray | None, np.ndarray | None]:
    """Method A: Legacy bounding-box trapezoid heuristic for side-by-side comparison."""
    ys, xs = np.where(effective_mask > 0)
    if len(xs) < 16:
        return (None, None)
    x0, x1 = float(xs.min()), float(xs.max())
    y0, y1 = float(ys.min()), float(ys.max())
    bw = max(1.0, x1 - x0)
    src = np.array([[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]], dtype=np.float64)
    dst = np.array(
        [
            [x0 + 0.14 * bw, y0],
            [x1 - 0.14 * bw, y0],
            [x1, y1],
            [x0, y1],
        ],
        dtype=np.float64,
    )
    H, _ = cv2.findHomography(src, dst)
    if H is None or abs(np.linalg.det(H)) < 1e-8:
        return (None, None)
    return (H, np.linalg.inv(H))


def compute_vertical_wall_homography(
    effective_mask: np.ndarray,
    depth_f32: np.ndarray,
    w: int,
    h: int,
) -> tuple[np.ndarray | None, np.ndarray | None, list[float], list[float], float | None]:
    """
    Fits a perspective-aware 3x3 projective homography for vertical wall / facade surfaces.
    Maps normalized wall plane coordinates [-1, 1] x [-1, 1] into image pixel space.
    """
    ys, xs = np.where(effective_mask > 0)
    if len(xs) < 64:
        return (None, None, [], [], None)

    x_min, x_max = float(np.percentile(xs, 2)), float(np.percentile(xs, 98))
    y_min, y_max = float(np.percentile(ys, 2)), float(np.percentile(ys, 98))
    if (x_max - x_min) < 12.0 or (y_max - y_min) < 12.0:
        return (None, None, [], [], None)

    x_span = x_max - x_min
    left_sel = xs <= (x_min + 0.25 * x_span)
    right_sel = xs >= (x_max - 0.25 * x_span)

    y_top_l = float(np.percentile(ys[left_sel], 5)) if np.any(left_sel) else y_min
    y_bot_l = float(np.percentile(ys[left_sel], 95)) if np.any(left_sel) else y_max
    y_top_r = float(np.percentile(ys[right_sel], 5)) if np.any(right_sel) else y_min
    y_bot_r = float(np.percentile(ys[right_sel], 95)) if np.any(right_sel) else y_max

    min_h = max(12.0, 0.25 * (y_max - y_min))
    if (y_bot_l - y_top_l) < min_h:
        y_top_l, y_bot_l = y_min, y_max
    if (y_bot_r - y_top_r) < min_h:
        y_top_r, y_bot_r = y_min, y_max

    src_plane = np.array([[-1.0, -1.0], [1.0, -1.0], [1.0, 1.0], [-1.0, 1.0]], dtype=np.float64)
    dst_img = np.array(
        [[x_min, y_top_l], [x_max, y_top_r], [x_max, y_bot_r], [x_min, y_bot_l]],
        dtype=np.float64,
    )
    H_p2i, _ = cv2.findHomography(src_plane, dst_img)
    if H_p2i is None or not np.all(np.isfinite(H_p2i)) or abs(np.linalg.det(H_p2i)) < 1e-8:
        return (None, None, [], [], None)
    H_i2p = np.linalg.inv(H_p2i)
    return (H_p2i, H_i2p, [1.0, 0.0, 0.0], [0.0, 1.0, 0.0], 0.5)


def compute_depth_plane_homography(
    coeffs_norm: list[float],
    K: np.ndarray,
    effective_mask: np.ndarray,
    w: int,
    h: int,
) -> tuple[np.ndarray | None, np.ndarray | None, list[float], list[float], float | None]:
    """
    Method C: Derives an exact 3x3 projective homography H = K @ [u_axis, v_axis, P0]
    from the RANSAC affine inverse-depth plane d(x_n, y_n) = a*x_n + b*y_n + c.
    """
    a_n, b_n, c_n = coeffs_norm
    fx, fy = float(K[0, 0]), float(K[1, 1])
    cx, cy = float(K[0, 2]), float(K[1, 2])

    # Convert normalized coords (x_n = (x-w/2)/(w/2)) to pixel slope:
    a_px = a_n / (w / 2.0)
    b_px = b_n / (h / 2.0)
    c_px = c_n - a_px * (w / 2.0) - b_px * (h / 2.0)

    # Normal vector in camera space: n = [a_px*fx, b_px*fy, c_px + a_px*cx + b_px*cy]
    nz = c_px + a_px * cx + b_px * cy
    n_vec = np.array([a_px * fx, b_px * fy, max(1e-3, nz)], dtype=np.float64)
    n_hat = n_vec / max(1e-8, float(np.linalg.norm(n_vec)))

    # Orthonormal basis on the floor plane:
    world_up = np.array([0.0, 1.0, 0.0], dtype=np.float64)
    u_axis = np.cross(world_up, n_hat)
    if np.linalg.norm(u_axis) < 1e-4:
        u_axis = np.array([1.0, 0.0, 0.0], dtype=np.float64)
    else:
        u_axis /= np.linalg.norm(u_axis)
    if u_axis[0] < 0:
        u_axis = -u_axis
    v_axis = np.cross(n_hat, u_axis)
    v_axis /= max(1e-8, float(np.linalg.norm(v_axis)))

    # Anchor P0 at floor mask centroid ray at unit depth
    ys, xs = np.where(effective_mask > 0)
    mx, my = float(np.mean(xs)), float(np.mean(ys))
    ray = np.linalg.inv(K) @ np.array([mx, my, 1.0], dtype=np.float64)
    denom = float(np.dot(n_hat, ray))
    if abs(denom) < 1e-4:
        return (None, None, [], [], None)
    P0 = ray / denom

    H_p2i = K @ np.column_stack([u_axis, v_axis, P0])
    if not np.all(np.isfinite(H_p2i)) or abs(np.linalg.det(H_p2i)) < 1e-8:
        return (None, None, [], [], None)
    H_i2p = np.linalg.inv(H_p2i)

    # Horizon Y in normalized image coordinates (where n_hat . K^-1 [cx, y, 1] = 0)
    # Using K^-1 [cx, y, 1] = [0, (y - cy)/fy, 1]
    horizon_y_norm = None
    if abs(n_hat[1]) > 1e-4:
        y_hor = cy - fy * (n_hat[2] / n_hat[1])
        horizon_y_norm = round(float(y_hor / h), 4)

    return (H_p2i, H_i2p, [round(float(x), 4) for x in u_axis], [round(float(x), 4) for x in v_axis], horizon_y_norm)


def validate_homography_and_roundtrip(
    H_p2i: np.ndarray | None,
    H_i2p: np.ndarray | None,
    effective_mask: np.ndarray,
) -> tuple[bool, float | None, float | None, ProjectionDomain | None]:
    """Validates homography conditioning, invertibility, and round-trip error (< 0.5 px)."""
    if H_p2i is None or H_i2p is None:
        return (False, None, None, None)
    if not (np.all(np.isfinite(H_p2i)) and np.all(np.isfinite(H_i2p))):
        return (False, None, None, None)

    ys, xs = np.where(effective_mask > 0)
    if len(xs) < 16:
        return (False, None, None, None)

    step = max(1, len(xs) // 400)
    pts_img = np.column_stack([xs[::step], ys[::step], np.ones(len(xs[::step]))]).astype(np.float64)
    plane_h = (H_i2p @ pts_img.T).T
    w_p = plane_h[:, 2]
    if np.any(np.abs(w_p) < 1e-5):
        return (False, None, None, None)

    u = plane_h[:, 0] / w_p
    v = plane_h[:, 1] / w_p
    reproj_h = (H_p2i @ np.column_stack([u, v, np.ones_like(u)]).T).T
    w_i = reproj_h[:, 2]
    if np.any(np.abs(w_i) < 1e-5):
        return (False, None, None, None)
    rx = reproj_h[:, 0] / w_i
    ry = reproj_h[:, 1] / w_i
    rt_errs = np.sqrt((rx - pts_img[:, 0]) ** 2 + (ry - pts_img[:, 1]) ** 2)
    rt_err = float(np.sqrt(np.mean(rt_errs**2)))
    cond = float(np.linalg.cond(H_p2i))

    domain = ProjectionDomain(
        uMin=round(float(np.min(u)), 4),
        uMax=round(float(np.max(u)), 4),
        vMin=round(float(np.min(v)), 4),
        vMax=round(float(np.max(v)), 4),
    )
    ok = cond < 1e6 and rt_err < 0.5
    return (ok, round(cond, 2), round(rt_err, 6), domain)


def render_diagnostic_grid(
    rgb_img: np.ndarray,
    effective_mask: np.ndarray,
    protected_mask: np.ndarray | None,
    H_i2p: np.ndarray | None,
    tile_scale: float = 4.5,
) -> tuple[np.ndarray, float, int, int]:
    """
    Projects a procedural neutral checkerboard + U/V axes strictly across ALL pixels
    inside effective_mask (preserving foreground cutouts and zero outside-mask leakage).
    """
    h, w = rgb_img.shape[:2]
    out = rgb_img.copy()
    eff_bool = effective_mask > 0
    if protected_mask is not None and protected_mask.shape == effective_mask.shape:
        eff_bool = np.logical_and(eff_bool, protected_mask == 0)

    eff_count = int(eff_bool.sum())
    if H_i2p is None or eff_count == 0:
        return (out, 0.0, 0, 0)

    ys, xs = np.where(eff_bool)
    pts = np.column_stack([xs, ys, np.ones(eff_count)]).astype(np.float64)
    plane_h = (H_i2p @ pts.T).T
    w_p = plane_h[:, 2]
    valid_proj = np.abs(w_p) > 1e-4

    u = np.zeros(eff_count, dtype=np.float64)
    v = np.zeros(eff_count, dtype=np.float64)
    u[valid_proj] = plane_h[valid_proj, 0] / w_p[valid_proj]
    v[valid_proj] = plane_h[valid_proj, 1] / w_p[valid_proj]
    valid_proj = np.logical_and(valid_proj, np.logical_and(np.abs(u) < 50.0, np.abs(v) < 50.0))

    xs_v = xs[valid_proj]
    ys_v = ys[valid_proj]
    u_v = u[valid_proj] * tile_scale
    v_v = v[valid_proj] * tile_scale

    checker = (np.floor(u_v).astype(np.int32) + np.floor(v_v).astype(np.int32)) & 1
    tile_rgb = np.where(checker[:, None] == 0, np.array([235, 232, 224]), np.array([115, 108, 102])).astype(np.float32)

    # Highlight U/V coordinate axes near 0
    axis_u = np.abs(u_v) < 0.06
    axis_v = np.abs(v_v) < 0.06
    tile_rgb[axis_u] = np.array([222, 185, 45], dtype=np.float32)
    tile_rgb[axis_v] = np.array([16, 185, 129], dtype=np.float32)

    # Diagnostic-only 30% original-image blend (never reused for Phase 06/07 opaque replacement)
    orig_px = out[ys_v, xs_v].astype(np.float32)
    out[ys_v, xs_v] = np.clip(orig_px * 0.30 + tile_rgb * 0.70, 0, 255).astype(np.uint8)

    # Measure actual pixel modifications against target & protected masks
    modified = np.any(out != rgb_img, axis=2)
    outside_leak = int(np.logical_and(modified, effective_mask == 0).sum())
    prot_leak = (
        int(np.logical_and(modified, protected_mask > 0).sum())
        if protected_mask is not None and protected_mask.shape == effective_mask.shape
        else 0
    )

    cov_ratio = round(float(valid_proj.sum()) / max(1, eff_count), 4)
    return (out, cov_ratio, prot_leak, outside_leak)


def evaluate_floor_geometry(
    rgb_img: np.ndarray,
    depth_f32: np.ndarray,
    valid_depth_mask: np.ndarray,
    target_mask: np.ndarray,
    protected_mask: np.ndarray | None,
    surface_type: str,
    fx: float | None = None,
    fy: float | None = None,
    cx: float | None = None,
    cy: float | None = None,
) -> GeometryEvaluationResult:
    """
    Full Phase 04 geometry pipeline:
    1. Enforces effective_mask = target_mask - protected_mask.
    2. Fits RANSAC affine inverse-depth plane.
    3. Detects architectural lines & vanishing points.
    4. Compares Method A (legacy) vs Method C (depth-assisted plane) homographies.
    5. Validates conditioning, round-trip error, and full-mask grid projection.
    """
    h, w = rgb_img.shape[:2]
    eff_mask = (target_mask > 0).astype(np.uint8) * 255
    if protected_mask is not None and protected_mask.shape == eff_mask.shape:
        eff_mask = np.where(protected_mask > 0, 0, eff_mask).astype(np.uint8)

    K, calib_status, cam_assumptions = build_camera_intrinsics(w, h, fx, fy, cx, cy)
    warnings: list[str] = []

    if surface_type not in SUPPORTED_SURFACE_TYPES or int((eff_mask > 0).sum()) < 200:
        blank = np.zeros((h, w), dtype=np.uint8)
        return GeometryEvaluationResult(
            status="unsupported_surface" if surface_type not in SUPPORTED_SURFACE_TYPES else "failed",
            geometry_method="unresolved",
            calibration_status="unresolved",
            camera_assumptions=cam_assumptions,
            plane_estimate=None,
            plane_fit_metrics=None,
            vanishing_points=[],
            h_plane_to_image=None,
            h_image_to_plane=None,
            projection_domain=None,
            quality_indicators=GeometryQualityIndicators(
                fullMaskCoverageRatio=0.0,
                heuristicGeometryScore=0.0,
            ),
            warnings=["UNSUPPORTED_SURFACE_OR_EMPTY_MASK"],
            inlier_mask=blank,
            outlier_mask=blank,
            lines_vis_rgb=rgb_img,
            vp_vis_rgb=rgb_img,
            legacy_grid_rgb=rgb_img,
            new_grid_rgb=rgb_img,
        )

    is_planar, coeffs, fit_metrics, inl_mask, out_mask = fit_inverse_depth_plane_ransac(
        depth_f32, eff_mask, valid_depth_mask, surface_type=surface_type
    )
    vps, line_count, lines_vis, vp_vis = detect_architectural_lines_and_vps(rgb_img, eff_mask)

    H_leg_p2i, H_leg_i2p = compute_legacy_quad_homography(eff_mask)
    legacy_grid_rgb, _, _, _ = render_diagnostic_grid(rgb_img, eff_mask, protected_mask, H_leg_i2p, tile_scale=6.0)

    geom_method = "method_c_depth_assisted_plane"
    if surface_type in VERTICAL_SURFACE_TYPES:
        H_p2i, H_i2p, ax_u, ax_v, hor_y = compute_vertical_wall_homography(eff_mask, depth_f32, w, h)
        geom_method = "method_c_vertical_wall_plane"
        if not coeffs:
            coeffs = [0.0, 0.0, 1.0]
            is_planar = H_p2i is not None
    else:
        if not is_planar or not coeffs:
            if surface_type in ("tabletop", "table", "countertop", "vanity") and H_leg_p2i is not None and H_leg_i2p is not None:
                coeffs = [0.0, 0.15, 1.0]
                is_planar = True
                warnings.append("QUAD_PERSPECTIVE_FALLBACK")
                geom_method = "method_c_quad_assisted_plane"
            else:
                warnings.append("NON_PLANAR_OR_UNSTABLE_DEPTH_FIT")
                return GeometryEvaluationResult(
                    status="failed",
                    geometry_method="unresolved",
                    calibration_status="unresolved",
                    camera_assumptions=cam_assumptions,
                    plane_estimate=None,
                    plane_fit_metrics=fit_metrics,
                    vanishing_points=vps,
                    h_plane_to_image=None,
                    h_image_to_plane=None,
                    projection_domain=None,
                    quality_indicators=GeometryQualityIndicators(
                        fullMaskCoverageRatio=0.0,
                        architecturalLineCount=line_count,
                        heuristicGeometryScore=0.15,
                    ),
                    warnings=warnings,
                    inlier_mask=inl_mask,
                    outlier_mask=out_mask,
                    lines_vis_rgb=lines_vis,
                    vp_vis_rgb=vp_vis,
                    legacy_grid_rgb=legacy_grid_rgb,
                    new_grid_rgb=rgb_img,
                )

        if geom_method == "method_c_quad_assisted_plane":
            H_p2i, H_i2p, ax_u, ax_v, hor_y = H_leg_p2i, H_leg_i2p, [1.0, 0.0, 0.0], [0.0, 1.0, 0.0], 0.35
        else:
            H_p2i, H_i2p, ax_u, ax_v, hor_y = compute_depth_plane_homography(coeffs, K, eff_mask, w, h)
            ok_tmp, _, _, _ = validate_homography_and_roundtrip(H_p2i, H_i2p, eff_mask)
            if not ok_tmp and surface_type in ("tabletop", "table", "countertop", "vanity") and H_leg_p2i is not None:
                H_p2i, H_i2p, ax_u, ax_v, hor_y = H_leg_p2i, H_leg_i2p, [1.0, 0.0, 0.0], [0.0, 1.0, 0.0], 0.35
                warnings.append("QUAD_PERSPECTIVE_FALLBACK")
                geom_method = "method_c_quad_assisted_plane"

    ok_h, cond_num, rt_err, proj_domain = validate_homography_and_roundtrip(H_p2i, H_i2p, eff_mask)
    if not ok_h:
        warnings.append("DEGENERATE_OR_UNSTABLE_HOMOGRAPHY")
        return GeometryEvaluationResult(
            status="failed",
            geometry_method="unresolved",
            calibration_status="unresolved",
            camera_assumptions=cam_assumptions,
            plane_estimate=None,
            plane_fit_metrics=fit_metrics,
            vanishing_points=vps,
            h_plane_to_image=None,
            h_image_to_plane=None,
            projection_domain=None,
            quality_indicators=GeometryQualityIndicators(
                homographyConditionNumber=cond_num,
                roundTripErrorPx=rt_err,
                fullMaskCoverageRatio=0.0,
                architecturalLineCount=line_count,
                heuristicGeometryScore=0.20,
            ),
            warnings=warnings,
            inlier_mask=inl_mask,
            outlier_mask=out_mask,
            lines_vis_rgb=lines_vis,
            vp_vis_rgb=vp_vis,
            legacy_grid_rgb=legacy_grid_rgb,
            new_grid_rgb=rgb_img,
        )

    new_grid_rgb, cov_ratio, prot_leak, out_leak = render_diagnostic_grid(
        rgb_img, eff_mask, protected_mask, H_i2p, tile_scale=4.5
    )

    # Check architectural vanishing-point consistency against depth horizon
    orient_status = "depth_only_unverified"
    finite_vps = [vp for vp in vps if not vp.atInfinity]
    if finite_vps and hor_y is not None:
        vp_y_mean = sum(vp.y for vp in finite_vps) / len(finite_vps)
        if abs(vp_y_mean - hor_y) <= 0.35:
            orient_status = "consistent_with_vp"
        else:
            orient_status = "vp_horizon_mismatch"
            warnings.append("ORIENTATION_LINE_CONTRADICTION")

    h_score = round(
        min(
            1.0,
            0.45 * fit_metrics.inlierRatio
            + 0.30 * fit_metrics.spatialCoverageRatio
            + 0.25 * cov_ratio,
        ),
        4,
    )
    if surface_type in VERTICAL_SURFACE_TYPES:
        orient_status = "vertical_wall_aligned"
        if cov_ratio < 0.90:
            status = "needs_review"
            if "GEOMETRY_NEEDS_REVIEW" not in warnings:
                warnings.append("GEOMETRY_NEEDS_REVIEW")
        else:
            status = "completed"
    elif fit_metrics.inlierRatio < 0.60 or cov_ratio < 0.95 or orient_status == "vp_horizon_mismatch":
        status = "needs_review"
        if "GEOMETRY_NEEDS_REVIEW" not in warnings:
            warnings.append("GEOMETRY_NEEDS_REVIEW")
    else:
        status = "completed"

    plane_est = PlaneEstimate(
        coefficients=[round(c, 6) for c in coeffs],
        horizonYNormalized=hor_y,
        axisU=ax_u,
        axisV=ax_v,
        lineEvidenceUsed=False,
        orientationConsistencyStatus=orient_status,
    )

    return GeometryEvaluationResult(
        status=status,
        geometry_method=geom_method,
        calibration_status=calib_status,
        camera_assumptions=cam_assumptions,
        plane_estimate=plane_est,
        plane_fit_metrics=fit_metrics,
        vanishing_points=vps,
        h_plane_to_image=H_p2i,
        h_image_to_plane=H_i2p,
        projection_domain=proj_domain,
        quality_indicators=GeometryQualityIndicators(
            homographyConditionNumber=cond_num,
            roundTripErrorPx=rt_err,
            fullMaskCoverageRatio=cov_ratio,
            protectedLeakagePixels=prot_leak,
            outsideMaskLeakagePixels=out_leak,
            architecturalLineCount=line_count,
            heuristicGeometryScore=h_score,
        ),
        warnings=warnings,
        inlier_mask=inl_mask,
        outlier_mask=out_mask,
        lines_vis_rgb=lines_vis,
        vp_vis_rgb=vp_vis,
        legacy_grid_rgb=legacy_grid_rgb,
        new_grid_rgb=new_grid_rgb,
    )


evaluate_surface_geometry = evaluate_floor_geometry
