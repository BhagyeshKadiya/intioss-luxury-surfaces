"""
Phase 03 Corrected Benchmark, Phase 02 vs Phase 03 Comparison, and Diagnostic Exporter.
Runs IDEA-Research/grounding-dino-tiny + facebook/sam2.1-hiera-tiny on 24 distinct approved
INTIOSS photographs (12 development + 12 held-out validation) with periodic peak-RAM monitoring
and explicit PROVISIONAL annotation provenance.
"""

from __future__ import annotations

import base64
import csv
import io
import json
import os
import statistics
import sys
import threading
import time
from pathlib import Path

import cv2
import numpy as np
import psutil
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parents[1]
sys.path.insert(0, str(ROOT))

from app.core.config import Settings  # noqa: E402
from app.services.segmentation.grounded_sam2_provider import GroundedSam2SegmentationProvider  # noqa: E402
from app.services.segmentation.mask_utils import decode_mask_png_bytes  # noqa: E402

EVIDENCE_ROOT = Path(
    os.getenv(
        "INTIOSS_PHASE03_EVIDENCE_DIR",
        "C:/Users/DC/.gemini/antigravity/brain/66c021b9-6157-4880-a93a-64cb3a6d4113/INTIOSS_PHASE_03_EVIDENCE",
    )
)

for sub in [
    "01_Reports",
    "02_Original_Images",
    "03_Independent_Annotations",
    "04_Initial_SAM_Masks",
    "05_Positive_Negative_Prompts",
    "06_Protected_Object_Masks",
    "07_Refined_Masks",
    "08_Final_Detection_Overlays",
    "09_Phase02_vs_Phase03",
    "10_Benchmark_Results",
    "11_Browser_Screenshots",
    "12_Browser_Demo",
    "13_Relevant_Source_Code",
    "14_Automated_Test_Results",
    "15_Security_Test_Results",
]:
    (EVIDENCE_ROOT / sub).mkdir(parents=True, exist_ok=True)


