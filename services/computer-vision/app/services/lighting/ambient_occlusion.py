"""
Phase 07 Restrained Ambient Occlusion Approximation.
Computes a smooth 2D boundary-distance occlusion factor near wall-floor junctions
and architectural recesses strictly inside effective_mask.
(Explicitly documented as a 2D geometric approximation, not ray-traced AO.)
"""

from __future__ import annotations

import cv2
import numpy as np


def estimate_ambient_occlusion(
    target_mask: np.ndarray,
    effective_mask: np.ndarray,
    protected_mask: np.ndarray | None,
    ao_strength: float = 0.35,
) -> np.ndarray:
    """Returns float32 AO multiplier Q in [0.68, 1.0] of shape (H, W)."""
    h, w = effective_mask.shape[:2]
    if ao_strength <= 0.0:
        return np.ones((h, w), dtype=np.float32)

    eff_b = effective_mask > 0
    # Wall/architecture boundary = pixels outside target_mask AND outside protected_mask
    arch_wall = target_mask == 0
    if protected_mask is not None and protected_mask.shape == target_mask.shape:
        arch_wall = np.logical_and(arch_wall, protected_mask == 0)

    if not np.any(arch_wall):
        return np.ones((h, w), dtype=np.float32)

    inv_wall = np.where(arch_wall, 0, 255).astype(np.uint8)
    dist = cv2.distanceTransform(inv_wall, cv2.DIST_L2, 5).astype(np.float32)

    sigma = max(8.0, h * 0.032)
    occ = np.exp(-0.5 * (dist / sigma) ** 2)
    max_dark = min(0.30, max(0.0, float(ao_strength)) * 0.60)
    q_map = 1.0 - max_dark * occ
    q_map = np.where(eff_b, q_map, 1.0)
    return np.clip(q_map, 0.68, 1.0).astype(np.float32)
