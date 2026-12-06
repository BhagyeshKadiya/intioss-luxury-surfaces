"""
Phase 03.1 Architectural Scene-Context Classification & Target Validation.
Evaluates multiple Grounding DINO semantic cues together (never a single cue alone)
to prevent indoor rooms from qualifying as exterior cladding or exterior flooring,
and to reject unsupported scenes (e.g. bathroom requested on villa exterior).
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SceneContextResult:
    context: str
    is_valid_for_use_case: bool
    confidence: float
    cues_found: list[str]
    rejection_reason: str | None = None


def classify_scene_context(
    detected_taxonomies: list[str],
    raw_labels: list[str],
    scores: list[float],
    use_case: str,
) -> SceneContextResult:
    """
    Classifies architectural scene context using combined exterior and interior cues.
    """
    tax_set = set(detected_taxonomies)
    raw_lower = [r.strip().lower() for r in raw_labels]

    has_sky = "sky" in tax_set
    has_tree_or_plant = "tree" in tax_set or "plant" in tax_set
    has_water = "water" in tax_set
    has_railing = "railing" in tax_set
    has_facade_cue = any(
        k in r for r in raw_lower for k in ("facade", "exterior wall", "building")
    )

    has_grass = "grass" in tax_set
    exterior_cues = [
        lbl for lbl in ("sky", "tree", "grass", "exterior_wall", "water", "railing") if lbl in tax_set
    ]
    if has_facade_cue and "facade" not in exterior_cues:
        exterior_cues.append("facade")

    has_bed = "bed" in tax_set
    has_rug = "rug" in tax_set
    has_sofa = "sofa" in tax_set
    has_ceiling = "ceiling" in tax_set
    has_dining = any("dining" in r for r in raw_lower) or (
        "table" in tax_set and "chair" in tax_set and not has_sky and not has_water
    )

    strict_interior_cues = [
        lbl for lbl in ("bed", "rug", "appliance") if lbl in tax_set
    ]
    if has_dining:
        strict_interior_cues.append("dining_furniture")
    if has_ceiling and not has_sky:
        strict_interior_cues.append("ceiling")
    if has_sofa and not has_sky and not has_water:
        strict_interior_cues.append("indoor_sofa")

    strict_bathroom_fixtures = [
        k
        for k in ("bathtub", "toilet", "sink", "shower")
        if any(k in r for r in raw_lower)
    ]

    # Determine primary scene context (outdoor cues take precedence when sky + tree/water/railing co-occur)
    if strict_bathroom_fixtures and not has_sky:
        context = "bathroom"
    elif has_sky and (has_water or has_railing) and not has_bed:
        context = "open_terrace"
    elif has_sky and (has_tree_or_plant or has_facade_cue or "exterior_wall" in tax_set) and not has_bed and not has_dining:
        context = "building_exterior"
    elif (has_tree_or_plant or has_grass or has_water or has_railing) and not strict_interior_cues and not has_bed:
        context = "outdoor_architectural_space"
    elif has_dining and not has_sky:
        context = "dining_space"
    elif strict_interior_cues or "wall" in tax_set or "floor" in tax_set or "table" in tax_set:
        context = "indoor_room"
    else:
        context = "unsupported_or_ambiguous"

    cues_found = sorted(set(exterior_cues + strict_interior_cues + strict_bathroom_fixtures))
    avg_conf = round(sum(scores) / max(1, len(scores)), 4) if scores else 0.0

    # Context-aware target validation per application
    if use_case == "wall-cladding-exterior":
        if context in ("indoor_room", "dining_space", "bathroom") or has_bed or has_dining:
            return SceneContextResult(
                context=context,
                is_valid_for_use_case=False,
                confidence=avg_conf,
                cues_found=cues_found,
                rejection_reason="INTERIOR_SCENE_FOR_EXTERIOR_CLADDING",
            )
        if not (has_sky or has_tree_or_plant or has_railing):
            return SceneContextResult(
                context=context,
                is_valid_for_use_case=False,
                confidence=avg_conf,
                cues_found=cues_found,
                rejection_reason="MISSING_EXTERIOR_ENVIRONMENT_EVIDENCE",
            )

    elif use_case == "exterior-flooring":
        if context in ("indoor_room", "dining_space", "bathroom") or has_bed or (has_rug and not has_sky):
            return SceneContextResult(
                context=context,
                is_valid_for_use_case=False,
                confidence=avg_conf,
                cues_found=cues_found,
                rejection_reason="INTERIOR_SCENE_FOR_EXTERIOR_FLOORING",
            )
        if not (has_sky or has_water or has_railing or has_tree_or_plant or has_grass):
            return SceneContextResult(
                context=context,
                is_valid_for_use_case=False,
                confidence=avg_conf,
                cues_found=cues_found,
                rejection_reason="MISSING_OUTDOOR_CONTEXT_EVIDENCE",
            )

    elif use_case == "bathroom":
        if context in ("building_exterior", "open_terrace", "outdoor_architectural_space") or not strict_bathroom_fixtures:
            return SceneContextResult(
                context=context,
                is_valid_for_use_case=False,
                confidence=avg_conf,
                cues_found=cues_found,
                rejection_reason="MISSING_BATHROOM_FIXTURE_EVIDENCE",
            )

    elif use_case == "wall-cladding-interior":
        if context == "open_terrace" and (has_water or has_railing) and not has_bed and not has_rug:
            return SceneContextResult(
                context=context,
                is_valid_for_use_case=False,
                confidence=avg_conf,
                cues_found=cues_found,
                rejection_reason="OPEN_AIR_SCENE_FOR_INTERIOR_WALL",
            )

    return SceneContextResult(
        context=context,
        is_valid_for_use_case=True,
        confidence=avg_conf,
        cues_found=cues_found,
        rejection_reason=None,
    )