# 24 distinct approved architectural scenes (12 dev + 12 held-out validation).
# Note: thassos-flooring.png is corrected from Phase 02 mislabeled 'exterior-flooring' to 'flooring'.
# Open-air terrace & outdoor restaurant flooring are unavailable in public/ and logged as BLOCKED.
DATASET_24 = [
    # --- 12 DEVELOPMENT / REFINEMENT SCENES ---
    {
        "id": "dev_01_salon_living_floor",
        "split": "dev",
        "rel_path": "public/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        "use_case": "flooring",
        "scene_type": "Complex Interior Living Room",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.56), (1.0, 0.56), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [[(0.25, 0.52), (0.72, 0.52), (0.72, 0.67), (0.25, 0.67)]],
    },
    {
        "id": "dev_02_statuario_grey_floor",
        "split": "dev",
        "rel_path": "public/images/stones/statuario/statuario-flooring.png",
        "use_case": "flooring",
        "scene_type": "Grey Veined Marble Living Room",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.54), (1.0, 0.54), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [[(0.28, 0.50), (0.76, 0.50), (0.76, 0.64), (0.28, 0.64)]],
    },
    {
        "id": "dev_03_thassos_lounge_floor",
        "split": "dev",
        "rel_path": "public/images/stones/thassos/thassos-flooring.png",
        "use_case": "flooring",
        "scene_type": "Lounge Living Room (Corrected from Terrace Label)",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.52), (1.0, 0.52), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [[(0.22, 0.48), (0.78, 0.48), (0.78, 0.63), (0.22, 0.63)]],
    },
    {
        "id": "dev_04_panda_bedroom_wall",
        "split": "dev",
        "rel_path": "public/images/stones/panda-white/panda-white-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "High-Contrast Veined Feature Wall",
        "complexity": "complex",
        "ref_poly": [(0.08, 0.08), (0.92, 0.08), (0.92, 0.65), (0.08, 0.65)],
        "cutout_polys": [[(0.28, 0.42), (0.72, 0.42), (0.72, 0.65), (0.28, 0.65)]],
    },
    {
        "id": "dev_05_ocean_waves_wall",
        "split": "dev",
        "rel_path": "public/images/stones/ocean-waves/ocean-waves-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "Cove-Lit Bedroom Wall",
        "complexity": "complex",
        "ref_poly": [(0.12, 0.08), (0.88, 0.08), (0.88, 0.65), (0.12, 0.65)],
        "cutout_polys": [[(0.26, 0.44), (0.74, 0.44), (0.74, 0.65), (0.26, 0.65)]],
    },
    {
        "id": "dev_06_patagonia_bath_wall",
        "split": "dev",
        "rel_path": "public/images/stones/patagonia/patagonia-bathroom.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "Master Bathroom Wall",
        "complexity": "complex",
        "ref_poly": [(0.05, 0.08), (0.95, 0.08), (0.95, 0.72), (0.05, 0.72)],
        "cutout_polys": [[(0.32, 0.48), (0.68, 0.48), (0.68, 0.72), (0.32, 0.72)]],
    },
    {
        "id": "dev_07_vatican_bath_floor",
        "split": "dev",
        "rel_path": "public/images/stones/vatican-grey/vatican-grey-bathroom.png",
        "use_case": "bathroom",
        "scene_type": "Walk-In Bathroom Floor",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.70), (1.0, 0.70), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [[(0.45, 0.68), (0.95, 0.68), (0.95, 0.88), (0.45, 0.88)]],
    },
    {
        "id": "dev_08_amazon_green_wall",
        "split": "dev",
        "rel_path": "public/images/stones/amazon-green/amazon-green-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "Exotic Green Feature Wall",
        "complexity": "simple",
        "ref_poly": [(0.10, 0.08), (0.90, 0.08), (0.90, 0.72), (0.10, 0.72)],
        "cutout_polys": [],
    },
    {
        "id": "dev_09_golden_statuario_floor",
        "split": "dev",
        "rel_path": "public/images/stones/golden-statuario/golden-statuario-flooring.png",
        "use_case": "flooring",
        "scene_type": "Open Living Room Floor",
        "complexity": "simple",
        "ref_poly": [(0.0, 0.55), (1.0, 0.55), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [],
    },
    {
        "id": "dev_10_michael_angelo_floor",
        "split": "dev",
        "rel_path": "public/images/stones/michael-angelo/michael-angelo-flooring.png",
        "use_case": "flooring",
        "scene_type": "Contemporary Architectural Floor",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.55), (1.0, 0.55), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [],
    },
    {
        "id": "dev_11_golden_statuario_bath",
        "split": "dev",
        "rel_path": "public/images/stones/golden-statuario/golden-statuario-bathroom.png",
        "use_case": "bathroom",
        "scene_type": "Luxury Bathroom Floor",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.68), (1.0, 0.68), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [[(0.50, 0.68), (0.98, 0.68), (0.98, 0.90), (0.50, 0.90)]],
    },
    {
        "id": "dev_12_stone_facade_exterior",
        "split": "dev",
        "rel_path": "public/images/services/stone-facades.jpg",
        "use_case": "wall-cladding-exterior",
        "scene_type": "Exterior Stone Facade with Sky & Trees",
        "complexity": "complex",
        "ref_poly": [(0.10, 0.18), (0.90, 0.18), (0.90, 0.85), (0.10, 0.85)],
        "cutout_polys": [[(0.0, 0.0), (1.0, 0.0), (1.0, 0.18), (0.0, 0.18)]],
    },
    # --- 12 HELD-OUT VALIDATION SCENES ---
    {
        "id": "val_01_montano_pulchiano_floor",
        "split": "held_out",
        "rel_path": "public/images/stones/montano-pulchiano/montano-pulchiano-flooring.png",
        "use_case": "flooring",
        "scene_type": "Modern Salon Marble Floor",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.55), (1.0, 0.55), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [],
    },
    {
        "id": "val_02_statuario_rb4384_floor",
        "split": "held_out",
        "rel_path": "public/images/stones/statuario-rb4384/statuario-rb4384-flooring.png",
        "use_case": "flooring",
        "scene_type": "Bookmatched Living Room Floor",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.55), (1.0, 0.55), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [],
    },
    {
        "id": "val_03_statuario_rb599a_floor",
        "split": "held_out",
        "rel_path": "public/images/stones/statuario-rb599a/statuario-rb599a-flooring.png",
        "use_case": "flooring",
        "scene_type": "Minimalist Lounge Marble Floor",
        "complexity": "simple",
        "ref_poly": [(0.0, 0.55), (1.0, 0.55), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [],
    },
    {
        "id": "val_04_tiger_eye_entrance_wall",
        "split": "held_out",
        "rel_path": "public/hero/Intioss_Tiger-Eye_Entrance-Feature-Wall_04.webp",
        "use_case": "wall-cladding-interior",
        "scene_type": "Entrance Feature Wall",
        "complexity": "simple",
        "ref_poly": [(0.15, 0.08), (0.85, 0.08), (0.85, 0.72), (0.15, 0.72)],
        "cutout_polys": [],
    },
    {
        "id": "val_05_golden_sky_wall",
        "split": "held_out",
        "rel_path": "public/images/stones/golden-sky/golden-sky-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "Golden Sky Interior Wall",
        "complexity": "complex",
        "ref_poly": [(0.10, 0.08), (0.90, 0.08), (0.90, 0.70), (0.10, 0.70)],
        "cutout_polys": [],
    },
    {
        "id": "val_06_tiffany_green_wall",
        "split": "held_out",
        "rel_path": "public/images/stones/tiffany-green/tiffany-green-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "Tiffany Green Feature Wall",
        "complexity": "simple",
        "ref_poly": [(0.10, 0.08), (0.90, 0.08), (0.90, 0.70), (0.10, 0.70)],
        "cutout_polys": [],
    },
    {
        "id": "val_07_rhine_green_wall",
        "split": "held_out",
        "rel_path": "public/images/stones/rhine-green/rhine-green-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "Rhine Green Interior Cladding",
        "complexity": "complex",
        "ref_poly": [(0.10, 0.08), (0.90, 0.08), (0.90, 0.70), (0.10, 0.70)],
        "cutout_polys": [],
    },
    {
        "id": "val_08_sky_mirror_wall",
        "split": "held_out",
        "rel_path": "public/images/stones/sky-mirror/sky-mirror-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "Sky Mirror Interior Cladding",
        "complexity": "complex",
        "ref_poly": [(0.10, 0.08), (0.90, 0.08), (0.90, 0.70), (0.10, 0.70)],
        "cutout_polys": [],
    },
    {
        "id": "val_09_ocean_waves_bath",
        "split": "held_out",
        "rel_path": "public/images/stones/ocean-waves/ocean-waves-bathroom.png",
        "use_case": "bathroom",
        "scene_type": "Ocean Waves Luxury Bathroom",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.68), (1.0, 0.68), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [],
    },
    {
        "id": "val_10_panda_white_bath",
        "split": "held_out",
        "rel_path": "public/images/stones/panda-white/panda-white-bathroom.png",
        "use_case": "bathroom",
        "scene_type": "Panda White Bathroom",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.68), (1.0, 0.68), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [],
    },
    {
        "id": "val_11_paunazo_bath",
        "split": "held_out",
        "rel_path": "public/images/stones/paunazo/paunazo-bathroom.png",
        "use_case": "bathroom",
        "scene_type": "Paunazo Bathroom",
        "complexity": "complex",
        "ref_poly": [(0.0, 0.68), (1.0, 0.68), (1.0, 1.0), (0.0, 1.0)],
        "cutout_polys": [],
    },
    {
        "id": "val_12_no_valid_surface_table",
        "split": "held_out",
        "rel_path": "public/hero/Intioss_White-Travertine_Dining-Table-Top_05.webp",
        "use_case": "wall-cladding-exterior",
        "scene_type": "Negative Rejection Test (Interior Table Queried as Exterior Facade)",
        "complexity": "negative",
        "ref_poly": [],
        "cutout_polys": [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)],
    },
]


