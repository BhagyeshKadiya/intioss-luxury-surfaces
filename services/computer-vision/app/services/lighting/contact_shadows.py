"""
Phase 07 Contact Shadow Generator.
Generates subtle, physically plausible contact shadows strictly inside
effective_mask around genuine floor-contacting bottom edges of protected
foreground objects (never modifying protected_mask pixels).
"""

from __future__ import annotations

import cv2
import numpy as np


def estimate_contact_shadows(
    effective_mask: np.ndarray,
    protected_mask: np.ndarray | None,
    shadow_strength: float = 0.55,
    light_direction_xy: tuple[float, float] = (0.0, -1.0),
) -> np.ndarray:
    """
    Returns float32 contact-shadow multiplier C in [0.42, 1.0] of shape (H, W).
    Values == 1.0 everywhere outside effective_mask.
    """
    h, w = effective_mask.shape[:2]
    if (
        protected_mask is None
        or protected_mask.shape != effective_mask.shape
        or shadow_strength <= 0.0
        or int((protected_mask > 0).sum()) == 0
    ):
        return np.ones((h, w), dtype=np.float32)

    eff_u8 = (effective_mask > 0).astype(np.uint8)
    prot_u8 = (protected_mask > 0).astype(np.uint8)

    # Identify genuine floor-contacting bottom edges: protected pixels whose downward
    # neighbor (within 2px) is visible floor!
    shift_up_1 = np.zeros_like(eff_u8)
    shift_up_1[:-1, :] = eff_u8[1:, :]
    shift_up_2 = np.zeros_like(eff_u8)
    shift_up_2[:-2, :] = eff_u8[2:, :]
    contact_edge = (prot_u8 > 0) & ((shift_up_1 > 0) | (shift_up_2 > 0))

    if not np.any(contact_edge):
        return np.ones((h, w), dtype=np.float32)

    # Distance transform from floor-contact edges (0 at contact, increasing away)
    inv_contact = np.where(contact_edge, 0, 255).astype(np.uint8)
    dist = cv2.distanceTransform(inv_contact, cv2.DIST_L2, 5).astype(np.float32)

    # Two-tier contact shadow: crisp tight umbra at base + soft penumbra falloff
    sigma_tight = max(2.0, h * 0.0045)
    sigma_soft = max(6.0, h * 0.022)
    falloff_tight = np.exp(-0.5 * (dist / sigma_tight) ** 2)
    falloff_soft = np.exp(-0.5 * (dist / sigma_soft) ** 2)
    falloff = 0.55 * falloff_tight + 0.45 * falloff_soft

    max_dark = min(0.58, max(0.0, float(shadow_strength)) * 0.72)
    c_map = 1.0 - max_dark * falloff
    c_map = np.where(eff_u8 > 0, c_map, 1.0)
    return np.clip(c_map, 0.42, 1.0).astype(np.float32)
