"""
Phase 07 Material-Independent Diffuse Illumination Estimator.
Fits a smooth 6-DOF 2D quadratic surface via Huber-IRLS robust regression
over linear floor luminance so high-frequency marble veins, mineral blobs,
and slab joints are mathematically excluded from the illumination field.
"""

from __future__ import annotations

from dataclasses import dataclass
import numpy as np

from app.services.lighting.color_pipeline import srgb_to_linear


@dataclass
class IlluminationEstimate:
    diffuse_map_rgb: np.ndarray  # (H, W, 3) float32, centered near 1.0
    light_direction_xy: tuple[float, float]
    confidence: float
    method: str
    warnings: list[str]


def estimate_diffuse_illumination(
    original_rgb: np.ndarray,
    effective_mask: np.ndarray,
    illumination_strength: float = 0.85,
) -> IlluminationEstimate:
    """
    Estimates broad, material-independent diffuse illumination L_diffuse(x, y)
    using a low-frequency 6-parameter quadratic field fit with Huber IRLS.
    """
    h, w = original_rgb.shape[:2]
    mask_b = effective_mask > 0
    warnings: list[str] = []

    if int(mask_b.sum()) < 256:
        warnings.append("INSUFFICIENT_FLOOR_FOR_ILLUMINATION_FIT")
        return IlluminationEstimate(
            diffuse_map_rgb=np.ones((h, w, 3), dtype=np.float32),
            light_direction_xy=(0.0, -1.0),
            confidence=0.25,
            method="neutral_fallback",
            warnings=warnings,
        )

    lin_rgb = srgb_to_linear(original_rgb)
    lum = 0.2126 * lin_rgb[:, :, 0] + 0.7152 * lin_rgb[:, :, 1] + 0.0722 * lin_rgb[:, :, 2]

    ys, xs = np.where(mask_b)
    step = max(1, len(xs) // 4000)
    xs_s = xs[::step]
    ys_s = ys[::step]
    xn = (xs_s.astype(np.float64) - w / 2.0) / max(1.0, w / 2.0)
    yn = (ys_s.astype(np.float64) - h / 2.0) / max(1.0, h / 2.0)
    y_obs = lum[ys_s, xs_s].astype(np.float64)

    # 6-DOF 2D quadratic design matrix: [1, x, y, x^2, x*y, y^2]
    A = np.column_stack([np.ones_like(xn), xn, yn, xn * xn, xn * yn, yn * yn])
    weights = np.ones(len(y_obs), dtype=np.float64)
    coeffs = np.array([float(np.median(y_obs)), 0.0, 0.0, 0.0, 0.0, 0.0], dtype=np.float64)

    for _ in range(5):
        W_sqrt = np.sqrt(weights)[:, None]
        Aw = A * W_sqrt
        bw = y_obs * np.sqrt(weights)
        coeffs, _, _, _ = np.linalg.lstsq(Aw, bw, rcond=None)
        res = y_obs - (A @ coeffs)
        mad = max(1e-3, float(np.median(np.abs(res))) * 1.4826)
        delta = 1.345 * mad
        abs_r = np.abs(res)
        weights = np.where(abs_r <= delta, 1.0, delta / np.maximum(1e-6, abs_r))

    # Evaluate smooth quadratic field across full image
    grid_x = (np.arange(w, dtype=np.float64) - w / 2.0) / max(1.0, w / 2.0)
    grid_y = (np.arange(h, dtype=np.float64) - h / 2.0) / max(1.0, h / 2.0)
    gx, gy = np.meshgrid(grid_x, grid_y)
    field = (
        coeffs[0]
        + coeffs[1] * gx
        + coeffs[2] * gy
        + coeffs[3] * (gx * gx)
        + coeffs[4] * (gx * gy)
        + coeffs[5] * (gy * gy)
    )

    floor_vals = field[mask_b]
    med_floor = max(0.05, float(np.median(floor_vals)))
    rel_field = field / med_floor

    # Low-frequency directional cast-shadow residual (broad shadows only, never high-freq veins)
    import cv2

    raw_ratio = np.where(mask_b, lum / np.maximum(1e-3, field), 1.0).astype(np.float32)
    k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
    broad_ratio = cv2.morphologyEx(raw_ratio, cv2.MORPH_CLOSE, k_close)
    sig = max(9.0, min(h, w) * 0.028)
    broad_ratio = cv2.GaussianBlur(broad_ratio, (0, 0), sig)
    broad_ratio = np.clip(broad_ratio, 0.72, 1.08)

    combined_field = rel_field * broad_ratio

    # Blend toward neutral 1.0 by illumination_strength and clamp to realistic architectural range
    strength = max(0.0, min(1.0, float(illumination_strength)))
    combined_field = 1.0 + strength * (combined_field - 1.0)
    rel_field = np.clip(combined_field, 0.62, 1.32).astype(np.float32)

    # Subtle ambient color temperature tint from upper non-floor architectural context
    upper_mask = ~mask_b
    upper_h = max(1, int(h * 0.45))
    upper_slice = lin_rgb[:upper_h, :, :][upper_mask[:upper_h, :]]
    tint = np.array([1.0, 1.0, 1.0], dtype=np.float32)
    if len(upper_slice) > 256:
        mean_rgb = np.mean(upper_slice, axis=0)
        mean_l = max(1e-4, float(np.mean(mean_rgb)))
        raw_tint = mean_rgb / mean_l
        # Very gentle 15% tint clamped to [0.95, 1.05] to preserve stone undertone
        tint = np.clip(1.0 + 0.15 * (raw_tint - 1.0), 0.95, 1.05).astype(np.float32)

    diffuse_rgb = rel_field[:, :, None] * tint[None, None, :]
    diffuse_rgb = np.clip(diffuse_rgb, 0.75, 1.22).astype(np.float32)

    # Light direction vector from linear gradient (c1, c2)
    grad_norm = max(1e-4, float(np.hypot(coeffs[1], coeffs[2])))
    dir_xy = (round(float(coeffs[1] / grad_norm), 4), round(float(coeffs[2] / grad_norm), 4))
    r2_proxy = max(0.2, min(0.95, 1.0 - float(np.var(y_obs - (A @ coeffs)) / max(1e-5, np.var(y_obs) + 1e-4))))

    return IlluminationEstimate(
        diffuse_map_rgb=diffuse_rgb,
        light_direction_xy=dir_xy,
        confidence=round(r2_proxy, 4),
        method="robust_quadratic_plane_fit",
        warnings=warnings,
    )
