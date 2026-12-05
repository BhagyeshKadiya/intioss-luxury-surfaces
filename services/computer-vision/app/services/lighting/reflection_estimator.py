"""
Phase 07 Conservative Specular Reflection Approximation.
Extracts broad architectural highlight evidence from upper non-floor regions
(windows/openings) and projects a blurred Fresnel-weighted specular sheen onto
polished floors — NEVER copying original floor pixels or old marble veins.
"""

from __future__ import annotations

import cv2
import numpy as np

from app.services.lighting.color_pipeline import srgb_to_linear
from app.services.lighting.finish_profiles import FinishProfile


def estimate_specular_reflection(
    original_rgb: np.ndarray,
    effective_mask: np.ndarray,
    finish: FinishProfile,
    has_baked_glare: bool = False,
) -> tuple[np.ndarray, float, str]:
    """
    Returns (specular_linear_rgb (H,W,3), confidence, reflection_method).
    """
    h, w = original_rgb.shape[:2]
    if not finish.reflection_enabled or finish.specular_strength <= 0.0:
        return (np.zeros((h, w, 3), dtype=np.float32), 0.0, "disabled_by_finish")

    eff_b = effective_mask > 0
    if not np.any(eff_b):
        return (np.zeros((h, w, 3), dtype=np.float32), 0.0, "empty_mask")

    ys, _ = np.where(eff_b)
    horizon_y = max(16, int(np.percentile(ys, 2)))

    # Extract only bright architectural openings/windows strictly ABOVE the floor horizon
    lin_rgb = srgb_to_linear(original_rgb)
    lum = 0.2126 * lin_rgb[:, :, 0] + 0.7152 * lin_rgb[:, :, 1] + 0.0722 * lin_rgb[:, :, 2]
    upper_region = np.zeros((h, w), dtype=bool)
    upper_region[:horizon_y, :] = True
    upper_bright = np.where(upper_region & (lum > 0.58), lin_rgb.mean(axis=2), 0.0).astype(np.float32)

    if float(np.max(upper_bright)) < 0.1:
        return (np.zeros((h, w, 3), dtype=np.float32), 0.2, "no_bright_opening_evidence")

    # Project upper bright light evidence symmetrically below horizon_y with broad blur
    refl = np.zeros((h, w), dtype=np.float32)
    src_band = upper_bright[:horizon_y, :]
    flipped = np.flipud(src_band)
    copy_h = min(h - horizon_y, flipped.shape[0])
    if copy_h > 0:
        refl[horizon_y : horizon_y + copy_h, :] = flipped[:copy_h, :]

    # Roughness/spread-controlled Gaussian blur (never sharp raw mirror of room)
    k_rad = max(15, int(round(min(h, w) * (0.04 + 0.10 * finish.highlight_spread))))
    if k_rad % 2 == 0:
        k_rad += 1
    refl = cv2.GaussianBlur(refl, (k_rad, k_rad), k_rad * 0.35)

    # Grazing-angle Fresnel-like attenuation: stronger near horizon, softer in near foreground
    y_norm = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    fresnel = np.clip(1.0 - 0.65 * np.maximum(0.0, y_norm - horizon_y / float(h)), 0.2, 1.0)

    strength = finish.specular_strength * (0.30 if has_baked_glare else 1.0)
    spec_scalar = np.where(eff_b, refl * fresnel * strength, 0.0)
    spec_rgb = np.repeat(spec_scalar[:, :, None], 3, axis=2).astype(np.float32)
    return (np.clip(spec_rgb, 0.0, 0.22), 0.65, "horizon_projected_blurred_specular")
