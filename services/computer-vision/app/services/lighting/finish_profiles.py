"""
Phase 07 Stone Finish Profiles (Polished, Honed, Matte).
These are bounded visualization presets, not calibrated physical gloss measurements.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

FinishType = Literal["polished", "honed", "matte"]


@dataclass(frozen=True)
class FinishProfile:
    finish_type: FinishType
    diffuse_strength: float
    specular_strength: float
    highlight_spread: float
    contact_shadow_strength: float
    ambient_occlusion_strength: float
    illumination_strength: float
    reflection_enabled: bool


_PRESETS: dict[str, FinishProfile] = {
    "polished": FinishProfile(
        finish_type="polished",
        diffuse_strength=0.94,
        specular_strength=0.14,
        highlight_spread=0.24,
        contact_shadow_strength=0.58,
        ambient_occlusion_strength=0.35,
        illumination_strength=0.85,
        reflection_enabled=True,
    ),
    "honed": FinishProfile(
        finish_type="honed",
        diffuse_strength=0.97,
        specular_strength=0.05,
        highlight_spread=0.55,
        contact_shadow_strength=0.52,
        ambient_occlusion_strength=0.32,
        illumination_strength=0.85,
        reflection_enabled=False,
    ),
    "matte": FinishProfile(
        finish_type="matte",
        diffuse_strength=1.0,
        specular_strength=0.015,
        highlight_spread=0.85,
        contact_shadow_strength=0.46,
        ambient_occlusion_strength=0.28,
        illumination_strength=0.80,
        reflection_enabled=False,
    ),
}


def get_finish_profile(
    finish_type: str = "polished",
    contact_shadows_enabled: bool = True,
    ao_enabled: bool = True,
    reflection_enabled: bool | None = None,
) -> FinishProfile:
    base = _PRESETS.get(finish_type.lower(), _PRESETS["polished"])
    return FinishProfile(
        finish_type=base.finish_type,
        diffuse_strength=base.diffuse_strength,
        specular_strength=base.specular_strength,
        highlight_spread=base.highlight_spread,
        contact_shadow_strength=base.contact_shadow_strength if contact_shadows_enabled else 0.0,
        ambient_occlusion_strength=base.ambient_occlusion_strength if ao_enabled else 0.0,
        illumination_strength=base.illumination_strength,
        reflection_enabled=(
            base.reflection_enabled if reflection_enabled is None else bool(reflection_enabled)
        ),
    )
