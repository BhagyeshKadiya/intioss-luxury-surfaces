"""
Phase 02 Evidence Package Generator (12-Image Real AI Benchmark + Diagnostic Exports).
Executes IDEA-Research/grounding-dino-tiny + facebook/sam2.1-hiera-tiny on 12 approved INTIOSS
architectural photographs and writes organized evidence into INTIOSS_PHASE_02_EVIDENCE/.
"""

import base64
import csv
import io
import json
import os
import sys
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
from app.services.segmentation.taxonomy import APPLICATION_RULES, map_raw_label_to_taxonomy, normalize_use_case_key  # noqa: E402

EVIDENCE_ROOT = Path(
    os.getenv(
        "INTIOSS_EVIDENCE_DIR",
        "C:/Users/DC/.gemini/antigravity/brain/66c021b9-6157-4880-a93a-64cb3a6d4113/INTIOSS_PHASE_02_EVIDENCE",
    )
)

for sub in [
    "01_Reports",
    "02_Original_Images",
    "03_Semantic_Maps",
    "04_Binary_Masks",
    "05_Protected_Object_Masks",
    "06_Detection_Overlays",
    "07_Legacy_vs_AI_Comparison",
    "08_Benchmark_Results",
    "09_Browser_Screenshots",
    "10_Browser_Demo",
    "11_Relevant_Source_Code",
    "12_Test_Results",
]:
    (EVIDENCE_ROOT / sub).mkdir(parents=True, exist_ok=True)


