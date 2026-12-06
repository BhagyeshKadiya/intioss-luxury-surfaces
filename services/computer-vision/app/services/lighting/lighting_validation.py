"""
Phase 07 Lighting Map Validation.
Verifies finite numerical values, dynamic range, absence of NaN/Inf,
and bounded clipping in linear-light compositing.
"""

from __future__ import annotations

from pydantic import BaseModel, Field
import numpy as np


class LightingValidationReport(BaseModel):
    illuminationAssetId: str
    contactShadowAssetId: str
    lightingMode: str
    finishProfile: str
    illuminationMethod: str
    reflectionMethod: str
    illuminationConfidence: float = Field(..., ge=0.0, le=1.0)
    reflectionConfidence: float = Field(..., ge=0.0, le=1.0)
    allValuesFinite: bool
    illuminationMin: float
    illuminationMax: float
    contactShadowMin: float
    aoMin: float
    clippedMaterialRatio: float = Field(..., ge=0.0, le=1.0)
    opticalWarnings: list[str] = Field(default_factory=list)


def validate_lighting_maps(
    illumination_asset_id: str,
    contact_shadow_asset_id: str,
    lighting_mode: str,
    finish_profile: str,
    illumination_method: str,
    reflection_method: str,
    illumination_conf: float,
    reflection_conf: float,
    L_diffuse: np.ndarray,
    C_contact: np.ndarray,
    Q_ao: np.ndarray,
    S_specular: np.ndarray,
    clipped_ratio: float,
    optical_warnings: list[str],
) -> LightingValidationReport:
    all_finite = bool(
        np.all(np.isfinite(L_diffuse))
        and np.all(np.isfinite(C_contact))
        and np.all(np.isfinite(Q_ao))
        and np.all(np.isfinite(S_specular))
    )
    return LightingValidationReport(
        illuminationAssetId=illumination_asset_id,
        contactShadowAssetId=contact_shadow_asset_id,
        lightingMode=lighting_mode,
        finishProfile=finish_profile,
        illuminationMethod=illumination_method,
        reflectionMethod=reflection_method,
        illuminationConfidence=round(float(illumination_conf), 4),
        reflectionConfidence=round(float(reflection_conf), 4),
        allValuesFinite=all_finite,
        illuminationMin=round(float(np.min(L_diffuse)), 4),
        illuminationMax=round(float(np.max(L_diffuse)), 4),
        contactShadowMin=round(float(np.min(C_contact)), 4),
        aoMin=round(float(np.min(Q_ao)), 4),
        clippedMaterialRatio=round(float(clipped_ratio), 4),
        opticalWarnings=list(optical_warnings),
    )
