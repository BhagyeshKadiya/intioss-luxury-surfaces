"""
INTIOSS Normalized Semantic Label Taxonomy & Application-Specific Surface Filtering (§13, §14).
"""

from dataclasses import dataclass

NORMALIZED_TAXONOMY: tuple[str, ...] = (
    "floor",
    "wall",
    "exterior_wall",
    "ceiling",
    "sky",
    "window",
    "door",
    "countertop",
    "tabletop",
    "vanity",
    "staircase",
    "rug",
    "sofa",
    "chair",
    "table",
    "cabinet",
    "bed",
    "person",
    "plant",
    "tree",
    "railing",
    "glass",
    "water",
    "appliance",
    "fixture",
    "unknown",
)

RAW_TO_TAXONOMY: dict[str, str] = {
    "floor": "floor",
    "terrace floor": "floor",
    "patio floor": "floor",
    "marble floor": "floor",
    "tile floor": "floor",
    "wall": "wall",
    "interior wall": "wall",
    "accent wall": "wall",
    "feature wall": "wall",
    "exterior wall": "exterior_wall",
    "facade": "exterior_wall",
    "ceiling": "ceiling",
    "sky": "sky",
    "window": "window",
    "glass": "glass",
    "glass door": "glass",
    "sliding glass": "glass",
    "door": "door",
    "countertop": "countertop",
    "kitchen island": "countertop",
    "kitchen countertop": "countertop",
    "table top": "tabletop",
    "dining table": "table",
    "coffee table": "table",
    "table": "table",
    "vanity": "vanity",
    "bathroom vanity": "vanity",
    "staircase": "staircase",
    "stairs": "staircase",
    "rug": "rug",
    "carpet": "rug",
    "sofa": "sofa",
    "couch": "sofa",
    "armchair": "chair",
    "chair": "chair",
    "stool": "chair",
    "cabinet": "cabinet",
    "wardrobe": "cabinet",
    "bed": "bed",
    "person": "person",
    "plant": "plant",
    "potted plant": "plant",
    "tree": "tree",
    "foliage": "tree",
    "railing": "railing",
    "balustrade": "railing",
    "water": "water",
    "swimming pool": "water",
    "pool": "water",
    "appliance": "appliance",
    "refrigerator": "appliance",
    "oven": "appliance",
    "fixture": "fixture",
    "lamp": "fixture",
    "fire pit": "fixture",
    "sink": "fixture",
    "mirror": "fixture",
}


def map_raw_label_to_taxonomy(raw_label: str) -> str:
    cleaned = raw_label.strip().lower()
    if cleaned in RAW_TO_TAXONOMY:
        return RAW_TO_TAXONOMY[cleaned]
    for k, v in RAW_TO_TAXONOMY.items():
        if k in cleaned:
            return v
    return "unknown"


@dataclass(frozen=True)
class ApplicationFilterRule:
    use_case_id: str
    allowed_targets: tuple[str, ...]
    protected_classes: tuple[str, ...]
    detector_prompts: tuple[str, ...]
    min_area_ratio: float = 0.015
    production_focus: bool = True


