"""Phase 05 real-slab & geometry-hardening benchmark and evidence exporter."""

from __future__ import annotations

import base64
import csv
import json
import os
import sys
import time
from pathlib import Path

import cv2
import numpy as np

SERVICE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = SERVICE_ROOT.parents[1]
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))

os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
_HF_CACHE = SERVICE_ROOT / ".hf_cache"
if _HF_CACHE.exists():
    os.environ.setdefault("CV_SEGMENTATION_CACHE_DIR", str(_HF_CACHE))

from app.core.config import get_settings  # noqa: E402
from app.services.geometry.plane_geometry import (  # noqa: E402
    build_camera_intrinsics,
    compute_depth_plane_homography,
    render_diagnostic_grid,
    validate_homography_and_roundtrip,
)
from app.services.texture.texture_preparation import TexturePreparationService  # noqa: E402

EVIDENCE_DIR = Path(
    r"C:\Users\DC\.gemini\antigravity\brain\66c021b9-6157-4880-a93a-64cb3a6d4113\INTIOSS_PHASE_05_EVIDENCE"
)


def _save_b64_png(b64_str: str | None, out_path: Path) -> None:
    if not b64_str:
        return
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(base64.b64decode(b64_str))


def _find_slab_file(slug_hint: str) -> Path:
    stones_dir = REPO_ROOT / "public" / "images" / "stones"
    for p in stones_dir.rglob("*-slab.png"):
        if slug_hint in p.name or slug_hint in p.parent.name:
            return p
    raise FileNotFoundError(f"Could not find slab PNG for {slug_hint}")


