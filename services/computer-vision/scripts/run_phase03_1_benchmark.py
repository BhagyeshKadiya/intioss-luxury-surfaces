"""
Phase 03.1 Stabilized Benchmark & Diagnostic Exporter.
Keeps REAL photographs and SYNTHETIC AI fixtures strictly separated.
Evaluates bathroom floor, wall, and vanity independently (no class unioning),
tests scene-context negative rejection, and exports focused diagnostic evidence.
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
        "INTIOSS_PHASE03_1_EVIDENCE_DIR",
        "C:/Users/DC/.gemini/antigravity/brain/66c021b9-6157-4880-a93a-64cb3a6d4113/INTIOSS_PHASE_03_1_EVIDENCE",
    )
)

for sub in [
    "01_Reports",
    "02_Corrected_Benchmarks",
    "03_Bathroom_Surface_Comparisons",
    "04_Exterior_Facade_Diagnostics",
    "05_Negative_Scene_Tests",
    "06_Rhine_Green_Diagnostics",
    "07_Flooring_Regression_Tests",
    "08_Browser_Screenshots",
    "09_Relevant_Source_Code",
    "10_Automated_Test_Results",
    "11_Build_Logs",
    "12_Phase04_Readiness",
]:
    (EVIDENCE_ROOT / sub).mkdir(parents=True, exist_ok=True)


REAL_CASES = [
    # Bathroom class-specific (evaluated independently!)
    {
        "id": "real_bath_vatican_floor",
        "split": "dev",
        "folder": "03_Bathroom_Surface_Comparisons",
        "rel_path": "public/images/stones/vatican-grey/vatican-grey-bathroom.png",
        "use_case": "bathroom",
        "req_types": ["floor"],
        "ref_poly": [(0.0, 0.72), (1.0, 0.72), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "real_bath_vatican_wall",
        "split": "dev",
        "folder": "03_Bathroom_Surface_Comparisons",
        "rel_path": "public/images/stones/vatican-grey/vatican-grey-bathroom.png",
        "use_case": "bathroom",
        "req_types": ["wall"],
        "ref_poly": [(0.05, 0.08), (0.95, 0.08), (0.95, 0.72), (0.05, 0.72)],
    },
    {
        "id": "real_bath_golden_statuario_floor",
        "split": "dev",
        "folder": "03_Bathroom_Surface_Comparisons",
        "rel_path": "public/images/stones/golden-statuario/golden-statuario-bathroom.png",
        "use_case": "bathroom",
        "req_types": ["floor"],
        "ref_poly": [(0.0, 0.70), (1.0, 0.70), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "real_bath_golden_statuario_vanity",
        "split": "dev",
        "folder": "03_Bathroom_Surface_Comparisons",
        "rel_path": "public/images/stones/golden-statuario/golden-statuario-bathroom.png",
        "use_case": "bathroom",
        "req_types": ["vanity"],
        "ref_poly": [(0.45, 0.45), (0.95, 0.45), (0.95, 0.68), (0.45, 0.68)],
    },
    # Exterior facade regression investigation
    {
        "id": "real_dev12_stone_facade",
        "split": "regression",
        "folder": "04_Exterior_Facade_Diagnostics",
        "rel_path": "public/images/services/stone-facades.jpg",
        "use_case": "wall-cladding-exterior",
        "req_types": None,
        "ref_poly": [(0.10, 0.18), (0.90, 0.18), (0.90, 0.85), (0.10, 0.85)],
    },
    # Rhine Green corridor regression investigation
    {
        "id": "real_reg_rhine_green_wall",
        "split": "regression",
        "folder": "06_Rhine_Green_Diagnostics",
        "rel_path": "public/images/stones/rhine-green/rhine-green-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "req_types": ["wall"],
        "ref_poly": [(0.10, 0.08), (0.90, 0.08), (0.90, 0.70), (0.10, 0.70)],
    },
    # Flooring regression checks
    {
        "id": "real_floor_salon_living",
        "split": "dev",
        "folder": "07_Flooring_Regression_Tests",
        "rel_path": "public/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        "use_case": "flooring",
        "req_types": ["floor"],
        "ref_poly": [(0.0, 0.56), (1.0, 0.56), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "real_floor_statuario_grey",
        "split": "dev",
        "folder": "07_Flooring_Regression_Tests",
        "rel_path": "public/images/stones/statuario/statuario-flooring.png",
        "use_case": "flooring",
        "req_types": ["floor"],
        "ref_poly": [(0.0, 0.54), (1.0, 0.54), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "real_floor_montano_pulchiano",
        "split": "held_out",
        "folder": "07_Flooring_Regression_Tests",
        "rel_path": "public/images/stones/montano-pulchiano/montano-pulchiano-flooring.png",
        "use_case": "flooring",
        "req_types": ["floor"],
        "ref_poly": [(0.0, 0.55), (1.0, 0.55), (1.0, 1.0), (0.0, 1.0)],
    },
    # Negative scene-context rejection tests
    {
        "id": "real_neg_dining_as_exterior_cladding",
        "split": "negative",
        "folder": "05_Negative_Scene_Tests",
        "rel_path": "public/hero/Intioss_White-Travertine_Dining-Table-Top_05.webp",
        "use_case": "wall-cladding-exterior",
        "req_types": None,
        "ref_poly": [],
        "expect_rejected": True,
    },
    {
        "id": "real_neg_bedroom_as_exterior_floor",
        "split": "negative",
        "folder": "05_Negative_Scene_Tests",
        "rel_path": "public/images/stones/panda-white/panda-white-cladding-interior.png",
        "use_case": "exterior-flooring",
        "req_types": ["floor"],
        "ref_poly": [],
        "expect_rejected": True,
    },
    {
        "id": "real_neg_living_as_bathroom",
        "split": "negative",
        "folder": "05_Negative_Scene_Tests",
        "rel_path": "public/images/stones/statuario/statuario-flooring.png",
        "use_case": "bathroom",
        "req_types": ["floor"],
        "ref_poly": [],
        "expect_rejected": True,
    },
]

SYNTHETIC_CASES = [
    {
        "id": "syn_01_terrace_exterior_floor",
        "split": "synthetic_dev",
        "folder": "02_Corrected_Benchmarks",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/01-luxury-open-air-terrace.jpg",
        "use_case": "exterior-flooring",
        "req_types": ["floor"],
        "ref_poly": [(0.0, 0.55), (1.0, 0.55), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "syn_02_beachfront_restaurant_floor",
        "split": "synthetic_dev",
        "folder": "02_Corrected_Benchmarks",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/02-beachfront-restaurant.jpg",
        "use_case": "exterior-flooring",
        "req_types": ["floor"],
        "ref_poly": [(0.0, 0.52), (1.0, 0.52), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "syn_03_villa_exterior_wall",
        "split": "synthetic_dev",
        "folder": "04_Exterior_Facade_Diagnostics",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/03-luxury-villa-exterior.jpg",
        "use_case": "wall-cladding-exterior",
        "req_types": None,
        "ref_poly": [(0.15, 0.05), (0.95, 0.05), (0.95, 0.78), (0.15, 0.78)],
    },
    {
        "id": "syn_04_bathroom_floor",
        "split": "synthetic_dev",
        "folder": "03_Bathroom_Surface_Comparisons",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/04-complex-luxury-bathroom.jpg",
        "use_case": "bathroom",
        "req_types": ["floor"],
        "ref_poly": [(0.0, 0.68), (1.0, 0.68), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "syn_04_bathroom_wall",
        "split": "synthetic_dev",
        "folder": "03_Bathroom_Surface_Comparisons",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/04-complex-luxury-bathroom.jpg",
        "use_case": "bathroom",
        "req_types": ["wall"],
        "ref_poly": [(0.20, 0.05), (0.80, 0.05), (0.80, 0.68), (0.20, 0.68)],
    },
    {
        "id": "syn_04_bathroom_vanity",
        "split": "synthetic_dev",
        "folder": "03_Bathroom_Surface_Comparisons",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/04-complex-luxury-bathroom.jpg",
        "use_case": "bathroom",
        "req_types": ["vanity"],
        "ref_poly": [(0.62, 0.48), (1.0, 0.48), (1.0, 0.75), (0.62, 0.75)],
    },
    {
        "id": "syn_05_white_living_room_floor",
        "split": "synthetic_dev",
        "folder": "07_Flooring_Regression_Tests",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/05-white-living-room.jpg",
        "use_case": "flooring",
        "req_types": ["floor"],
        "ref_poly": [(0.0, 0.58), (1.0, 0.58), (1.0, 1.0), (0.0, 1.0)],
    },
    # 3 synthetic negative tests
    {
        "id": "syn_neg_01_living_as_exterior_cladding",
        "split": "synthetic_negative",
        "folder": "05_Negative_Scene_Tests",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/05-white-living-room.jpg",
        "use_case": "wall-cladding-exterior",
        "req_types": None,
        "ref_poly": [],
        "expect_rejected": True,
    },
    {
        "id": "syn_neg_02_villa_as_bathroom",
        "split": "synthetic_negative",
        "folder": "05_Negative_Scene_Tests",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/03-luxury-villa-exterior.jpg",
        "use_case": "bathroom",
        "req_types": ["floor"],
        "ref_poly": [],
        "expect_rejected": True,
    },
    {
        "id": "syn_neg_03_restaurant_as_interior_wall",
        "split": "synthetic_negative",
        "folder": "05_Negative_Scene_Tests",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/02-beachfront-restaurant.jpg",
        "use_case": "wall-cladding-interior",
        "req_types": ["wall"],
        "ref_poly": [],
        "expect_rejected": True,
    },
]


def rasterize_poly(w: int, h: int, poly: list[tuple[float, float]]) -> np.ndarray:
    img = Image.new("L", (w, h), 0)
    if poly:
        ImageDraw.Draw(img).polygon([(int(x * w), int(y * h)) for x, y in poly], fill=255)
    return (np.array(img) > 0).astype(np.uint8) * 255


def compute_iou_recall(pred: np.ndarray, gt: np.ndarray) -> tuple[float, float, float]:
    p = pred > 0
    g = gt > 0
    tp = int(np.logical_and(p, g).sum())
    fp = int(np.logical_and(p, np.logical_not(g)).sum())
    fn = int(np.logical_and(np.logical_not(p), g).sum())
    union = int(np.logical_or(p, g).sum())
    iou = tp / max(1, union) if (int(g.sum()) > 0 or int(p.sum()) > 0) else 1.0
    dice = (2 * tp) / max(1, 2 * tp + fp + fn) if (int(g.sum()) > 0 or int(p.sum()) > 0) else 1.0
    recall = tp / max(1, int(g.sum())) if int(g.sum()) > 0 else (1.0 if int(p.sum()) == 0 else 0.0)
    return (round(iou, 4), round(dice, 4), round(recall, 4))


def overlay_img(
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


def run_suite(
    cases: list[dict],
    provider: GroundedSam2SegmentationProvider,
    settings: Settings,
    dataset_kind: str,
    prev_by_id: dict[str, dict] | None = None,
) -> list[dict]:
    records = []
    rerun_ucs = {"wall-cladding-exterior", "exterior-flooring"}
    for case in cases:
        cid = case["id"]
        if (
            prev_by_id
            and cid in prev_by_id
            and case["use_case"] not in rerun_ucs
            and not case.get("expect_rejected", False)
        ):
            records.append(prev_by_id[cid])
            print(f"[{dataset_kind}] Reusing {cid}: P3.1={prev_by_id[cid]['p31IoU']}")
            continue
        img_path = REPO_ROOT / case["rel_path"]
        raw_bytes = img_path.read_bytes()
        orig_pil = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        w, h = orig_pil.size
        gt = rasterize_poly(w, h, case["ref_poly"])

        # Phase 03 baseline (enable_refinement=False for clean comparison on non-negative)
        resp_p3 = provider.detect_surfaces(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=f"p3-{cid}",
            project_id="bench-p3",
            image_id=cid,
            image_version=1,
            use_case=case["use_case"],
            requested_surface_types=case["req_types"],
            enable_refinement=False,
            include_diagnostics=True,
        )
        p3_mask = np.zeros((h, w), dtype=np.uint8)
        for s in resp_p3.surfaces:
            p3_mask = np.maximum(p3_mask, decode_mask_png_bytes(base64.b64decode(s.maskPngBase64)))

        # Phase 03.1 stabilized (enable_refinement=True + scene context + per-surface validation)
        resp_p31 = provider.detect_surfaces(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=f"p31-{cid}",
            project_id="bench-p31",
            image_id=cid,
            image_version=1,
            use_case=case["use_case"],
            requested_surface_types=case["req_types"],
            enable_refinement=True,
            include_diagnostics=True,
        )
        p31_mask = np.zeros((h, w), dtype=np.uint8)
        for s in resp_p31.surfaces:
            p31_mask = np.maximum(p31_mask, decode_mask_png_bytes(base64.b64decode(s.maskPngBase64)))

        p3_iou, _, _ = compute_iou_recall(p3_mask, gt)
        p31_iou, p31_dice, p31_rec = compute_iou_recall(p31_mask, gt)

        expect_rej = bool(case.get("expect_rejected", False))
        rejected_cleanly = len(resp_p31.surfaces) == 0

        # Export focused comparison + diagnostic overlay
        out_dir = EVIDENCE_ROOT / case["folder"]
        pos_pts = resp_p31.diagnostics.positivePoints if resp_p31.diagnostics else []
        neg_pts = resp_p31.diagnostics.negativePoints if resp_p31.diagnostics else []
        sel_pts = [s.selectionPoint for s in resp_p31.surfaces]

        ov_p3 = overlay_img(orig_pil, p3_mask, [], [], [], color=(245, 158, 11)).resize((480, int(480 * h / w)))
        ov_p31 = overlay_img(orig_pil, p31_mask, pos_pts, neg_pts, sel_pts, color=(16, 185, 129)).resize((480, int(480 * h / w)))
        comp = Image.new("RGB", (480 * 2 + 24, ov_p3.height + 24), (20, 10, 14))
        comp.paste(ov_p3, (8, 12))
        comp.paste(ov_p31, (496, 12))
        comp.save(out_dir / f"{cid}_p3_vs_p31.png")

        if resp_p31.protectedMaskPngBase64:
            prot_m = decode_mask_png_bytes(base64.b64decode(resp_p31.protectedMaskPngBase64))
            Image.fromarray(prot_m, mode="L").save(out_dir / f"{cid}_protected.png")
        Image.fromarray(p31_mask, mode="L").save(out_dir / f"{cid}_final_mask.png")

        rec = {
            "id": cid,
            "dataset": dataset_kind,
            "split": case["split"],
            "useCase": case["use_case"],
            "requestedTypes": case["req_types"] or ["auto"],
            "annotationStatus": "PROVISIONAL",
            "sceneContext": resp_p31.sceneContext,
            "status": resp_p31.status,
            "warnings": resp_p31.warnings,
            "surfacesCount": len(resp_p31.surfaces),
            "expectRejected": expect_rej,
            "rejectedCleanly": rejected_cleanly if expect_rej else None,
            "p3BaselineIoU": p3_iou,
            "p31IoU": p31_iou,
            "p31Dice": p31_dice,
            "p31Recall": p31_rec,
            "p31Ms": resp_p31.processingTimeMs,
        }
        records.append(rec)
        print(
            f"[{dataset_kind}] {cid}: scene={resp_p31.sceneContext} status={resp_p31.status} "
            f"surfs={len(resp_p31.surfaces)} P3={p3_iou} -> P3.1={p31_iou} ({resp_p31.processingTimeMs}ms)"
        )
    return records


def main() -> None:
    proc = psutil.Process(os.getpid())
    peak_rss = [proc.memory_info().rss]
    stop = threading.Event()

    def _poll() -> None:
        while not stop.is_set():
            rss = proc.memory_info().rss
            if rss > peak_rss[0]:
                peak_rss[0] = rss
            time.sleep(0.05)

    t = threading.Thread(target=_poll, daemon=True)
    t.start()

    settings = Settings(segmentation_cache_dir=str(ROOT / ".hf_cache"), cpu_threads=4)
    provider = GroundedSam2SegmentationProvider()
    provider.configure_cache(settings.cache_max_entries, settings.cache_ttl_seconds)
    provider.load_model(settings)

    prev_by_id: dict[str, dict] = {}
    prev_path = EVIDENCE_ROOT / "02_Corrected_Benchmarks" / "phase03_1_benchmark_results.json"
    if os.getenv("PHASE03_1_REUSE_UNCHANGED") == "1" and prev_path.exists():
        prev_data = json.loads(prev_path.read_text(encoding="utf-8"))
        for r in prev_data.get("realCases", []) + prev_data.get("syntheticCases", []):
            prev_by_id[r["id"]] = r

    real_records = run_suite(REAL_CASES, provider, settings, "real_photograph", prev_by_id)
    syn_records = run_suite(SYNTHETIC_CASES, provider, settings, "synthetic_ai_fixture", prev_by_id)

    stop.set()
    t.join(timeout=1.0)
    peak_ram_mb = round(peak_rss[0] / (1024 * 1024), 1)

    all_recs = real_records + syn_records
    latencies = [r["p31Ms"] for r in all_recs]
    real_neg = [r for r in real_records if r["expectRejected"]]
    syn_neg = [r for r in syn_records if r["expectRejected"]]

    summary = {
        "annotationStatus": "PROVISIONAL",
        "peakRamMb": peak_ram_mb,
        "medianUncachedMs": round(statistics.median(latencies)),
        "realNegativeRejectionRate": f"{sum(1 for r in real_neg if r['rejectedCleanly'])}/{len(real_neg)}",
        "syntheticNegativeRejectionRate": f"{sum(1 for r in syn_neg if r['rejectedCleanly'])}/{len(syn_neg)}",
        "realCases": real_records,
        "syntheticCases": syn_records,
    }
    (EVIDENCE_ROOT / "02_Corrected_Benchmarks" / "phase03_1_benchmark_results.json").write_text(
        json.dumps(summary, indent=2)
    )

    csv_path = EVIDENCE_ROOT / "02_Corrected_Benchmarks" / "phase03_1_benchmark_results.csv"
    fields = [
        "id",
        "dataset",
        "split",
        "useCase",
        "annotationStatus",
        "sceneContext",
        "status",
        "surfacesCount",
        "expectRejected",
        "rejectedCleanly",
        "p3BaselineIoU",
        "p31IoU",
        "p31Dice",
        "p31Recall",
        "p31Ms",
    ]
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        w_csv = csv.DictWriter(f, fieldnames=fields)
        w_csv.writeheader()
        for r in all_recs:
            w_csv.writerow({k: r.get(k) for k in fields})

    print("PHASE 03.1 SUMMARY:", json.dumps({k: v for k, v in summary.items() if "Cases" not in k}, indent=2))


if __name__ == "__main__":
    main()
