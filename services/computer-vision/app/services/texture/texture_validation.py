"""
Phase 05 Texture Quality & Material Fidelity Validation.
Checks opaque alpha integrity, background/stand exclusion, usable resolution,
and geometrically aligned color-histogram + vein-structure preservation.
"""

from __future__ import annotations

import cv2
import numpy as np

from app.schemas.texture import TextureValidationReport


def compute_material_fidelity(
    source_crop_rgb: np.ndarray,
    prepared_rgb: np.ndarray,
) -> tuple[float, float]:
    """
    Compares geometrically aligned source interior vs prepared texture via:
    1. 3-channel RGB histogram correlation (verifies no unintended recoloring).
    2. Local structural luminance SSIM-like correlation on resized patches.
    """
    th, tw = 256, 256
    src_r = cv2.resize(source_crop_rgb, (tw, th), interpolation=cv2.INTER_AREA)
    prep_r = cv2.resize(prepared_rgb, (tw, th), interpolation=cv2.INTER_AREA)

    corrs = []
    for ch in range(3):
        h1 = cv2.calcHist([src_r], [ch], None, [64], [0, 256])
        h2 = cv2.calcHist([prep_r], [ch], None, [64], [0, 256])
        cv2.normalize(h1, h1)
        cv2.normalize(h2, h2)
        corrs.append(float(cv2.compareHist(h1, h2, cv2.HISTCMP_CORREL)))
    hist_corr = round(max(-1.0, min(1.0, sum(corrs) / 3.0)), 4)

    g1 = cv2.cvtColor(src_r, cv2.COLOR_RGB2GRAY).astype(np.float64)
    g2 = cv2.cvtColor(prep_r, cv2.COLOR_RGB2GRAY).astype(np.float64)
    mu1, mu2 = g1.mean(), g2.mean()
    s1, s2 = g1.var(), g2.var()
    cov = float(np.mean((g1 - mu1) * (g2 - mu2)))
    c1, c2 = 6.5025, 58.5225
    ssim = ((2 * mu1 * mu2 + c1) * (2 * cov + c2)) / ((mu1**2 + mu2**2 + c1) * (s1 + s2 + c2))
    return (hist_corr, round(float(max(-1.0, min(1.0, ssim))), 4))


def validate_prepared_texture(
    texture_id: str,
    source_asset_type: str,
    slab_conf: float,
    boundary_rel: float,
    corners_valid: bool,
    has_alpha: bool,
    slab_mask: np.ndarray,
    stand_bg_mask: np.ndarray,
    source_crop_rgb: np.ndarray,
    prepared_rgb: np.ndarray,
) -> TextureValidationReport:
    warnings: list[str] = []
    rejections: list[str] = []

    ph, pw = prepared_rgb.shape[:2]
    usable_ok = pw >= 256 and ph >= 256
    if not usable_ok:
        rejections.append("INSUFFICIENT_USABLE_RESOLUTION")

    if not corners_valid:
        rejections.append("INVALID_SLAB_CORNERS")

    if has_alpha:
        warnings.append("SOURCE_HAD_TRANSPARENCY_ALPHA")

    # Background / stand overlap against final slab mask
    slab_bool = slab_mask > 0
    bg_overlap = int(np.logical_and(slab_bool, stand_bg_mask > 0).sum())
    bg_leak_ratio = round(bg_overlap / max(1, int(slab_bool.sum())), 4)
    stand_excluded = bg_leak_ratio <= 0.01

    hist_corr, ssim = compute_material_fidelity(source_crop_rgb, prepared_rgb)
    if hist_corr < 0.70:
        warnings.append("COLOR_HISTOGRAM_SHIFT_DETECTED")

    if rejections or source_asset_type in ("installed_architectural_photograph", "unsupported_asset"):
        status = "rejected"
    elif warnings or boundary_rel < 0.75 or slab_conf < 0.35:
        status = "needs_review"
    else:
        status = "accepted"

    return TextureValidationReport(
        textureId=texture_id,
        materialValidationStatus=status,  # type: ignore[arg-type]
        sourceAssetType=source_asset_type,
        slabDetectionConfidence=round(slab_conf, 4),
        boundaryReliability=round(boundary_rel, 4),
        cornersValid=corners_valid,
        backgroundLeakageRatio=bg_leak_ratio,
        standExclusionVerified=stand_excluded,
        alphaOpaqueVerified=not has_alpha,
        usableWidth=pw,
        usableHeight=ph,
        colorHistogramCorrelation=hist_corr,
        veinStructureSsim=ssim,
        warnings=warnings,
        rejectionReasons=rejections,
    )
