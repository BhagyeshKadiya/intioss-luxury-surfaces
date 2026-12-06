"""
Phase 06 Render Output Validation.
Computes coverage from valid projection map (never changed-pixel count)
and computes outside-mask / protected-region leakage from actual output diffs.
"""

from __future__ import annotations

import numpy as np

from app.schemas.rendering import RenderValidationReport


def validate_render_output(
    render_id: str,
    original_rgb: np.ndarray,
    final_rgb: np.ndarray,
    effective_mask: np.ndarray,
    protected_mask: np.ndarray | None,
    projected_valid_mask: np.ndarray,
    source_texture_valid: bool,
    warnings: list[str],
    rejections: list[str],
) -> RenderValidationReport:
    eff_bool = effective_mask > 0
    eff_count = int(eff_bool.sum())
    proj_bool = np.logical_and(eff_bool, projected_valid_mask > 0)
    proj_count = int(proj_bool.sum())
    invalid_proj = max(0, eff_count - proj_count)
    raw_cov = (proj_count / eff_count) if eff_count > 0 else 0.0
    cov_ratio = round(raw_cov, 4)

    # Actual pixel difference measurement (never hardcoded)
    modified = np.any(final_rgb != original_rgb, axis=2)
    outside_leak = int(np.logical_and(modified, ~eff_bool).sum())
    prot_leak = (
        int(np.logical_and(modified, protected_mask > 0).sum())
        if protected_mask is not None and protected_mask.shape == effective_mask.shape
        else 0
    )

    local_warnings = list(warnings)
    local_rejections = list(rejections)
    if outside_leak > 0:
        local_rejections.append("OUTSIDE_MASK_PIXEL_LEAKAGE")
    if prot_leak > 0:
        local_rejections.append("PROTECTED_REGION_PIXEL_LEAKAGE")
    if eff_count == 0 or raw_cov < 0.999:
        local_warnings.append("INCOMPLETE_SURFACE_PROJECTION_COVERAGE")

    if local_rejections:
        status = "rejected"
    elif local_warnings:
        status = "needs_review"
    else:
        status = "completed"

    h, w = final_rgb.shape[:2]
    return RenderValidationReport(
        renderId=render_id,
        renderStatus=status,  # type: ignore[arg-type]
        effectivePixelCount=eff_count,
        projectedPixelCount=proj_count,
        invalidProjectionPixels=invalid_proj,
        coverageRatio=cov_ratio,
        outsideMaskLeakagePixels=outside_leak,
        protectedLeakagePixels=prot_leak,
        sourceTextureValid=source_texture_valid,
        outputWidth=w,
        outputHeight=h,
        alphaOpaqueVerified=final_rgb.ndim == 3 and final_rgb.shape[2] == 3,
        warnings=local_warnings,
        rejectionReasons=local_rejections,
    )
