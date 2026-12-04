"""
Phase 05/06 Texture Quality & Material Fidelity Validation.
Checks opaque alpha integrity, warped source-mask background exclusion,
local-window 11x11 Gaussian SSIM on geometrically corresponding regions,
and specular highlight / baked-in reflection flagging.
"""

from __future__ import annotations

import cv2
import numpy as np

from app.schemas.texture import TextureValidationReport


def _local_window_ssim(img1_gray: np.ndarray, img2_gray: np.ndarray, valid_mask: np.ndarray | None = None) -> float:
    """Computes standard 11x11 Gaussian-windowed SSIM (Wang et al. 2004) in [0..255] luminance."""
    g1 = img1_gray.astype(np.float64)
    g2 = img2_gray.astype(np.float64)
    c1 = (0.01 * 255.0) ** 2
    c2 = (0.03 * 255.0) ** 2

    mu1 = cv2.GaussianBlur(g1, (11, 11), 1.5)
    mu2 = cv2.GaussianBlur(g2, (11, 11), 1.5)
    mu1_sq = mu1 * mu1
    mu2_sq = mu2 * mu2
    mu1_mu2 = mu1 * mu2

    sigma1_sq = cv2.GaussianBlur(g1 * g1, (11, 11), 1.5) - mu1_sq
    sigma2_sq = cv2.GaussianBlur(g2 * g2, (11, 11), 1.5) - mu2_sq
    sigma12 = cv2.GaussianBlur(g1 * g2, (11, 11), 1.5) - mu1_mu2

    num = (2.0 * mu1_mu2 + c1) * (2.0 * sigma12 + c2)
    den = (mu1_sq + mu2_sq + c1) * (sigma1_sq + sigma2_sq + c2)
    ssim_map = num / np.maximum(1e-12, den)

    if valid_mask is not None and int((valid_mask > 0).sum()) > 0:
        return round(float(np.mean(ssim_map[valid_mask > 0])), 4)
    return round(float(np.mean(ssim_map)), 4)


def compute_material_fidelity(
    source_rgb_or_crop: np.ndarray,
    prepared_rgb: np.ndarray,
    H_src_to_rect: np.ndarray | None = None,
    warped_valid_mask: np.ndarray | None = None,
) -> tuple[float, float]:
    """
    Compares geometrically corresponding pixels between source and prepared texture:
    - If H_src_to_rect is provided, warps source_rgb_or_crop using an independent
      reference bilinear warp (INTER_LINEAR) into the exact prepared_rgb grid and
      evaluates over valid interior pixels.
    - Returns (rgb_histogram_correlation, local_11x11_ssim).
    """
    ph, pw = prepared_rgb.shape[:2]
    if H_src_to_rect is not None:
        ref_warped = cv2.warpPerspective(
            source_rgb_or_crop,
            H_src_to_rect,
            (pw, ph),
            flags=cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_CONSTANT,
            borderValue=(0, 0, 0),
        )
        mask_u8 = (
            (warped_valid_mask > 0).astype(np.uint8) * 255
            if warped_valid_mask is not None
            else np.full((ph, pw), 255, dtype=np.uint8)
        )
    else:
        th, tw = min(256, ph), min(256, pw)
        ref_warped = cv2.resize(source_rgb_or_crop, (tw, th), interpolation=cv2.INTER_AREA)
        prepared_rgb = cv2.resize(prepared_rgb, (tw, th), interpolation=cv2.INTER_AREA)
        mask_u8 = np.full((th, tw), 255, dtype=np.uint8)

    corrs = []
    for ch in range(3):
        h1 = cv2.calcHist([ref_warped], [ch], mask_u8, [64], [0, 256])
        h2 = cv2.calcHist([prepared_rgb], [ch], mask_u8, [64], [0, 256])
        cv2.normalize(h1, h1)
        cv2.normalize(h2, h2)
        corrs.append(float(cv2.compareHist(h1, h2, cv2.HISTCMP_CORREL)))
    hist_corr = round(max(-1.0, min(1.0, sum(corrs) / 3.0)), 4)

    g1 = cv2.cvtColor(ref_warped, cv2.COLOR_RGB2GRAY)
    g2 = cv2.cvtColor(prepared_rgb, cv2.COLOR_RGB2GRAY)
    ssim = _local_window_ssim(g1, g2, mask_u8)
    return (hist_corr, max(-1.0, min(1.0, ssim)))