# 12 distinct approved architectural scenes from INTIOSS catalog & space library
BENCHMARK_12 = [
    {
        "id": "01_salon_living_floor",
        "rel_path": "public/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        "use_case": "flooring",
        "scene_type": "Complex Interior Living Room",
        "ref_poly": [(0.0, 0.56), (1.0, 0.56), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "02_statuario_grey_marble_floor",
        "rel_path": "public/images/stones/statuario/statuario-flooring.png",
        "use_case": "flooring",
        "scene_type": "Grey Veined Marble Living Room",
        "ref_poly": [(0.0, 0.54), (1.0, 0.54), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "03_terrace_exterior_floor",
        "rel_path": "public/images/stones/thassos/thassos-flooring.png",
        "use_case": "exterior-flooring",
        "scene_type": "Lounge / Terrace Flooring",
        "ref_poly": [(0.0, 0.52), (1.0, 0.52), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "04_panda_bedroom_wall",
        "rel_path": "public/images/stones/panda-white/panda-white-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "High-Contrast Veined Feature Wall",
        "ref_poly": [(0.08, 0.08), (0.92, 0.08), (0.92, 0.65), (0.08, 0.65)],
    },
    {
        "id": "05_ocean_waves_bedroom_wall",
        "rel_path": "public/images/stones/ocean-waves/ocean-waves-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "Cove-Lit Bedroom Wall",
        "ref_poly": [(0.12, 0.08), (0.88, 0.08), (0.88, 0.65), (0.12, 0.65)],
    },
    {
        "id": "06_patagonia_bathroom_wall",
        "rel_path": "public/images/stones/patagonia/patagonia-bathroom.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "Master Bathroom Wall",
        "ref_poly": [(0.05, 0.08), (0.95, 0.08), (0.95, 0.72), (0.05, 0.72)],
    },
    {
        "id": "07_vatican_shower_floor",
        "rel_path": "public/images/stones/vatican-grey/vatican-grey-bathroom.png",
        "use_case": "flooring",
        "scene_type": "Walk-In Bathroom Floor",
        "ref_poly": [(0.0, 0.68), (1.0, 0.68), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "08_amazon_green_living_wall",
        "rel_path": "public/images/stones/amazon-green/amazon-green-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "scene_type": "Exotic Green Feature Wall",
        "ref_poly": [(0.10, 0.08), (0.90, 0.08), (0.90, 0.72), (0.10, 0.72)],
    },
    {
        "id": "09_golden_statuario_flooring",
        "rel_path": "public/images/stones/golden-statuario/golden-statuario-flooring.png",
        "use_case": "flooring",
        "scene_type": "Open Living Room Floor",
        "ref_poly": [(0.0, 0.55), (1.0, 0.55), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "10_michael_angelo_flooring",
        "rel_path": "public/images/stones/michael-angelo/michael-angelo-flooring.png",
        "use_case": "flooring",
        "scene_type": "Contemporary Architectural Floor",
        "ref_poly": [(0.0, 0.55), (1.0, 0.55), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "11_golden_statuario_bathroom",
        "rel_path": "public/images/stones/golden-statuario/golden-statuario-bathroom.png",
        "use_case": "flooring",
        "scene_type": "Luxury Bathroom Floor",
        "ref_poly": [(0.0, 0.66), (1.0, 0.66), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "12_montano_pulchiano_flooring",
        "rel_path": "public/images/stones/montano-pulchiano/montano-pulchiano-flooring.png",
        "use_case": "flooring",
        "scene_type": "Modern Salon Marble Floor",
        "ref_poly": [(0.0, 0.55), (1.0, 0.55), (1.0, 1.0), (0.0, 1.0)],
    },
]

PALETTE = {
    "floor": (222, 185, 45),
    "wall": (90, 29, 47),
    "sky": (70, 165, 240),
    "sofa": (220, 90, 90),
    "chair": (240, 130, 60),
    "table": (170, 110, 60),
    "rug": (150, 90, 200),
    "plant": (50, 175, 85),
    "tree": (35, 140, 65),
    "window": (100, 210, 220),
    "glass": (120, 225, 235),
    "railing": (180, 180, 190),
    "cabinet": (140, 95, 75),
    "bed": (200, 120, 160),
    "door": (130, 85, 45),
    "ceiling": (200, 200, 210),
    "fixture": (255, 215, 120),
}


def rasterize_norm_polygon(poly: list[tuple[float, float]], w: int, h: int) -> np.ndarray:
    img = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(img)
    pts = [(x * w, y * h) for x, y in poly]
    if len(pts) >= 3:
        draw.polygon(pts, fill=255)
    return np.array(img, dtype=np.uint8)


def compute_metrics(pred_u8: np.ndarray, ref_u8: np.ndarray, prot_u8: np.ndarray) -> dict[str, float]:
    pred = pred_u8 > 127
    ref = ref_u8 > 127
    prot = prot_u8 > 127
    inter = int(np.logical_and(pred, ref).sum())
    union = int(np.logical_or(pred, ref).sum())
    ref_sum = int(ref.sum())
    pred_sum = int(pred.sum())
    prot_sum = int(prot.sum())
    leak = int(np.logical_and(pred, prot).sum())
    return {
        "iou": round(inter / union, 4) if union > 0 else 0.0,
        "dice": round((2 * inter) / (pred_sum + ref_sum), 4) if (pred_sum + ref_sum) > 0 else 0.0,
        "recall": round(inter / ref_sum, 4) if ref_sum > 0 else 0.0,
        "protected_leakage_ratio": round(leak / prot_sum, 6) if prot_sum > 0 else 0.0,
    }


def main():
    proc = psutil.Process(os.getpid())
    settings = Settings(
        segmentation_cache_dir=str(ROOT / ".hf_cache"),
        cpu_threads=4,
    )
    provider = GroundedSam2SegmentationProvider()

    t_load0 = time.perf_counter()
    provider.load_model(settings)
    model_load_ms = round((time.perf_counter() - t_load0) * 1000)

    existing_by_id = {}
    summary_path = EVIDENCE_ROOT / "08_Benchmark_Results" / "benchmark_results.json"
    if summary_path.exists():
        try:
            prev = json.loads(summary_path.read_text(encoding="utf-8"))
            for item in prev.get("cases", []):
                if "iou" in item and (EVIDENCE_ROOT / "06_Detection_Overlays" / f"{item['id']}_overlay.png").exists():
                    existing_by_id[item["id"]] = item
        except Exception:
            pass

    records = []
    for case in BENCHMARK_12:
        cid = case["id"]
        if cid in existing_by_id:
            records.append(existing_by_id[cid])
            print(f"Reusing completed {cid}: IoU={existing_by_id[cid]['iou']}")
            continue
        img_path = REPO_ROOT / case["rel_path"]
        if not img_path.exists():
            print(f"SKIPPING missing image: {img_path}")
            records.append({"id": cid, "status": "MISSING_FIXTURE", "path": case["rel_path"]})
            continue

        raw_bytes = img_path.read_bytes()
        orig_pil = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        w, h = orig_pil.size
        orig_pil.save(EVIDENCE_ROOT / "02_Original_Images" / f"{cid}.png")

        # Run real AI inference (cold for this image)
        t0 = time.perf_counter()
        resp = provider.detect_surfaces(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=f"ev-{cid}",
            project_id="evidence-pkg",
            image_id=cid,
            image_version=1,
            use_case=case["use_case"],
        )
        cold_ms = round((time.perf_counter() - t0) * 1000)

        # Warm / cache hit timing
        t1 = time.perf_counter()
        resp_warm = provider.detect_surfaces(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=f"ev-{cid}-warm",
            project_id="evidence-pkg",
            image_id=cid,
            image_version=1,
            use_case=case["use_case"],
        )
        warm_ms = round((time.perf_counter() - t1) * 1000)

        # Target mask + floor/wall masks + protected mask
        target_mask = np.zeros((h, w), dtype=np.uint8)
        floor_mask = np.zeros((h, w), dtype=np.uint8)
        wall_mask = np.zeros((h, w), dtype=np.uint8)

        for s in resp.surfaces:
            m = np.array(Image.open(io.BytesIO(base64.b64decode(s.maskPngBase64))).convert("L"))
            target_mask = np.maximum(target_mask, m)
            if s.surfaceType == "floor":
                floor_mask = np.maximum(floor_mask, m)
            elif s.surfaceType in ("wall", "exterior_wall"):
                wall_mask = np.maximum(wall_mask, m)

        prot_mask = (
            np.array(Image.open(io.BytesIO(base64.b64decode(resp.protectedMaskPngBase64))).convert("L"))
            if resp.protectedMaskPngBase64
            else np.zeros((h, w), dtype=np.uint8)
        )

        # 03_Semantic_Maps (target + protected color-coded)
        sem_map = np.zeros((h, w, 3), dtype=np.uint8)
        sem_map[prot_mask > 127] = (210, 75, 75)
        target_color = PALETTE.get(
            "floor" if "floor" in case["use_case"] else "wall", (222, 185, 45)
        )
        sem_map[target_mask > 127] = target_color
        Image.fromarray(sem_map).save(EVIDENCE_ROOT / "03_Semantic_Maps" / f"{cid}_semantic_map.png")

        # 04_Binary_Masks
        Image.fromarray(floor_mask, mode="L").save(EVIDENCE_ROOT / "04_Binary_Masks" / f"{cid}_floor_mask.png")
        Image.fromarray(wall_mask, mode="L").save(EVIDENCE_ROOT / "04_Binary_Masks" / f"{cid}_wall_mask.png")
        Image.fromarray(target_mask, mode="L").save(EVIDENCE_ROOT / "04_Binary_Masks" / f"{cid}_final_target_mask.png")

        ref_mask = rasterize_norm_polygon(case["ref_poly"], w, h)
        Image.fromarray(ref_mask, mode="L").save(EVIDENCE_ROOT / "04_Binary_Masks" / f"{cid}_reference_mask.png")

        fp_fn = np.zeros((h, w, 3), dtype=np.uint8)
        tp = np.logical_and(target_mask > 127, ref_mask > 127)
        fp = np.logical_and(target_mask > 127, ref_mask <= 127)
        fn = np.logical_and(target_mask <= 127, ref_mask > 127)
        fp_fn[tp] = [40, 200, 90]
        fp_fn[fp] = [220, 50, 50]
        fp_fn[fn] = [50, 120, 230]
        Image.fromarray(fp_fn).save(EVIDENCE_ROOT / "04_Binary_Masks" / f"{cid}_fp_fn_map.png")

        # 05_Protected_Object_Masks
        Image.fromarray(prot_mask, mode="L").save(
            EVIDENCE_ROOT / "05_Protected_Object_Masks" / f"{cid}_protected_mask.png"
        )

        # 06_Detection_Overlays (overlay + selection point)
        overlay = np.array(orig_pil).copy()
        overlay[target_mask > 127] = (
            overlay[target_mask > 127] * 0.45 + np.array([222, 185, 45]) * 0.55
        ).astype(np.uint8)
        for s in resp.surfaces:
            cx = int(round(s.selectionPoint.x * w))
            cy = int(round(s.selectionPoint.y * h))
            cv2.circle(overlay, (cx, cy), max(9, w // 80), (53, 18, 30), -1)
            cv2.circle(overlay, (cx, cy), max(9, w // 80), (222, 185, 45), 3)
        Image.fromarray(overlay).save(EVIDENCE_ROOT / "06_Detection_Overlays" / f"{cid}_overlay.png")

        metrics = compute_metrics(target_mask, ref_mask, prot_mask)
        records.append(
            {
                "id": cid,
                "sceneType": case["scene_type"],
                "useCase": case["use_case"],
                "imagePath": case["rel_path"],
                "width": w,
                "height": h,
                "status": resp.status,
                "surfacesDetected": len(resp.surfaces),
                "coldInferMs": cold_ms,
                "warmCacheHitMs": warm_ms,
                "cacheHitConfirmed": resp_warm.engine.cacheHit,
                "iou": metrics["iou"],
                "dice": metrics["dice"],
                "recall": metrics["recall"],
                "protectedLeakageRatio": metrics["protected_leakage_ratio"],
                "selectionPoints": [s.selectionPoint.model_dump() for s in resp.surfaces],
                "protectedSubtracted": resp.surfaces[0].protectedRegionsSubtracted if resp.surfaces else [],
            }
        )
        print(f"Completed {cid}: IoU={metrics['iou']} Recall={metrics['recall']} ({cold_ms}ms)")

    peak_ram_mb = round(proc.memory_info().rss / (1024 * 1024), 1)
    floor_cases = [r for r in records if r.get("useCase") in ("flooring", "exterior-flooring") and "iou" in r]
    wall_cases = [r for r in records if "wall" in r.get("useCase", "") and "iou" in r]

    summary = {
        "modelLoadMs": model_load_ms,
        "peakRamMb": peak_ram_mb,
        "detectorModel": settings.detector_model_id,
        "segmentationModel": settings.segmentation_model_id,
        "license": "Apache-2.0",
        "device": settings.segmentation_device,
        "totalCases": len(records),
        "meanFloorIoU": round(sum(r["iou"] for r in floor_cases) / max(1, len(floor_cases)), 4),
        "meanFloorRecall": round(sum(r["recall"] for r in floor_cases) / max(1, len(floor_cases)), 4),
        "meanWallIoU": round(sum(r["iou"] for r in wall_cases) / max(1, len(wall_cases)), 4),
        "meanWallRecall": round(sum(r["recall"] for r in wall_cases) / max(1, len(wall_cases)), 4),
        "cases": records,
    }

    (EVIDENCE_ROOT / "08_Benchmark_Results" / "benchmark_results.json").write_text(
        json.dumps(summary, indent=2)
    )

    # Write CSV
    csv_path = EVIDENCE_ROOT / "08_Benchmark_Results" / "benchmark_results.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "id",
                "sceneType",
                "useCase",
                "width",
                "height",
                "status",
                "surfacesDetected",
                "coldInferMs",
                "warmCacheHitMs",
                "iou",
                "dice",
                "recall",
                "protectedLeakageRatio",
            ],
        )
        writer.writeheader()
        for r in records:
            if "iou" in r:
                writer.writerow({k: r[k] for k in writer.fieldnames})

    print("SUMMARY:", json.dumps({k: v for k, v in summary.items() if k != "cases"}, indent=2))


if __name__ == "__main__":
    main()