APPLICATION_RULES: dict[str, ApplicationFilterRule] = {
    "flooring": ApplicationFilterRule(
        use_case_id="flooring",
        allowed_targets=("floor",),
        protected_classes=(
            "rug",
            "sofa",
            "chair",
            "table",
            "tabletop",
            "cabinet",
            "bed",
            "plant",
            "tree",
            "person",
            "fixture",
            "appliance",
            "wall",
            "exterior_wall",
            "ceiling",
            "window",
            "door",
            "glass",
            "sky",
            "railing",
            "water",
        ),
        detector_prompts=(
            "floor",
            "rug",
            "sofa",
            "chair",
            "table",
            "cabinet",
            "potted plant",
            "wall",
            "window",
            "door",
            "person",
            "fire pit",
        ),
        min_area_ratio=0.02,
        production_focus=True,
    ),
    "wall-cladding-interior": ApplicationFilterRule(
        use_case_id="wall-cladding-interior",
        allowed_targets=("wall",),
        protected_classes=(
            "floor",
            "ceiling",
            "window",
            "door",
            "glass",
            "sofa",
            "chair",
            "table",
            "cabinet",
            "bed",
            "plant",
            "person",
            "fixture",
            "appliance",
            "sky",
        ),
        detector_prompts=(
            "wall",
            "window",
            "door",
            "glass",
            "floor",
            "ceiling",
            "sofa",
            "cabinet",
            "potted plant",
            "mirror",
        ),
        min_area_ratio=0.02,
        production_focus=True,
    ),
    "exterior-flooring": ApplicationFilterRule(
        use_case_id="exterior-flooring",
        allowed_targets=("floor",),
        protected_classes=(
            "sky",
            "tree",
            "plant",
            "water",
            "railing",
            "sofa",
            "chair",
            "table",
            "fixture",
            "wall",
            "exterior_wall",
            "window",
            "glass",
            "person",
        ),
        detector_prompts=(
            "floor",
            "terrace floor",
            "patio floor",
            "sky",
            "tree",
            "potted plant",
            "railing",
            "sofa",
            "chair",
            "table",
            "fire pit",
            "swimming pool",
            "glass",
        ),
        min_area_ratio=0.02,
        production_focus=True,
    ),
    "bathroom": ApplicationFilterRule(
        use_case_id="bathroom",
        allowed_targets=("floor", "wall", "vanity"),
        protected_classes=("mirror", "fixture", "glass", "window", "door", "plant", "person"),
        detector_prompts=("floor", "wall", "vanity", "mirror", "sink", "glass", "window"),
        min_area_ratio=0.015,
        production_focus=False,
    ),
    "wall-cladding-exterior": ApplicationFilterRule(
        use_case_id="wall-cladding-exterior",
        allowed_targets=("exterior_wall", "wall"),
        protected_classes=("sky", "tree", "plant", "window", "door", "glass", "floor", "railing", "water"),
        detector_prompts=("exterior wall", "wall", "sky", "tree", "window", "glass", "railing", "floor"),
        min_area_ratio=0.02,
        production_focus=False,
    ),
    "table-top": ApplicationFilterRule(
        use_case_id="table-top",
        allowed_targets=("tabletop", "table"),
        protected_classes=("chair", "floor", "wall", "plant", "fixture", "person"),
        detector_prompts=("table", "table top", "chair", "potted plant", "floor"),
        min_area_ratio=0.01,
        production_focus=False,
    ),
    "kitchen-countertop": ApplicationFilterRule(
        use_case_id="kitchen-countertop",
        allowed_targets=("countertop",),
        protected_classes=("appliance", "sink", "fixture", "cabinet", "chair", "floor", "wall", "person"),
        detector_prompts=("countertop", "kitchen island", "cabinet", "sink", "appliance", "chair", "floor"),
        min_area_ratio=0.01,
        production_focus=False,
    ),
}


def normalize_use_case_key(use_case: str) -> str:
    cleaned = use_case.strip().lower().replace("—", "-").replace("_", "-")
    cleaned = "-".join(part for part in cleaned.replace(" ", "-").split("-") if part)
    aliases = {
        "flooring": "flooring",
        "wall-cladding-interior": "wall-cladding-interior",
        "interior-wall": "wall-cladding-interior",
        "feature-wall": "wall-cladding-interior",
        "exterior-flooring": "exterior-flooring",
        "terrace": "exterior-flooring",
        "bathroom": "bathroom",
        "wall-cladding-exterior": "wall-cladding-exterior",
        "facade": "wall-cladding-exterior",
        "table-top": "table-top",
        "kitchen-countertop": "kitchen-countertop",
    }
    return aliases.get(cleaned, "flooring")
