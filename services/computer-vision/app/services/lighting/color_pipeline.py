"""
Phase 07 Linear-Light Color Science Pipeline.
Implements exact IEC 61966-2-1 sRGB <-> Linear RGB conversions and
linear-light material lighting compositing without global room grading.
"""

from __future__ import annotations

import numpy as np


def srgb_to_linear(srgb_u8: np.ndarray) -> np.ndarray:
    """Converts uint8 sRGB [0..255] to float32 linear RGB [0..1]."""
    x = np.clip(srgb_u8.astype(np.float32) / 255.0, 0.0, 1.0)
    return np.where(x <= 0.04045, x / 12.92, np.power((x + 0.055) / 1.055, 2.4)).astype(np.float32)


def linear_to_srgb(linear_f32: np.ndarray) -> np.ndarray:
    """Converts float32 linear RGB [0..1] back to uint8 sRGB [0..255] with finite guard."""
    x = np.nan_to_num(linear_f32, nan=0.0, posinf=1.0, neginf=0.0)
    x = np.clip(x, 0.0, 1.0)
    srgb = np.where(
        x <= 0.0031308,
        x * 12.92,
        1.055 * np.power(np.maximum(x, 1e-8), 1.0 / 2.4) - 0.055,
    )
    return np.clip(np.round(srgb * 255.0), 0, 255).astype(np.uint8)


def compose_lit_material_linear(
    stone_srgb_u8: np.ndarray,
    L_diffuse: np.ndarray,
    C_contact: np.ndarray,
    Q_ao: np.ndarray,
    S_specular: np.ndarray,
    effective_mask: np.ndarray,
) -> tuple[np.ndarray, float]:
    """
    Applies R_lit = A_new * L_diffuse * C_contact * Q_ao + S_specular in linear light
    strictly on pixels inside effective_mask.
    Returns (lit_stone_srgb_u8, clipped_pixel_ratio).
    """
    out = stone_srgb_u8.copy()
    mask_b = effective_mask > 0
    if not np.any(mask_b):
        return (out, 0.0)

    a_lin = srgb_to_linear(stone_srgb_u8[mask_b])
    l_val = L_diffuse[mask_b]
    if l_val.ndim == 1:
        l_val = l_val[:, None]
    c_val = C_contact[mask_b][:, None]
    q_val = Q_ao[mask_b][:, None]
    s_val = S_specular[mask_b]
    if s_val.ndim == 1:
        s_val = s_val[:, None]

    r_lin = a_lin * l_val * c_val * q_val + s_val
    # Soft highlight roll-off above 0.92 to avoid harsh digital clipping
    over = np.maximum(0.0, r_lin - 0.92)
    r_lin = np.where(r_lin > 0.92, 0.92 + over / (1.0 + 3.5 * over), r_lin)

    clipped = float(np.mean(np.any(r_lin >= 0.999, axis=1)))
    out[mask_b] = linear_to_srgb(r_lin)
    return (out, round(clipped, 4))