def detect_baked_in_reflections(prepared_rgb: np.ndarray, valid_mask: np.ndarray | None = None) -> tuple[bool, float]:
    """
    Detects large near-saturated specular glare / warehouse light reflections
    without modifying the stone texture.
    """
    hsv = cv2.cvtColor(prepared_rgb, cv2.COLOR_RGB2HSV)
    # High brightness (>245) and very low saturation (<12) in contiguous patches
    glare = (hsv[:, :, 2] >= 246) & (hsv[:, :, 1] <= 12)
    if valid_mask is not None and valid_mask.shape == glare.shape:
        valid_b = valid_mask > 0
        total = int(valid_b.sum())
        glare_ratio = float(np.logical_and(glare, valid_b).sum()) / max(1, total)
    else:
        glare_ratio = float(glare.sum()) / max(1, glare.size)
    return (glare_ratio >= 0.08, round(glare_ratio, 4))


def validate_prepared_texture(
    texture_id: str,
    source_asset_type: str,
    slab_conf: float,
    boundary_rel: float,
    corners_valid: bool,
    has_alpha: bool,
    slab_mask: np.ndarray,
    stand_bg_mask: np.ndarray,
    source_rgb: np.ndarray,
    prepared_rgb: np.ndarray,
    H_src_to_rect: np.ndarray | None = None,
    warped_valid_mask: np.ndarray | None = None,
    invalid_warped_ratio: float | None = None,
    clean_interior_ok: bool = True,
) -> TextureValidationReport:
    warnings: list[str] = []
    rejections: list[str] = []

    ph, pw = prepared_rgb.shape[:2]
    if pw < 256 or ph < 256:
        rejections.append("INSUFFICIENT_USABLE_RESOLUTION")

    if not corners_valid:
        rejections.append("INVALID_SLAB_CORNERS")

    if has_alpha:
        warnings.append("SOURCE_HAD_TRANSPARENCY_ALPHA")

    if not clean_interior_ok:
        warnings.append("NO_100PCT_VALID_INTERIOR_CROP")

    # Actual warped source-mask exclusion + stand overlap check
    slab_bool = slab_mask > 0
    bg_overlap = int(np.logical_and(slab_bool, stand_bg_mask > 0).sum())
    mask_overlap_ratio = bg_overlap / max(1, int(slab_bool.sum()))
    leak_ratio = round(
        max(mask_overlap_ratio, invalid_warped_ratio if invalid_warped_ratio is not None else 0.0),
        4,
    )
    stand_excluded = leak_ratio <= 0.02
    if invalid_warped_ratio is not None and invalid_warped_ratio > 0.05:
        rejections.append("INVALID_SOURCE_SAMPLES_IN_TEXTURE")
    elif invalid_warped_ratio is not None and invalid_warped_ratio > 0.02:
        warnings.append("EDGE_INTERPOLATION_INVALID_SAMPLES")

    hist_corr, ssim = compute_material_fidelity(
        source_rgb,
        prepared_rgb,
        H_src_to_rect=H_src_to_rect,
        warped_valid_mask=warped_valid_mask,
    )
    if hist_corr < 0.70:
        warnings.append("COLOR_HISTOGRAM_SHIFT_DETECTED")
    if ssim < 0.65:
        warnings.append("LOW_LOCAL_SSIM_FIDELITY")

    has_glare, _ = detect_baked_in_reflections(prepared_rgb, warped_valid_mask)
    if has_glare:
        warnings.append("BAKED_IN_LIGHT_REFLECTION_DETECTED")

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
        backgroundLeakageRatio=leak_ratio,
        standExclusionVerified=stand_excluded,
        alphaOpaqueVerified=not has_alpha,
        usableWidth=pw,
        usableHeight=ph,
        colorHistogramCorrelation=hist_corr,
        veinStructureSsim=ssim,
        warnings=warnings,
        rejectionReasons=rejections,
    )
