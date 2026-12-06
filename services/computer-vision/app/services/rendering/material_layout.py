"""
Phase 06 Deterministic Material Layout & Texture Coordinate Mapping.
Converts plane coordinates (u_plane, v_plane) into normalized/pixel texture
coordinates with scale, rotation, layout tiling, and explicit bookmatch control.
"""

from __future__ import annotations

import math
import numpy as np


def map_plane_to_texture_coords(
    u_plane: np.ndarray,
    v_plane: np.ndarray,
    tex_w: int,
    tex_h: int,
    slab_aspect: float = 1.6,
    scale_factor: float = 1.0,
    rotation_deg: float = 0.0,
    layout: str = "repeated_slab",
    bookmatch: str = "off",
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Maps plane-space coordinates (u_plane, v_plane) into source texture pixel
    coordinates (map_x, map_y) and optional subtle physical slab-joint mask.

    - Preserves slab_aspect (width/height) without stretching.
    - Bookmatch is strictly OFF by default (no accidental mirroring).
    - Rotation happens in plane space (never rotating the customer photograph).
    """
    eff_scale = max(0.2, min(5.0, float(scale_factor)))
    theta = math.radians(float(rotation_deg))
    cos_t = math.cos(theta)
    sin_t = math.sin(theta)

    # Rotate in plane space around origin (0, 0)
    ru = u_plane * cos_t - v_plane * sin_t
    rv = u_plane * sin_t + v_plane * cos_t

    # Convert plane units to slab tile units preserving physical slab aspect ratio
    # Base visual span: 1.8 plane units per slab width when scale_factor=1.0
    tile_w_plane = 1.8 * eff_scale
    tile_h_plane = tile_w_plane / max(0.25, min(4.0, float(slab_aspect)))

    tu = ru / tile_w_plane
    tv = rv / tile_h_plane

    if layout == "continuous":
        # Larger monolithic span preserving slab aspect ratio without stretching
        tu = tu * 0.50
        tv = tv * 0.50

    ix = np.floor(tu)
    iy = np.floor(tv)
    fu = tu - ix
    fv = tv - iy

    if bookmatch == "two_slab":
        flip_x = (np.abs(ix.astype(np.int64)) % 2) == 1
        fu = np.where(flip_x, 1.0 - fu, fu)
    elif bookmatch == "four_slab":
        flip_x = (np.abs(ix.astype(np.int64)) % 2) == 1
        flip_y = (np.abs(iy.astype(np.int64)) % 2) == 1
        fu = np.where(flip_x, 1.0 - fu, fu)
        fv = np.where(flip_y, 1.0 - fv, fv)

    # Subtle 1-pixel-equivalent physical joint indicator only for grid layout
    joint_mask = np.zeros_like(fu, dtype=bool)
    if layout == "grid":
        joint_mask = (fu < 0.004) | (fu > 0.996) | (fv < 0.004) | (fv > 0.996)

    map_x = np.clip(fu * max(1, tex_w - 1), 0.0, float(tex_w - 1)).astype(np.float32)
    map_y = np.clip(fv * max(1, tex_h - 1), 0.0, float(tex_h - 1)).astype(np.float32)
    return (map_x, map_y, joint_mask)
