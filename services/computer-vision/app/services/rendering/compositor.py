"""
Phase 06 Opaque Material Compositor.
Enforces O = I * (1 - M) + R * M with:
- M == 1.0 for 100% of interior effective-mask pixels (zero old vein/luminance bleed-through).
- Optional 1px morphological boundary antialiasing strictly inside effective_mask
  and never encroaching on protected_mask.
- Retains hard-mask diagnostic output for independent leakage verification.
"""

from __future__ import annotations

import cv2
import numpy as np


def composite_opaque_material(
    original_rgb: np.ndarray,
    warped_stone_rgb: np.ndarray,
    valid_render_mask: np.ndarray,
    protected_mask: np.ndarray | None = None,
) -> tuple[np.ndarray, np.ndarray]:
    """
    Performs opaque replacement in sRGB uint8 space:
    - Returns (final_aa_rgb, hard_mask_rgb).
    - Unselected pixels are byte-for-byte identical to original_rgb.
    """
    hard_bool = valid_render_mask > 0
    if protected_mask is not None and protected_mask.shape == valid_render_mask.shape:
        hard_bool = np.logical_and(hard_bool, protected_mask == 0)

    hard_out = original_rgb.copy()
    hard_out[hard_bool] = warped_stone_rgb[hard_bool]

    # Controlled 1px boundary antialiasing strictly on outer edge of hard_bool
    mask_u8 = hard_bool.astype(np.uint8) * 255
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    eroded = cv2.erode(mask_u8, k3, iterations=1) > 0
    edge_ring = np.logical_and(hard_bool, ~eroded)

    final_out = hard_out.copy()
    if np.any(edge_ring):
        orig_edge = original_rgb[edge_ring].astype(np.float32)
        stone_edge = warped_stone_rgb[edge_ring].astype(np.float32)
        # 75% new stone / 25% boundary pixel strictly along 1px perimeter
        final_out[edge_ring] = np.clip(orig_edge * 0.25 + stone_edge * 0.75, 0, 255).astype(np.uint8)

    return (final_out, hard_out)