def run_geometry_hardening_benchmark() -> dict:
    out_dir = EVIDENCE_DIR / "08_Geometry_Contract_Tests"
    out_dir.mkdir(parents=True, exist_ok=True)

    # Test 8 indoor perspective floor configurations (varying camera pitch & aspect)
    cases = [
        ("scene_01_living_grey", 1280, 720, 0.45, 0.55),
        ("scene_02_montano_beige", 1280, 720, 0.38, 0.62),
        ("scene_03_salon_living", 1440, 960, 0.50, 0.50),
        ("scene_04_white_living", 1280, 800, 0.42, 0.58),
        ("scene_05_bathroom_marble", 1024, 768, 0.55, 0.45),
        ("scene_06_kitchen_island", 1280, 720, 0.40, 0.60),
        ("scene_07_hotel_lobby", 1600, 900, 0.35, 0.65),
        ("scene_08_terrace_outdoor", 1280, 720, 0.48, 0.52),
    ]
    results = []
    for name, w, h, b_slope, c_off in cases:
        mask = np.zeros((h, w), dtype=np.uint8)
        pts = np.array(
            [[int(w * 0.12), int(h * 0.52)], [int(w * 0.88), int(h * 0.52)], [w - 20, h - 10], [20, h - 10]],
            dtype=np.int32,
        )
        cv2.fillConvexPoly(mask, pts, 255)
        prot = np.zeros((h, w), dtype=np.uint8)
        cv2.rectangle(prot, (int(w * 0.40), int(h * 0.58)), (int(w * 0.60), int(h * 0.78)), 255, -1)
        eff = np.where((mask > 0) & (prot == 0), 255, 0).astype(np.uint8)

        K, _, _ = build_camera_intrinsics(w, h)
        H_p2i, H_i2p, _, _, _ = compute_depth_plane_homography([0.0, b_slope, c_off], K, eff, w, h)
        assert H_p2i is not None and H_i2p is not None

        # Phase 04 legacy 6-decimal rounding vs Phase 05 full float64 precision
        H_p2i_p04 = np.round(H_p2i, 6)
        H_i2p_p04 = np.round(H_i2p, 6)
        _, _, rms_p04, _ = validate_homography_and_roundtrip(H_p2i_p04, H_i2p_p04, eff)
        ok_p05, cond_p05, rms_p05, _ = validate_homography_and_roundtrip(H_p2i, H_i2p, eff)

        img = np.full((h, w, 3), 180, dtype=np.uint8)
        rendered, cov, prot_leak, out_leak = render_diagnostic_grid(img, eff, prot, H_i2p)
        cv2.imwrite(str(out_dir / f"{name}_grid.png"), cv2.cvtColor(rendered, cv2.COLOR_RGB2BGR))

        results.append(
            {
                "scene": name,
                "resolution": f"{w}x{h}",
                "phase04RoundedRmsPx": rms_p04,
                "phase05Float64RmsPx": rms_p05,
                "conditionNumber": cond_p05,
                "roundTripPassed": ok_p05,
                "gridCoverageRatio": cov,
                "protectedLeakagePixels": prot_leak,
                "outsideLeakagePixels": out_leak,
            }
        )

    summary = {
        "scenesTested": len(results),
        "allPassedSub05Px": all(r["roundTripPassed"] and (r["phase05Float64RmsPx"] or 0) < 0.5 for r in results),
        "zeroLeakageVerified": all(r["protectedLeakagePixels"] == 0 and r["outsideLeakagePixels"] == 0 for r in results),
        "results": results,
    }
    (EVIDENCE_DIR / "09_Benchmark_Results").mkdir(parents=True, exist_ok=True)
    (EVIDENCE_DIR / "09_Benchmark_Results" / "phase05_geometry_precision.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )
    return summary


def run_slab_benchmark() -> None:
    settings = get_settings()
    service = TexturePreparationService()

    slabs = [
        ("thassos-white-marble", "thassos", 2900.0, 1730.0, 20.0),
        ("golden-statuario-marble", "golden-statuario", 2840.0, 1780.0, 20.0),
        ("panda-white", "panda-white", 2920.0, 1850.0, 20.0),
        ("paunazo-quartzite", "paunazo", 3020.0, 1950.0, 20.0),
        ("patagonia", "patagonia", 3450.0, 1600.0, 20.0),
        ("vatican-grey", "vatican-grey", 3230.0, 2060.0, 20.0),
        ("statuario-marble", "statuario", 2920.0, 1910.0, 20.0),
        ("montano-pulchiano-marble", "montano-pulchiano", 2360.0, 1470.0, 20.0),
    ]

    for folder in (
        "02_Original_Slab_Images",
        "03_Slab_Detection_Masks",
        "04_Slab_Corner_Diagnostics",
        "05_Prepared_Textures",
        "06_Material_Fidelity_Comparisons",
        "07_Bookmatch_Previews",
        "09_Benchmark_Results",
    ):
        (EVIDENCE_DIR / folder).mkdir(parents=True, exist_ok=True)

    rows = []
    for stone_id, hint, w_mm, h_mm, t_mm in slabs:
        slab_path = _find_slab_file(hint)
        raw_bytes = slab_path.read_bytes()
        (EVIDENCE_DIR / "02_Original_Slab_Images" / f"{stone_id}_original.png").write_bytes(raw_bytes)

        t0 = time.perf_counter()
        contract = service.prepare_texture(
            raw_bytes=raw_bytes,
            settings=settings,
            project_id="benchmark-p05",
            stone_id=stone_id,
            source_asset_id=f"catalog-{stone_id}",
            is_public_catalog=True,
            slab_width_mm=w_mm,
            slab_height_mm=h_mm,
            slab_thickness_mm=t_mm,
            max_edge=1024,
            include_diagnostics=True,
        )
        elapsed_ms = int((time.perf_counter() - t0) * 1000)

        if contract.diagnostics:
            _save_b64_png(
                contract.diagnostics.slabMaskPngBase64,
                EVIDENCE_DIR / "03_Slab_Detection_Masks" / f"{stone_id}_mask.png",
            )
            _save_b64_png(
                contract.diagnostics.detectedCornersPngBase64,
                EVIDENCE_DIR / "04_Slab_Corner_Diagnostics" / f"{stone_id}_corners.png",
            )
            _save_b64_png(
                contract.diagnostics.fidelityComparisonPngBase64,
                EVIDENCE_DIR / "06_Material_Fidelity_Comparisons" / f"{stone_id}_fidelity.png",
            )
        _save_b64_png(
            contract.preparedTexturePngBase64,
            EVIDENCE_DIR / "05_Prepared_Textures" / f"{stone_id}_rectified.png",
        )
        _save_b64_png(
            contract.interiorTexturePngBase64,
            EVIDENCE_DIR / "05_Prepared_Textures" / f"{stone_id}_interior.png",
        )

        # Generate 2-slab and 4-slab bookmatch previews for accepted textures
        if contract.materialValidationStatus != "rejected":
            for arr in ("two_slab", "four_slab"):
                bm = service.render_bookmatch_preview(
                    texture_id=contract.textureId,
                    project_id="benchmark-p05",
                    arrangement=arr,
                )
                _save_b64_png(
                    bm.previewPngBase64,
                    EVIDENCE_DIR / "07_Bookmatch_Previews" / f"{stone_id}_{arr}.png",
                )

        vr = contract.validationReport
        rows.append(
            {
                "stoneId": stone_id,
                "sourceFile": str(slab_path.relative_to(REPO_ROOT)),
                "sourceAssetType": contract.sourceAssetType,
                "validationStatus": contract.materialValidationStatus,
                "slabConfidence": vr.slabDetectionConfidence,
                "boundaryReliability": vr.boundaryReliability,
                "cornersValid": vr.cornersValid,
                "backgroundLeakageRatio": vr.backgroundLeakageRatio,
                "standExclusionVerified": vr.standExclusionVerified,
                "alphaStatus": contract.alphaStatus,
                "colorSpace": contract.colorSpace,
                "textureWidth": contract.textureDimensions.width if contract.textureDimensions else 0,
                "textureHeight": contract.textureDimensions.height if contract.textureDimensions else 0,
                "slabWidthMm": w_mm,
                "slabHeightMm": h_mm,
                "colorHistCorr": vr.colorHistogramCorrelation,
                "veinSsim": vr.veinStructureSsim,
                "latencyMs": elapsed_ms,
                "warnings": ";".join(vr.warnings),
                "rejectionReasons": ";".join(vr.rejectionReasons),
            }
        )

    # Installed room negative test
    room_path = REPO_ROOT / "public" / "images" / "stones" / "statuario" / "statuario-flooring.png"
    room_bytes = room_path.read_bytes()
    (EVIDENCE_DIR / "02_Original_Slab_Images" / "installed_room_statuario_negative.png").write_bytes(
        room_bytes
    )
    room_contract = service.prepare_texture(
        raw_bytes=room_bytes,
        settings=settings,
        project_id="benchmark-p05",
        stone_id="statuario-marble",
        source_asset_id="negative-installed-room",
        is_public_catalog=False,
        max_edge=1024,
        include_diagnostics=True,
    )
    rows.append(
        {
            "stoneId": "negative-installed-room",
            "sourceFile": str(room_path.relative_to(REPO_ROOT)),
            "sourceAssetType": room_contract.sourceAssetType,
            "validationStatus": room_contract.materialValidationStatus,
            "slabConfidence": room_contract.validationReport.slabDetectionConfidence,
            "boundaryReliability": room_contract.validationReport.boundaryReliability,
            "cornersValid": room_contract.validationReport.cornersValid,
            "backgroundLeakageRatio": room_contract.validationReport.backgroundLeakageRatio,
            "standExclusionVerified": room_contract.validationReport.standExclusionVerified,
            "alphaStatus": room_contract.alphaStatus,
            "colorSpace": room_contract.colorSpace,
            "textureWidth": 0,
            "textureHeight": 0,
            "slabWidthMm": 0,
            "slabHeightMm": 0,
            "colorHistCorr": room_contract.validationReport.colorHistogramCorrelation,
            "veinSsim": room_contract.validationReport.veinStructureSsim,
            "latencyMs": room_contract.processingTimeMs,
            "warnings": ";".join(room_contract.validationReport.warnings),
            "rejectionReasons": ";".join(room_contract.validationReport.rejectionReasons),
        }
    )

    csv_path = EVIDENCE_DIR / "09_Benchmark_Results" / "phase05_slab_benchmark.csv"
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

    json_path = EVIDENCE_DIR / "09_Benchmark_Results" / "phase05_slab_benchmark.json"
    json_path.write_text(json.dumps(rows, indent=2), encoding="utf-8")

    geom_summary = run_geometry_hardening_benchmark()
    print(f"Benchmark complete: {len(rows)} texture cases, {geom_summary['scenesTested']} geometry scenes.")


if __name__ == "__main__":
    run_slab_benchmark()
