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

    # Extract bright architectural openings/windows strictly ABOVE the floor horizon (preserving subtle tint)
    lin_rgb = srgb_to_linear(original_rgb)
    lum = 0.2126 * lin_rgb[:, :, 0] + 0.7152 * lin_rgb[:, :, 1] + 0.0722 * lin_rgb[:, :, 2]
    upper_region = np.zeros((h, w), dtype=bool)
    upper_region[:horizon_y, :] = True
    bright_mask = upper_region & (lum > 0.55)
    if not np.any(bright_mask):
        return (np.zeros((h, w, 3), dtype=np.float32), 0.2, "no_bright_opening_evidence")

    upper_bright_rgb = np.where(bright_mask[:, :, None], lin_rgb, 0.0).astype(np.float32)

    # Project upper bright light evidence below horizon_y with perspective blur
    refl = np.zeros((h, w, 3), dtype=np.float32)
    src_band = upper_bright_rgb[:horizon_y, :, :]
    flipped = np.flipud(src_band)
    copy_h = min(h - horizon_y, flipped.shape[0])
    if copy_h > 0:
        refl[horizon_y : horizon_y + copy_h, :, :] = flipped[:copy_h, :, :]

    k_rad = max(15, int(round(min(h, w) * (0.04 + 0.10 * finish.highlight_spread))))
    if k_rad % 2 == 0:
        k_rad += 1
    refl = cv2.GaussianBlur(refl, (k_rad, k_rad), k_rad * 0.35)

    # Schlick Fresnel approximation: grazing angles near horizon reflect stronger than steep foreground
    y_norm = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    hor_norm = horizon_y / float(max(1, h))
    cos_theta = np.clip((y_norm - hor_norm) / max(1e-3, 1.0 - hor_norm), 0.0, 1.0)
    f0 = 0.04
    fresnel = f0 + (1.0 - f0) * np.power(1.0 - cos_theta, 3.0)
    fresnel = np.clip(fresnel, 0.18, 1.0)[:, :, None]

    strength = finish.specular_strength * (0.30 if has_baked_glare else 1.0)
    spec_rgb = np.where(eff_b[:, :, None], refl * fresnel * strength, 0.0).astype(np.float32)
    return (np.clip(spec_rgb, 0.0, 0.24), 0.72, "schlick_fresnel_horizon_specular")