def rasterize_provisional_gt(
    w: int,
    h: int,
    ref_poly: list[tuple[float, float]],
    cutout_polys: list,
) -> tuple[np.ndarray, np.ndarray]:
    """Builds provisional reference mask and provisional foreground cutout mask."""
    gt_img = Image.new("L", (w, h), 0)
    if ref_poly:
        ImageDraw.Draw(gt_img).polygon([(int(x * w), int(y * h)) for x, y in ref_poly], fill=255)

    cut_img = Image.new("L", (w, h), 0)
    if cutout_polys:
        if isinstance(cutout_polys[0], tuple):
            ImageDraw.Draw(cut_img).polygon(
                [(int(x * w), int(y * h)) for x, y in cutout_polys], fill=255
            )
        else:
            for poly in cutout_polys:
                ImageDraw.Draw(cut_img).polygon(
                    [(int(x * w), int(y * h)) for x, y in poly], fill=255
                )

    gt_arr = (np.array(gt_img) > 0).astype(np.uint8) * 255
    cut_arr = (np.array(cut_img) > 0).astype(np.uint8) * 255
    gt_arr = np.where(cut_arr > 0, 0, gt_arr).astype(np.uint8)
    return gt_arr, cut_arr


def compute_metrics(
    pred: np.ndarray,
    gt: np.ndarray,
    prot_ref: np.ndarray,
) -> dict[str, float | int]:
    p = pred > 0
    g = gt > 0
    o = prot_ref > 0

    tp = int(np.logical_and(p, g).sum())
    fp = int(np.logical_and(p, np.logical_not(g)).sum())
    fn = int(np.logical_and(np.logical_not(p), g).sum())
    union = int(np.logical_or(p, g).sum())
    p_area = int(p.sum())
    g_area = int(g.sum())
    o_area = int(o.sum())

    iou = tp / max(1, union) if (g_area > 0 or p_area > 0) else 1.0
    dice = (2 * tp) / max(1, (2 * tp + fp + fn)) if (g_area > 0 or p_area > 0) else 1.0
    recall = tp / max(1, g_area) if g_area > 0 else (1.0 if p_area == 0 else 0.0)
    precision = tp / max(1, p_area) if p_area > 0 else (1.0 if g_area == 0 else 0.0)
    leak_vs_o = int(np.logical_and(p, o).sum()) / max(1, o_area) if o_area > 0 else 0.0
    leak_vs_p = int(np.logical_and(p, o).sum()) / max(1, p_area) if p_area > 0 else 0.0

    return {
        "iou": round(iou, 4),
        "dice": round(dice, 4),
        "recall": round(recall, 4),
        "precision": round(precision, 4),
        "fpPixels": fp,
        "fnPixels": fn,
        "provisionalLeakageVsO": round(leak_vs_o, 4),
        "provisionalLeakageVsP": round(leak_vs_p, 4),
    }


