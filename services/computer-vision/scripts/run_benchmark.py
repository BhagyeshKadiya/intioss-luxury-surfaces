"""
Phase 02 Real CPU Inference Benchmark & 11-Stage Diagnostic Exporter.
Executes IDEA-Research/grounding-dino-tiny + facebook/sam2.1-hiera-tiny on real INTIOSS spaces,
measures cold/warm latency and peak RAM, computes IoU/Dice/Recall against reference polygons,
and exports diagnostic PNGs into private artifact storage.
"""

import base64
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

DIAG_ROOT = Path(
    os.getenv(
        "PHASE02_DIAG_DIR",
        "C:/Users/DC/.gemini/antigravity/brain/66c021b9-6157-4880-a93a-64cb3a6d4113/phase02_diagnostics",
    )
)
DIAG_ROOT.mkdir(parents=True, exist_ok=True)


def rasterize_norm_polygon(poly: list[tuple[float, float]], w: int, h: int, excludes=None) -> np.ndarray:
    img = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(img)
    pts = [(x * w, y * h) for x, y in poly]
    if len(pts) >= 3:
        draw.polygon(pts, fill=255)
    if excludes:
        for ex in excludes:
            ex_pts = [(x * w, y * h) for x, y in ex]
            if len(ex_pts) >= 3:
                draw.polygon(ex_pts, fill=0)
    return np.array(img, dtype=np.uint8)


def compute_metrics(pred_u8: np.ndarray, ref_u8: np.ndarray) -> dict[str, float]:
    pred = pred_u8 > 127
    ref = ref_u8 > 127
    inter = int(np.logical_and(pred, ref).sum())
    union = int(np.logical_or(pred, ref).sum())
    ref_sum = int(ref.sum())
    pred_sum = int(pred.sum())
    iou = inter / union if union > 0 else 0.0
    dice = (2 * inter) / (pred_sum + ref_sum) if (pred_sum + ref_sum) > 0 else 0.0
    recall = inter / ref_sum if ref_sum > 0 else 0.0
    return {
        "iou": round(iou, 4),
        "dice": round(dice, 4),
        "recall": round(recall, 4),
    }


BENCHMARK_CASES = [
    {
        "id": "statuario-living",
        "path": REPO_ROOT / "public/images/stones/statuario/statuario-flooring.png",
        "use_case": "flooring",
        "target_type": "floor",
        "ref_poly": [(0.0, 0.54), (1.0, 0.54), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "terrace-exterior",
        "path": REPO_ROOT / "public/images/stones/thassos/thassos-flooring.png",
        "use_case": "exterior-flooring",
        "target_type": "floor",
        "ref_poly": [(0.0, 0.52), (1.0, 0.52), (1.0, 1.0), (0.0, 1.0)],
    },
    {
        "id": "panda-bedroom-wall",
        "path": REPO_ROOT / "public/images/stones/panda-white/panda-white-cladding-interior.png",
        "use_case": "wall-cladding-interior",
        "target_type": "wall",
        "ref_poly": [(0.15, 0.08), (0.85, 0.08), (0.85, 0.65), (0.15, 0.65)],
    },
]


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

    results = []
    for idx, case in enumerate(BENCHMARK_CASES):
        img_path: Path = case["path"]
        if not img_path.exists():
            results.append({"id": case["id"], "status": "MISSING_FIXTURE"})
            continue

        raw_bytes = img_path.read_bytes()
        t_inf0 = time.perf_counter()
        resp = provider.detect_surfaces(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=f"bench-{case['id']}",
            project_id="benchmark",
            image_id=case["id"],
            image_version=1,
            use_case=case["use_case"],
        )
        infer_ms = round((time.perf_counter() - t_inf0) * 1000)

        # Warm / cache hit timing
        t_cache0 = time.perf_counter()
        resp_cached = provider.detect_surfaces(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=f"bench-{case['id']}-cache",
            project_id="benchmark",
            image_id=case["id"],
            image_version=1,
            use_case=case["use_case"],
        )
        cache_ms = round((time.perf_counter() - t_cache0) * 1000)

        case_dir = DIAG_ROOT / case["id"]
        case_dir.mkdir(parents=True, exist_ok=True)
        orig_pil = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        w, h = orig_pil.size
        orig_pil.save(case_dir / "01-original-image.png")

        ref_mask = rasterize_norm_polygon(case["ref_poly"], w, h)
        Image.fromarray(ref_mask, mode="L").save(case_dir / "10-ground-truth-comparison.png")

        combined_target = np.zeros((h, w), dtype=np.uint8)
        for s in resp.surfaces:
            m = np.array(Image.open(io.BytesIO(base64.b64decode(s.maskPngBase64))).convert("L"))
            combined_target = np.maximum(combined_target, m)

        Image.fromarray(combined_target, mode="L").save(case_dir / "07-final-surface-mask.png")
        if resp.protectedMaskPngBase64:
            prot = Image.open(io.BytesIO(base64.b64decode(resp.protectedMaskPngBase64))).convert("L")
            prot.save(case_dir / "05-protected-objects-mask.png")

        # Overlay + selection point preview
        overlay_np = np.array(orig_pil).copy()
        overlay_np[combined_target > 127] = (
            overlay_np[combined_target > 127] * 0.45 + np.array([222, 185, 45]) * 0.55
        ).astype(np.uint8)
        Image.fromarray(overlay_np).save(case_dir / "08-mask-overlay-preview.png")

        sel_np = overlay_np.copy()
        for s in resp.surfaces:
            cx = int(round(s.selectionPoint.x * w))
            cy = int(round(s.selectionPoint.y * h))
            cv2.circle(sel_np, (cx, cy), max(8, w // 90), (53, 18, 30), -1)
            cv2.circle(sel_np, (cx, cy), max(8, w // 90), (222, 185, 45), 3)
        Image.fromarray(sel_np).save(case_dir / "09-selection-point-preview.png")

        # FP / FN map (Red = FP, Blue = FN, Green = TP)
        fp_fn = np.zeros((h, w, 3), dtype=np.uint8)
        tp = np.logical_and(combined_target > 127, ref_mask > 127)
        fp = np.logical_and(combined_target > 127, ref_mask <= 127)
        fn = np.logical_and(combined_target <= 127, ref_mask > 127)
        fp_fn[tp] = [40, 200, 90]
        fp_fn[fp] = [220, 50, 50]
        fp_fn[fn] = [50, 120, 230]
        Image.fromarray(fp_fn).save(case_dir / "11-false-positive-false-negative-map.png")

        metrics = compute_metrics(combined_target, ref_mask)
        results.append(
            {
                "id": case["id"],
                "useCase": case["use_case"],
                "status": resp.status,
                "surfacesDetected": len(resp.surfaces),
                "inferMs": infer_ms,
                "cacheHitMs": cache_ms,
                "cacheHitConfirmed": resp_cached.engine.cacheHit,
                "metrics": metrics,
                "selectionPoints": [s.selectionPoint.model_dump() for s in resp.surfaces],
                "protectedSubtracted": resp.surfaces[0].protectedRegionsSubtracted if resp.surfaces else [],
            }
        )

    peak_ram_mb = round(proc.memory_info().rss / (1024 * 1024), 1)
    summary = {
        "modelLoadMs": model_load_ms,
        "peakRamMb": peak_ram_mb,
        "cases": results,
    }
    (DIAG_ROOT / "benchmark_summary.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
