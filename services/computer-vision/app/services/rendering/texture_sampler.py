"""
Phase 06 Vectorized Real Stone Texture Sampler.
Supports nearest, bilinear, bicubic, and 2-level Gaussian mipmap prefiltered
sampling to prevent aliasing/moiré on distant perspective floor regions.
Chunks cv2.remap into <=16384-pixel strips to stay safely below OpenCV's SHRT_MAX limit.
"""

from __future__ import annotations

import cv2
import numpy as np

_CHUNK_SIZE = 16384


def _remap_chunked(
    src: np.ndarray,
    map_x: np.ndarray,
    map_y: np.ndarray,
    interp: int,
) -> np.ndarray:
    n = len(map_x)
    out = np.empty((n, 3), dtype=np.uint8)
    for start in range(0, n, _CHUNK_SIZE):
        end = min(n, start + _CHUNK_SIZE)
        mx = map_x[start:end].reshape(1, end - start).astype(np.float32)
        my = map_y[start:end].reshape(1, end - start).astype(np.float32)
        sampled = cv2.remap(src, mx, my, interpolation=interp, borderMode=cv2.BORDER_REPLICATE)
        out[start:end] = sampled.reshape(end - start, 3)
    return out


def sample_stone_texture(
    prepared_rgb: np.ndarray,
    map_x: np.ndarray,
    map_y: np.ndarray,
    sampling_mode: str = "bicubic_mip",
    joint_mask: np.ndarray | None = None,
) -> np.ndarray:
    """
    Samples prepared_rgb at vectorized 1D coordinate arrays (map_x, map_y)
    of length N. Returns (N, 3) uint8 RGB array.
    """
    n = len(map_x)
    if n == 0:
        return np.zeros((0, 3), dtype=np.uint8)

    if sampling_mode == "nearest":
        out = _remap_chunked(prepared_rgb, map_x, map_y, cv2.INTER_NEAREST)
    elif sampling_mode == "bilinear":
        out = _remap_chunked(prepared_rgb, map_x, map_y, cv2.INTER_LINEAR)
    elif sampling_mode == "bicubic":
        out = _remap_chunked(prepared_rgb, map_x, map_y, cv2.INTER_CUBIC)
    else:
        full_samp = _remap_chunked(prepared_rgb, map_x, map_y, cv2.INTER_CUBIC)
        h, w = prepared_rgb.shape[:2]
        if h >= 128 and w >= 128:
            blurred = cv2.GaussianBlur(prepared_rgb, (5, 5), 1.0)
            mip1 = cv2.resize(
                blurred, (max(32, w // 2), max(32, h // 2)), interpolation=cv2.INTER_AREA
            )
            mip_samp = _remap_chunked(mip1, map_x * 0.5, map_y * 0.5, cv2.INTER_LINEAR)
            out = np.clip(
                full_samp.astype(np.float32) * 0.80 + mip_samp.astype(np.float32) * 0.20,
                0,
                255,
            ).astype(np.uint8)
        else:
            out = full_samp

    if joint_mask is not None and np.any(joint_mask):
        out[joint_mask] = np.clip(out[joint_mask].astype(np.int16) - 18, 0, 255).astype(np.uint8)
    return out