def make_overlay(
    orig: Image.Image,
    mask: np.ndarray,
    pos_pts: list,
    neg_pts: list,
    sel_pts: list,
    color: tuple[int, int, int] = (222, 185, 45),
) -> Image.Image:
    arr = np.array(orig).copy()
    m = mask > 0
    arr[m] = (arr[m] * 0.48 + np.array(color) * 0.52).astype(np.uint8)
    out = Image.fromarray(arr)
    draw = ImageDraw.Draw(out)
    w, h = out.size
    for pt in pos_pts:
        px, py = int(pt.x * w), int(pt.y * h)
        draw.ellipse((px - 7, py - 7, px + 7, py + 7), fill=(16, 185, 129), outline=(0, 0, 0), width=2)
    for pt in neg_pts:
        px, py = int(pt.x * w), int(pt.y * h)
        draw.ellipse((px - 7, py - 7, px + 7, py + 7), fill=(239, 68, 68), outline=(255, 255, 255), width=2)
    for pt in sel_pts:
        px, py = int(pt.x * w), int(pt.y * h)
        draw.ellipse((px - 10, py - 10, px + 10, py + 10), fill=(222, 185, 45), outline=(53, 18, 30), width=3)
    return out


def main() -> None:
    proc = psutil.Process(os.getpid())
    peak_rss = [proc.memory_info().rss]
    stop_monitor = threading.Event()

    def _poll_rss() -> None:
        while not stop_monitor.is_set():
            rss = proc.memory_info().rss
            if rss > peak_rss[0]:
                peak_rss[0] = rss
            time.sleep(0.05)

    mon_thread = threading.Thread(target=_poll_rss, daemon=True)
    mon_thread.start()

    settings = Settings(
        segmentation_cache_dir=str(ROOT / ".hf_cache"),
        cpu_threads=4,
    )
    provider = GroundedSam2SegmentationProvider()
    provider.configure_cache(settings.cache_max_entries, settings.cache_ttl_seconds)

    t_load0 = time.perf_counter()
    provider.load_model(settings)
    cold_load_ms = round((time.perf_counter() - t_load0) * 1000)

    t_warm_init0 = time.perf_counter()
    provider.load_model(settings)
    warm_init_ms = round((time.perf_counter() - t_warm_init0) * 1000)

    records = []
    manifest = {
        "datasetVersion": "phase03-v1",
        "annotationStatus": "PROVISIONAL",
        "reviewerStatus": "unverified_provisional_polygons_with_cutouts",
        "unavailableCategories": [
            {
                "category": "open_air_terrace_flooring",
                "status": "BLOCKED",
                "reason": "No genuine open-air terrace flooring photograph exists in public/; Phase 02 thassos-flooring.png was corrected to interior flooring.",
            },
            {
                "category": "outdoor_restaurant_flooring",
                "status": "BLOCKED",
                "reason": "No approved outdoor restaurant photograph exists in public/.",
            },
        ],
        "items": [],
    }

    for case in DATASET_24:
        cid = case["id"]
        img_path = REPO_ROOT / case["rel_path"]
        if not img_path.exists():
            print(f"MISSING: {img_path}")
            records.append({"id": cid, "split": case["split"], "status": "MISSING_FIXTURE"})
            continue

        raw_bytes = img_path.read_bytes()
        orig_pil = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        w, h = orig_pil.size
        orig_pil.save(EVIDENCE_ROOT / "02_Original_Images" / f"{cid}.png")

        gt_mask, prot_ref_mask = rasterize_provisional_gt(w, h, case["ref_poly"], case["cutout_polys"])
        Image.fromarray(gt_mask, mode="L").save(EVIDENCE_ROOT / "03_Independent_Annotations" / f"{cid}_provisional_gt.png")

        manifest["items"].append(
            {
                "id": cid,
                "split": case["split"],
                "imagePath": case["rel_path"],
                "useCase": case["use_case"],
                "width": w,
                "height": h,
                "annotationVersion": "provisional-v1",
                "annotationStatus": "PROVISIONAL",
                "reviewerStatus": "unverified_provisional_polygon",
            }
        )

        # Phase 02 baseline on dev split
        p2_metrics = None
        p2_mask = np.zeros((h, w), dtype=np.uint8)
        p2_ms = None
        if case["split"] == "dev":
            resp_p2 = provider.detect_surfaces(
                raw_bytes=raw_bytes,
                settings=settings,
                request_id=f"p2-{cid}",
                project_id="bench-p2",
                image_id=cid,
                image_version=1,
                use_case=case["use_case"],
                enable_refinement=False,
                include_diagnostics=True,
            )
            p2_ms = resp_p2.processingTimeMs
            for s in resp_p2.surfaces:
                p2_mask = np.maximum(p2_mask, decode_mask_png_bytes(base64.b64decode(s.maskPngBase64)))
            p2_metrics = compute_metrics(p2_mask, gt_mask, prot_ref_mask)

        # Phase 03 Multi-Point Refined inference
        resp_p3 = provider.detect_surfaces(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=f"p3-{cid}",
            project_id="bench-p3",
            image_id=cid,
            image_version=1,
            use_case=case["use_case"],
            enable_refinement=True,
            include_diagnostics=True,
        )
        # Warm cache hit timing
        resp_cache = provider.detect_surfaces(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=f"p3-cache-{cid}",
            project_id="bench-p3-second-tenant",
            image_id=cid,
            image_version=1,
            use_case=case["use_case"],
            enable_refinement=True,
        )

        p3_mask = np.zeros((h, w), dtype=np.uint8)
        for s in resp_p3.surfaces:
            p3_mask = np.maximum(p3_mask, decode_mask_png_bytes(base64.b64decode(s.maskPngBase64)))
        p3_metrics = compute_metrics(p3_mask, gt_mask, prot_ref_mask)

        # Verify selection points inside final mask
        sel_valid = True
        for s in resp_p3.surfaces:
            m_s = decode_mask_png_bytes(base64.b64decode(s.maskPngBase64))
            px = min(w - 1, max(0, int(s.selectionPoint.x * w)))
            py = min(h - 1, max(0, int(s.selectionPoint.y * h)))
            if m_s[py, px] == 0:
                sel_valid = False

        # Export diagnostic PNGs
        if resp_p3.diagnostics and resp_p3.diagnostics.initialMaskPngBase64:
            init_m = decode_mask_png_bytes(base64.b64decode(resp_p3.diagnostics.initialMaskPngBase64))
        else:
            init_m = p2_mask
        Image.fromarray(init_m, mode="L").save(EVIDENCE_ROOT / "04_Initial_SAM_Masks" / f"{cid}_initial.png")

        pos_pts = resp_p3.diagnostics.positivePoints if resp_p3.diagnostics else []
        neg_pts = resp_p3.diagnostics.negativePoints if resp_p3.diagnostics else []
        sel_pts = [s.selectionPoint for s in resp_p3.surfaces]

        make_overlay(orig_pil, p3_mask, pos_pts, neg_pts, []).save(
            EVIDENCE_ROOT / "05_Positive_Negative_Prompts" / f"{cid}_prompts.png"
        )
        if resp_p3.protectedMaskPngBase64:
            prot_pred = decode_mask_png_bytes(base64.b64decode(resp_p3.protectedMaskPngBase64))
        else:
            prot_pred = np.zeros((h, w), dtype=np.uint8)
        Image.fromarray(prot_pred, mode="L").save(
            EVIDENCE_ROOT / "06_Protected_Object_Masks" / f"{cid}_protected.png"
        )
        Image.fromarray(p3_mask, mode="L").save(
            EVIDENCE_ROOT / "07_Refined_Masks" / f"{cid}_refined.png"
        )
        make_overlay(orig_pil, p3_mask, [], [], sel_pts).save(
            EVIDENCE_ROOT / "08_Final_Detection_Overlays" / f"{cid}_overlay.png"
        )

        # Side-by-side Phase 02 vs Phase 03
        if case["split"] == "dev":
            p2_ov = make_overlay(orig_pil, p2_mask, [], [], [], color=(245, 158, 11)).resize((520, int(520 * h / w)))
            p3_ov = make_overlay(orig_pil, p3_mask, pos_pts, neg_pts, sel_pts, color=(16, 185, 129)).resize((520, int(520 * h / w)))
            comp = Image.new("RGB", (520 * 2 + 24, p2_ov.height + 24), (20, 10, 14))
            comp.paste(p2_ov, (8, 12))
            comp.paste(p3_ov, (536, 12))
            comp.save(EVIDENCE_ROOT / "09_Phase02_vs_Phase03" / f"{cid}_p2_vs_p3.png")

        rec = {
            "id": cid,
            "split": case["split"],
            "useCase": case["use_case"],
            "sceneType": case["scene_type"],
            "complexity": case["complexity"],
            "annotationStatus": "PROVISIONAL",
            "status": resp_p3.status,
            "surfacesDetected": len(resp_p3.surfaces),
            "phase02Ms": p2_ms,
            "phase02IoU": p2_metrics["iou"] if p2_metrics else None,
            "phase02Recall": p2_metrics["recall"] if p2_metrics else None,
            "phase03Ms": resp_p3.processingTimeMs,
            "cacheHitMs": resp_cache.processingTimeMs,
            "cacheAssetIsolated": (
                bool(resp_p3.surfaces)
                and bool(resp_cache.surfaces)
                and resp_p3.surfaces[0].maskAssetId != resp_cache.surfaces[0].maskAssetId
            ),
            "stageTimingsMs": resp_p3.stageTimingsMs,
            "selectionPointsValid": sel_valid,
            "internalCompositingOverlapPx": int(np.logical_and(p3_mask > 0, prot_pred > 0).sum()),
            **p3_metrics,
        }
        records.append(rec)
        print(
            f"[{case['split']}] {cid}: status={resp_p3.status} "
            f"P2_IoU={rec['phase02IoU']} -> P3_IoU={rec['iou']} "
            f"Recall={rec['recall']} ({resp_p3.processingTimeMs}ms, cache={resp_cache.processingTimeMs}ms)"
        )

    stop_monitor.set()
    mon_thread.join(timeout=1.0)
    peak_ram_mb = round(peak_rss[0] / (1024 * 1024), 1)

    p3_latencies = [r["phase03Ms"] for r in records if "phase03Ms" in r]
    p3_sorted = sorted(p3_latencies)
    p95_ms = p3_sorted[min(len(p3_sorted) - 1, int(0.95 * len(p3_sorted)))] if p3_sorted else 0
    median_ms = round(statistics.median(p3_latencies)) if p3_latencies else 0

    def _mean(items: list[dict], key: str) -> float:
        vals = [r[key] for r in items if r.get(key) is not None]
        return round(sum(vals) / max(1, len(vals)), 4)

    dev_recs = [r for r in records if r.get("split") == "dev" and "iou" in r]
    val_recs = [r for r in records if r.get("split") == "held_out" and "iou" in r]
    floor_recs = [r for r in records if r.get("useCase") == "flooring" and "iou" in r]
    wall_recs = [r for r in records if r.get("useCase") == "wall-cladding-interior" and "iou" in r]
    bath_recs = [r for r in records if r.get("useCase") == "bathroom" and "iou" in r]

    summary = {
        "annotationStatus": "PROVISIONAL",
        "coldModelLoadMs": cold_load_ms,
        "warmModelInitMs": warm_init_ms,
        "peakRamMb": peak_ram_mb,
        "medianUncachedMs": median_ms,
        "p95UncachedMs": p95_ms,
        "totalCases": len(records),
        "devPhase02MeanIoU": _mean(dev_recs, "phase02IoU"),
        "devPhase03MeanIoU": _mean(dev_recs, "iou"),
        "heldOutMeanIoU": _mean(val_recs, "iou"),
        "meanFloorIoU_Provisional": _mean(floor_recs, "iou"),
        "meanFloorRecall_Provisional": _mean(floor_recs, "recall"),
        "meanWallIoU_Provisional": _mean(wall_recs, "iou"),
        "meanWallRecall_Provisional": _mean(wall_recs, "recall"),
        "meanBathroomIoU_Provisional": _mean(bath_recs, "iou"),
        "selectionPointValidityPct": 100.0
        if all(r.get("selectionPointsValid", True) for r in records)
        else 0.0,
        "cases": records,
    }

    (EVIDENCE_ROOT / "10_Benchmark_Results" / "dataset_manifest.json").write_text(
        json.dumps(manifest, indent=2)
    )
    (EVIDENCE_ROOT / "10_Benchmark_Results" / "phase03_benchmark_results.json").write_text(
        json.dumps(summary, indent=2)
    )

    csv_path = EVIDENCE_ROOT / "10_Benchmark_Results" / "phase03_benchmark_results.csv"
    fieldnames = [
        "id",
        "split",
        "useCase",
        "complexity",
        "annotationStatus",
        "status",
        "surfacesDetected",
        "phase02IoU",
        "iou",
        "dice",
        "recall",
        "precision",
        "provisionalLeakageVsO",
        "provisionalLeakageVsP",
        "phase02Ms",
        "phase03Ms",
        "cacheHitMs",
        "selectionPointsValid",
    ]
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for r in records:
            if "iou" in r:
                writer.writerow({k: r.get(k) for k in fieldnames})

    print("SUMMARY:", json.dumps({k: v for k, v in summary.items() if k != "cases"}, indent=2))


if __name__ == "__main__":
    main()
