"""
Phase 04 Controlled Geometry + Indoor Floor Benchmark & Diagnostic Exporter.
Runs Grounding DINO + SAM 2.1 + Depth Anything V2 Small + RANSAC Plane & Homography
on 8 distinct indoor floor scenes + 4 controlled mathematical geometry fixtures,
exporting all 16 diagnostics per scene into INTIOSS_PHASE_04_EVIDENCE/.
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
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parents[1]
sys.path.insert(0, str(ROOT))

from app.core.config import Settings  # noqa: E402
from app.services.depth.depth_anything_provider import depth_provider  # noqa: E402
from app.services.geometry.geometry_service import geometry_service  # noqa: E402
from app.services.geometry.plane_geometry import evaluate_floor_geometry  # noqa: E402
from app.services.segmentation.grounded_sam2_provider import segmentation_provider  # noqa: E402
from app.services.segmentation.mask_utils import decode_mask_png_bytes  # noqa: E402

EVIDENCE_ROOT = Path(
    os.getenv(
        "INTIOSS_PHASE04_EVIDENCE_DIR",
        "C:/Users/DC/.gemini/antigravity/brain/66c021b9-6157-4880-a93a-64cb3a6d4113/INTIOSS_PHASE_04_EVIDENCE",
    )
)

for sub in [
    "01_Reports",
    "02_Original_Images",
    "03_Surface_Masks",
    "04_Depth_Maps",
    "05_Plane_Diagnostics",
    "06_Perspective_Grids",
    "07_Geometry_Comparisons",
    "08_Controlled_Geometry_Fixtures",
    "09_Benchmark_Results",
    "10_Browser_Screenshots",
    "11_Relevant_Source_Code",
    "12_Automated_Test_Results",
    "13_Build_Logs",
    "14_Phase05_Readiness",
]:
    (EVIDENCE_ROOT / sub).mkdir(parents=True, exist_ok=True)


INDOOR_SCENES_8 = [
    {
        "id": "01_salon_living_floor",
        "provenance": "website_asset_unverified_camera",
        "rel_path": "public/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        "use_case": "flooring",
    },
    {
        "id": "02_statuario_grey_floor",
        "provenance": "website_asset_unverified_camera",
        "rel_path": "public/images/stones/statuario/statuario-flooring.png",
        "use_case": "flooring",
    },
    {
        "id": "03_montano_pulchiano_floor",
        "provenance": "website_asset_unverified_camera",
        "rel_path": "public/images/stones/montano-pulchiano/montano-pulchiano-flooring.png",
        "use_case": "flooring",
    },
    {
        "id": "04_white_living_room_syn",
        "provenance": "synthetic_ai_fixture",
        "rel_path": "services/computer-vision/tests/fixtures/synthetic_p31/05-white-living-room.jpg",
        "use_case": "flooring",
    },
    {
        "id": "05_golden_statuario_floor",
        "provenance": "website_asset_unverified_camera",
        "rel_path": "public/images/stones/golden-statuario/golden-statuario-flooring.png",
        "use_case": "flooring",
    },
    {
        "id": "06_michael_angelo_floor",
        "provenance": "website_asset_unverified_camera",
        "rel_path": "public/images/stones/michael-angelo/michael-angelo-flooring.png",
        "use_case": "flooring",
    },
    {
        "id": "07_statuario_rb4384_floor",
        "provenance": "website_asset_unverified_camera",
        "rel_path": "public/images/stones/statuario-rb4384/statuario-rb4384-flooring.png",
        "use_case": "flooring",
    },
    {
        "id": "08_thassos_lounge_floor",
        "provenance": "website_asset_unverified_camera",
        "rel_path": "public/images/stones/thassos/thassos-flooring.png",
        "use_case": "flooring",
    },
]


def run_controlled_fixtures() -> list[dict]:
    fixtures = []
    configs = [
        ("ctrl_01_front_planar", 0.0, False, False),
        ("ctrl_02_noisy_oblique", 0.004, False, False),
        ("ctrl_03_invalid_nan_depth", 0.0, True, False),
        ("ctrl_04_upside_down_nonplanar", 0.0, False, True),
    ]
    w, h = 320, 240
    fy = w / (2.0 * np.tan(np.deg2rad(30.0)))
    cy = h / 2.0
    rgb = np.full((h, w, 3), 205, dtype=np.uint8)
    target = np.zeros((h, w), dtype=np.uint8)
    target[120:h, :] = 255
    protected = np.zeros((h, w), dtype=np.uint8)
    protected[140:185, 95:225] = 255

    for name, noise, is_nan, is_inverted in configs:
        ys = np.arange(h, dtype=np.float32)[:, None]
        if is_inverted:
            inv_d = 10.0 - 0.04 * ys
        else:
            inv_d = np.maximum(0.05, (ys - cy) / (fy * 1.5))
        depth = np.repeat(inv_d, w, axis=1).astype(np.float32)
        if noise > 0:
            depth += np.random.default_rng(11).normal(0.0, noise, size=depth.shape).astype(np.float32)
        if is_nan:
            depth[:, :] = np.nan
        valid = np.isfinite(depth).astype(np.uint8) * 255

        res = evaluate_floor_geometry(rgb, depth, valid, target, protected, "floor")
        Image.fromarray(res.new_grid_rgb).save(
            EVIDENCE_ROOT / "08_Controlled_Geometry_Fixtures" / f"{name}_grid.png"
        )
        fixtures.append(
            {
                "id": name,
                "status": res.status,
                "roundTripErrorPx": res.quality_indicators.roundTripErrorPx,
                "fullMaskCoverageRatio": res.quality_indicators.fullMaskCoverageRatio,
                "protectedLeakagePixels": res.quality_indicators.protectedLeakagePixels,
                "inlierRatio": res.plane_fit_metrics.inlierRatio if res.plane_fit_metrics else 0.0,
            }
        )
    return fixtures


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
    segmentation_provider.load_model(settings)
    depth_provider.load_model(settings)

    ctrl_results = run_controlled_fixtures()
    indoor_records = []

    for case in INDOOR_SCENES_8:
        cid = case["id"]
        img_path = REPO_ROOT / case["rel_path"]
        raw_bytes = img_path.read_bytes()
        orig_pil = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        w, h = orig_pil.size
        orig_pil.save(EVIDENCE_ROOT / "02_Original_Images" / f"{cid}.png")

        # 1. Semantic segmentation (floor + protected)
        t_seg0 = time.perf_counter()
        seg_resp = segmentation_provider.detect_surfaces(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=f"p4-seg-{cid}",
            project_id="bench-p4",
            image_id=cid,
            image_version=1,
            use_case=case["use_case"],
            requested_surface_types=["floor"],
        )
        seg_ms = round((time.perf_counter() - t_seg0) * 1000)

        if not seg_resp.surfaces:
            indoor_records.append({"id": cid, "status": "no_surface_detected", "segMs": seg_ms})
            continue

        target_s = seg_resp.surfaces[0]
        target_bytes = base64.b64decode(target_s.maskPngBase64)
        prot_bytes = (
            base64.b64decode(seg_resp.protectedMaskPngBase64)
            if seg_resp.protectedMaskPngBase64
            else None
        )

        # Save masks
        Image.open(io.BytesIO(target_bytes)).save(
            EVIDENCE_ROOT / "03_Surface_Masks" / f"{cid}_target_floor.png"
        )
        if prot_bytes:
            Image.open(io.BytesIO(prot_bytes)).save(
                EVIDENCE_ROOT / "03_Surface_Masks" / f"{cid}_protected.png"
            )

        # 2. Standalone uncached depth timing
        depth_provider._cache.clear()
        t_dep0 = time.perf_counter()
        dep_resp, depth_f32, _ = depth_provider.predict_depth(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=f"p4-dep-{cid}",
            project_id="bench-p4",
            image_id=cid,
            image_version=1,
        )
        depth_ms = round((time.perf_counter() - t_dep0) * 1000)

        # Save compressed depth array & visualizations
        np.savez_compressed(
            EVIDENCE_ROOT / "04_Depth_Maps" / f"{cid}_depth_raw.npz", depth=depth_f32
        )
        if dep_resp.grayscalePngBase64:
            Image.open(io.BytesIO(base64.b64decode(dep_resp.grayscalePngBase64))).save(
                EVIDENCE_ROOT / "04_Depth_Maps" / f"{cid}_depth_gray.png"
            )
        if dep_resp.colorizedPngBase64:
            Image.open(io.BytesIO(base64.b64decode(dep_resp.colorizedPngBase64))).save(
                EVIDENCE_ROOT / "04_Depth_Maps" / f"{cid}_depth_color.png"
            )
        if dep_resp.validDepthMaskPngBase64:
            Image.open(io.BytesIO(base64.b64decode(dep_resp.validDepthMaskPngBase64))).save(
                EVIDENCE_ROOT / "04_Depth_Maps" / f"{cid}_valid_depth.png"
            )

        # 3. Geometry estimation (reuses cached depth from step 2)
        t_geom0 = time.perf_counter()
        geom_resp = geometry_service.estimate_geometry(
            raw_image_bytes=raw_bytes,
            settings=settings,
            request_id=f"p4-geom-{cid}",
            project_id="bench-p4",
            image_id=cid,
            image_version=1,
            surface_id=target_s.surfaceId,
            surface_type="floor",
            mask_provenance="accepted_automatic",
            target_mask_bytes=target_bytes,
            protected_mask_bytes=prot_bytes,
            include_diagnostics=True,
        )
        geom_ms = round((time.perf_counter() - t_geom0) * 1000)

        # Cached geometry hit
        t_c0 = time.perf_counter()
        geom_cache_resp = geometry_service.estimate_geometry(
            raw_image_bytes=raw_bytes,
            settings=settings,
            request_id=f"p4-geom-c-{cid}",
            project_id="bench-p4-tenant2",
            image_id=cid,
            image_version=1,
            surface_id=target_s.surfaceId,
            surface_type="floor",
            mask_provenance="accepted_automatic",
            target_mask_bytes=target_bytes,
            protected_mask_bytes=prot_bytes,
            include_diagnostics=False,
        )
        cache_ms = round((time.perf_counter() - t_c0) * 1000)

        dp = geom_resp.diagnosticPreviews
        if dp:
            if dp.architecturalLinesPngBase64:
                Image.open(io.BytesIO(base64.b64decode(dp.architecturalLinesPngBase64))).save(
                    EVIDENCE_ROOT / "05_Plane_Diagnostics" / f"{cid}_lines.png"
                )
            if dp.vanishingPointsPngBase64:
                Image.open(io.BytesIO(base64.b64decode(dp.vanishingPointsPngBase64))).save(
                    EVIDENCE_ROOT / "05_Plane_Diagnostics" / f"{cid}_vps.png"
                )
            if dp.planeInliersPngBase64:
                Image.open(io.BytesIO(base64.b64decode(dp.planeInliersPngBase64))).save(
                    EVIDENCE_ROOT / "05_Plane_Diagnostics" / f"{cid}_inliers.png"
                )
            if dp.planeOutliersPngBase64:
                Image.open(io.BytesIO(base64.b64decode(dp.planeOutliersPngBase64))).save(
                    EVIDENCE_ROOT / "05_Plane_Diagnostics" / f"{cid}_outliers.png"
                )
            if dp.legacyGridPngBase64 and dp.newGridPngBase64:
                leg_im = Image.open(io.BytesIO(base64.b64decode(dp.legacyGridPngBase64)))
                new_im = Image.open(io.BytesIO(base64.b64decode(dp.newGridPngBase64)))
                leg_im.save(EVIDENCE_ROOT / "06_Perspective_Grids" / f"{cid}_legacy_grid.png")
                new_im.save(EVIDENCE_ROOT / "06_Perspective_Grids" / f"{cid}_new_grid.png")

                l_r = leg_im.resize((520, int(520 * h / w)))
                n_r = new_im.resize((520, int(520 * h / w)))
                comp = Image.new("RGB", (520 * 2 + 24, l_r.height + 24), (20, 10, 14))
                comp.paste(l_r, (8, 12))
                comp.paste(n_r, (536, 12))
                comp.save(EVIDENCE_ROOT / "07_Geometry_Comparisons" / f"{cid}_legacy_vs_new.png")

        meta_clean = geom_resp.model_copy(update={"diagnosticPreviews": None}).model_dump()
        (EVIDENCE_ROOT / "09_Benchmark_Results" / f"{cid}_metadata.json").write_text(
            json.dumps(meta_clean, indent=2)
        )

        rec = {
            "id": cid,
            "provenance": case["provenance"],
            "status": geom_resp.status,
            "method": geom_resp.geometryMethod,
            "calibrationStatus": geom_resp.calibrationStatus,
            "inlierRatio": geom_resp.planeFitMetrics.inlierRatio if geom_resp.planeFitMetrics else 0.0,
            "spatialCoverageRatio": geom_resp.planeFitMetrics.spatialCoverageRatio if geom_resp.planeFitMetrics else 0.0,
            "roundTripErrorPx": geom_resp.qualityIndicators.roundTripErrorPx,
            "fullMaskCoverageRatio": geom_resp.qualityIndicators.fullMaskCoverageRatio,
            "protectedLeakagePixels": geom_resp.qualityIndicators.protectedLeakagePixels,
            "segMs": seg_ms,
            "depthMs": depth_ms,
            "geomMs": geom_ms,
            "combinedMs": seg_ms + depth_ms + geom_ms,
            "cacheHitMs": cache_ms,
            "cacheIsolated": geom_cache_resp.geometryId != geom_resp.geometryId,
        }
        indoor_records.append(rec)
        print(
            f"[INDOOR] {cid}: status={rec['status']} inliers={rec['inlierRatio']} "
            f"cov={rec['fullMaskCoverageRatio']} rt={rec['roundTripErrorPx']}px "
            f"(seg={seg_ms}ms depth={depth_ms}ms geom={geom_ms}ms cache={cache_ms}ms)"
        )

    stop.set()
    t.join(timeout=1.0)
    peak_ram_mb = round(peak_rss[0] / (1024 * 1024), 1)

    depth_times = [r["depthMs"] for r in indoor_records if "depthMs" in r]
    geom_times = [r["geomMs"] for r in indoor_records if "geomMs" in r]
    comb_times = [r["combinedMs"] for r in indoor_records if "combinedMs" in r]

    summary = {
        "depthModel": settings.depth_model_id,
        "depthRevision": "5426e4f0f36572d16453bbda7a8389317b1bef99",
        "license": "Apache-2.0",
        "peakRamMb": peak_ram_mb,
        "medianDepthMs": round(statistics.median(depth_times)) if depth_times else 0,
        "p95DepthMs": sorted(depth_times)[min(len(depth_times) - 1, int(0.95 * len(depth_times)))] if depth_times else 0,
        "medianGeomMs": round(statistics.median(geom_times)) if geom_times else 0,
        "medianCombinedMs": round(statistics.median(comb_times)) if comb_times else 0,
        "controlledFixtures": ctrl_results,
        "indoorScenes": indoor_records,
    }
    (EVIDENCE_ROOT / "09_Benchmark_Results" / "phase04_benchmark_results.json").write_text(
        json.dumps(summary, indent=2)
    )

    csv_path = EVIDENCE_ROOT / "09_Benchmark_Results" / "phase04_benchmark_results.csv"
    fields = [
        "id",
        "provenance",
        "status",
        "method",
        "calibrationStatus",
        "inlierRatio",
        "spatialCoverageRatio",
        "roundTripErrorPx",
        "fullMaskCoverageRatio",
        "protectedLeakagePixels",
        "segMs",
        "depthMs",
        "geomMs",
        "combinedMs",
        "cacheHitMs",
    ]
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        w_csv = csv.DictWriter(f, fieldnames=fields)
        w_csv.writeheader()
        for r in indoor_records:
            w_csv.writerow({k: r.get(k) for k in fields})

    print("PHASE 04 SUMMARY:", json.dumps({k: v for k, v in summary.items() if k != "indoorScenes"}, indent=2))


if __name__ == "__main__":
    main()
