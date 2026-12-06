"""Phase 07 Benchmark: Track A (Reference Isolation), Track B (Automatic 8+ Rooms), Paired Leakage, Finishes & RSS."""

from __future__ import annotations

import base64
import csv
import ctypes
import hashlib
import io
import json
import os
import statistics
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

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
from app.services.depth.depth_anything_provider import depth_provider  # noqa: E402
from app.services.geometry.plane_geometry import (  # noqa: E402
    build_camera_intrinsics,
    compute_depth_plane_homography,
    evaluate_floor_geometry,
)
from app.services.lighting.color_pipeline import linear_to_srgb, srgb_to_linear  # noqa: E402
from app.services.lighting.illumination_estimator import estimate_diffuse_illumination  # noqa: E402
from app.services.rendering.precision_renderer import rendering_service  # noqa: E402
from app.services.segmentation.grounded_sam2_provider import segmentation_provider  # noqa: E402
from app.services.texture.catalog_registry import (  # noqa: E402
    CANONICAL_CATALOG_SLABS,
    get_canonical_slab_path,
)
from app.services.texture.texture_preparation import texture_service  # noqa: E402

EVIDENCE_DIR = Path(
    r"C:\Users\DC\.gemini\antigravity\brain\66c021b9-6157-4880-a93a-64cb3a6d4113\INTIOSS_PHASE_07_EVIDENCE"
)


def _get_process_rss_mb() -> float:
    """Reads actual Windows process WorkingSetSize (RSS) in MB via kernel32/psapi."""
    try:
        class PROCESS_MEMORY_COUNTERS(ctypes.Structure):
            _fields_ = [
                ("cb", ctypes.c_ulong),
                ("PageFaultCount", ctypes.c_ulong),
                ("PeakWorkingSetSize", ctypes.c_size_t),
                ("WorkingSetSize", ctypes.c_size_t),
                ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
                ("QuotaPagedPoolUsage", ctypes.c_size_t),
                ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
                ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
                ("PagefileUsage", ctypes.c_size_t),
                ("PeakPagefileUsage", ctypes.c_size_t),
            ]

        pmc = PROCESS_MEMORY_COUNTERS()
        pmc.cb = ctypes.sizeof(PROCESS_MEMORY_COUNTERS)
        h_proc = ctypes.windll.kernel32.GetCurrentProcess()
        if ctypes.windll.psapi.GetProcessMemoryInfo(h_proc, ctypes.byref(pmc), pmc.cb):
            return round(pmc.PeakWorkingSetSize / (1024 * 1024), 2)
    except Exception:
        pass
    return 0.0


def _save_b64(b64_str: str | None, out_path: Path) -> None:
    if not b64_str:
        return
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(base64.b64decode(b64_str))


def _save_rgb(rgb: np.ndarray, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgb, mode="RGB").save(out_path, format="PNG")


def _find_indoor_scenes() -> list[tuple[str, Path]]:
    candidates = [
        ("statuario_grey_living", REPO_ROOT / "public" / "images" / "stones" / "statuario" / "statuario-flooring.png"),
        ("montano_pulchiano_living", REPO_ROOT / "public" / "images" / "stones" / "montano-pulchiano" / "montano-pulchiano-flooring.png"),
        ("thassos_lounge", REPO_ROOT / "public" / "images" / "stones" / "thassos" / "thassos-flooring.png"),
        ("golden_statuario_living", REPO_ROOT / "public" / "images" / "stones" / "golden-statuario" / "golden-statuario-flooring.png"),
        ("michael_angelo_living", REPO_ROOT / "public" / "images" / "stones" / "michael-angelo" / "michael-angelo-flooring.png"),
        ("montano_86978_living", REPO_ROOT / "public" / "images" / "stones" / "montano-pulchiano-86978" / "montano-pulchiano-86978-flooring.png"),
        ("statuario_rb4384_living", REPO_ROOT / "public" / "images" / "stones" / "statuario-rb4384" / "statuario-rb4384-flooring.png"),
        ("statuario_rb599a_living", REPO_ROOT / "public" / "images" / "stones" / "statuario-rb599a" / "statuario-rb599a-flooring.png"),
        ("grand_salon_hero", REPO_ROOT / "public" / "hero" / "Intioss_Golden-Statuario_Living-Room-Flooring_03.webp"),
        ("vatican_grey_living", REPO_ROOT / "public" / "images" / "stones" / "vatican-grey" / "vatican-grey-flooring.png"),
    ]
    return [(n, p) for n, p in candidates if p.exists()]


def run_benchmark() -> None:
    settings = get_settings()
    for sub in (
        "02_Original_Rooms",
        "03_Original_Stone_References",
        "04_Prepared_Textures",
        "05_Surface_And_Protected_Masks",
        "06_Unlit_Baseline",
        "07_Illumination_Maps",
        "08_Contact_Shadow_Maps",
        "09_Ambient_Occlusion_Maps",
        "10_Reflection_Maps",
        "11_Final_Lit_Renderings",
        "12_Unlit_Vs_Lit_Comparisons",
        "13_Finish_Comparisons",
        "14_Old_Vein_Leakage_Tests",
        "15_Material_Switching_Tests",
        "16_Benchmark_Results",
    ):
        (EVIDENCE_DIR / sub).mkdir(parents=True, exist_ok=True)

    # 1. Prepare canonical stone textures
    stones = [
        "thassos-white-marble",
        "golden-statuario-marble",
        "statuario-marble",
        "montano-pulchiano-marble",
        "panda-white",
        "paunazo-quartzite",
        "patagonia",
        "vatican-grey",
    ]
    prepared: dict[str, str] = {}
    for slug in stones:
        p = get_canonical_slab_path(slug)
        assert p is not None
        raw = p.read_bytes()
        (EVIDENCE_DIR / "03_Original_Stone_References" / f"{slug}_slab.png").write_bytes(raw)
        m = CANONICAL_CATALOG_SLABS[slug]
        c = texture_service.prepare_texture(
            raw, settings, "bench-p07", slug, f"catalog-{slug}", True,
            m["widthMm"], m["heightMm"], m["thicknessMm"], 1024, False
        )
        _save_b64(c.preparedTexturePngBase64, EVIDENCE_DIR / "04_Prepared_Textures" / f"{slug}_prepared.png")
        prepared[slug] = c.textureId

    # 2. Track A (Independent Controlled Reference Fixtures: Paired Old-Vein Leakage + Cache-Disabled Switching)
    w_c, h_c = 640, 480
    target_c = np.zeros((h_c, w_c), dtype=np.uint8)
    cv2.fillConvexPoly(target_c, np.array([[40, 230], [w_c - 40, 230], [w_c - 5, h_c - 5], [5, h_c - 5]], dtype=np.int32), 255)
    prot_c = np.zeros((h_c, w_c), dtype=np.uint8)
    cv2.rectangle(prot_c, (220, 270), (420, 400), 255, -1)
    eff_c = np.where((target_c > 0) & (prot_c == 0), 255, 0).astype(np.uint8)
    gx = np.linspace(1.14, 0.86, w_c, dtype=np.float32)[None, :]
    gy = np.linspace(0.94, 1.06, h_c, dtype=np.float32)[:, None]
    true_illum = np.broadcast_to(gx * gy, (h_c, w_c)).copy()

    plain = np.full((h_c, w_c, 3), 195, dtype=np.uint8)
    veined = plain.copy()
    for k in range(-4, 16):
        cv2.line(veined, (k * 55, 230), (k * 55 + 180, h_c - 1), (35, 40, 48), 7)
    tiled = plain.copy()
    for x in range(50, w_c, 75):
        cv2.line(tiled, (x, 230), (x, h_c - 1), (60, 62, 68), 3)

    orig_veined = linear_to_srgb(np.clip(srgb_to_linear(veined) * true_illum[:, :, None], 0, 1))
    orig_tiled = linear_to_srgb(np.clip(srgb_to_linear(tiled) * true_illum[:, :, None], 0, 1))
    orig_plain = linear_to_srgb(np.clip(srgb_to_linear(plain) * true_illum[:, :, None], 0, 1))

    K_c, _, _ = build_camera_intrinsics(w_c, h_c)
    H_p2i_c, H_i2p_c, _, _, _ = compute_depth_plane_homography([0.0, 0.45, 0.55], K_c, eff_c, w_c, h_c)
    assert H_p2i_c is not None and H_i2p_c is not None

    solid_tex = np.tile(np.array([240, 236, 228], dtype=np.uint8), (256, 256, 1))
    lit_v = rendering_service.generate_render(
        orig_veined, "pv-1", target_c, prot_c, H_p2i_c, H_i2p_c, "bench-p07", "pv", 1, "s1", "floor",
        "uniform", "tex-u", 1, "g1", 1, lighting_mode="lit_precision_preview", disable_cache=True,
        include_diagnostics=True, override_texture_rgb=solid_tex
    )
    lit_t = rendering_service.generate_render(
        orig_tiled, "pt-1", target_c, prot_c, H_p2i_c, H_i2p_c, "bench-p07", "pt", 1, "s1", "floor",
        "uniform", "tex-u", 1, "g1", 1, lighting_mode="lit_precision_preview", disable_cache=True,
        include_diagnostics=True, override_texture_rgb=solid_tex
    )
    lit_p = rendering_service.generate_render(
        orig_plain, "pp-1", target_c, prot_c, H_p2i_c, H_i2p_c, "bench-p07", "pp", 1, "s1", "floor",
        "uniform", "tex-u", 1, "g1", 1, lighting_mode="lit_precision_preview", disable_cache=True,
        include_diagnostics=True, override_texture_rgb=solid_tex
    )
    _save_rgb(orig_veined, EVIDENCE_DIR / "14_Old_Vein_Leakage_Tests" / "01_paired_veined_original.png")
    _save_rgb(orig_tiled, EVIDENCE_DIR / "14_Old_Vein_Leakage_Tests" / "02_paired_tiled_original.png")
    _save_b64(lit_v.renderedPngBase64, EVIDENCE_DIR / "14_Old_Vein_Leakage_Tests" / "03_paired_veined_lit_uniform.png")
    _save_b64(lit_t.renderedPngBase64, EVIDENCE_DIR / "14_Old_Vein_Leakage_Tests" / "04_paired_tiled_lit_uniform.png")
    _save_b64(lit_p.renderedPngBase64, EVIDENCE_DIR / "14_Old_Vein_Leakage_Tests" / "05_paired_plain_lit_uniform.png")

    est_v = estimate_diffuse_illumination(orig_veined, eff_c)
    est_p = estimate_diffuse_illumination(orig_plain, eff_c)
    eff_b = eff_c > 0
    vein_mae = float(np.mean(np.abs(est_v.diffuse_map_rgb.mean(axis=2)[eff_b] - est_p.diffuse_map_rgb.mean(axis=2)[eff_b])))

    # Cache-disabled material switching regression
    sw1 = rendering_service.generate_render(
        orig_veined, "sw-p07", target_c, prot_c, H_p2i_c, H_i2p_c, "bench-p07", "sw", 1, "s1", "floor",
        "thassos-white-marble", prepared["thassos-white-marble"], 1, "g1", 1,
        lighting_mode="lit_precision_preview", finish_profile="polished", disable_cache=True,
    )
    _ = rendering_service.generate_render(
        orig_veined, "sw-p07", target_c, prot_c, H_p2i_c, H_i2p_c, "bench-p07", "sw", 1, "s1", "floor",
        "golden-statuario-marble", prepared["golden-statuario-marble"], 1, "g1", 1,
        lighting_mode="lit_precision_preview", finish_profile="polished", disable_cache=True,
    )
    sw2 = rendering_service.generate_render(
        orig_veined, "sw-p07", target_c, prot_c, H_p2i_c, H_i2p_c, "bench-p07", "sw", 1, "s1", "floor",
        "thassos-white-marble", prepared["thassos-white-marble"], 1, "g1", 1,
        lighting_mode="lit_precision_preview", finish_profile="polished", disable_cache=True,
    )
    cache_disabled_switch_identical = sw1.renderedPngBase64 == sw2.renderedPngBase64
    _save_b64(sw1.renderedPngBase64, EVIDENCE_DIR / "15_Material_Switching_Tests" / "01_direct_thassos_lit_nocache.png")
    _save_b64(sw2.renderedPngBase64, EVIDENCE_DIR / "15_Material_Switching_Tests" / "02_after_golden_thassos_lit_nocache.png")

    # Track A isolation row
    track_a_rows = [{
        "fixture": "controlled_paired_veined_floor",
        "illuminationMaeVsPlain": round(vein_mae, 4),
        "cacheDisabledSwitchIdentical": cache_disabled_switch_identical,
        "coverageRatio": lit_v.coverageRatio,
        "protectedLeakage": lit_v.protectedLeakagePixels,
        "outsideLeakage": lit_v.outsideMaskLeakagePixels,
    }]

    # 3. Track B (Automatic Pipeline across real indoor scenes)
    scenes = _find_indoor_scenes()
    track_b_rows = []
    lit_latencies_ms = []
    switch_latencies_ms = []
    full_pipeline_latencies_ms = []

    for idx, (scene_name, scene_path) in enumerate(scenes):
        t_full0 = time.perf_counter()
        raw_room = scene_path.read_bytes()
        (EVIDENCE_DIR / "02_Original_Rooms" / f"{scene_name}{scene_path.suffix}").write_bytes(raw_room)
        pil_room = Image.open(io.BytesIO(raw_room)).convert("RGB")
        orig_rgb = np.array(pil_room, dtype=np.uint8)
        rh, rw = orig_rgb.shape[:2]
        orig_hash = hashlib.sha256(raw_room).hexdigest()

        det = segmentation_provider.detect_surfaces(
            raw_bytes=raw_room, settings=settings, request_id=f"p07-det-{idx}",
            project_id="bench-p07", image_id=scene_name, image_version=1,
            use_case="flooring", requested_surface_types=["floor"], enable_refinement=True,
        )
        floor_surf = next((s for s in det.surfaces if s.surfaceType == "floor" and s.maskPngBase64), None)
        if floor_surf is None:
            track_b_rows.append({"scene": scene_name, "status": "no_floor_detected"})
            continue

        t_mask = (np.array(Image.open(io.BytesIO(base64.b64decode(floor_surf.maskPngBase64))).convert("L")) > 127).astype(np.uint8) * 255
        p_mask = (np.array(Image.open(io.BytesIO(base64.b64decode(det.protectedMaskPngBase64))).convert("L")) > 127).astype(np.uint8) * 255 if det.protectedMaskPngBase64 else np.zeros((rh, rw), dtype=np.uint8)
        _save_b64(floor_surf.maskPngBase64, EVIDENCE_DIR / "05_Surface_And_Protected_Masks" / f"{scene_name}_target.png")
        if det.protectedMaskPngBase64:
            _save_b64(det.protectedMaskPngBase64, EVIDENCE_DIR / "05_Surface_And_Protected_Masks" / f"{scene_name}_protected.png")

        _, depth_f32, valid_depth = depth_provider.predict_depth(
            raw_bytes=raw_room, settings=settings, request_id=f"p07-dep-{idx}",
            project_id="bench-p07", image_id=scene_name, image_version=1, include_previews=False,
        )
        geom = evaluate_floor_geometry(orig_rgb, depth_f32, valid_depth, t_mask, p_mask, "floor")
        if geom.h_plane_to_image is None or geom.h_image_to_plane is None:
            track_b_rows.append({"scene": scene_name, "status": f"geometry_{geom.status}"})
            continue

        stone_slug = stones[idx % len(stones)]
        ren_lit = rendering_service.generate_render(
            original_rgb=orig_rgb, original_hash=orig_hash, target_mask=t_mask, protected_mask=p_mask,
            H_p2i=geom.h_plane_to_image, H_i2p=geom.h_image_to_plane,
            project_id="bench-p07", original_image_id=scene_name, image_version=1,
            surface_id=floor_surf.surfaceId, surface_type="floor", stone_id=stone_slug,
            texture_id=prepared[stone_slug], texture_version=1,
            geometry_id=f"geom-{scene_name}", geometry_version=1,
            output_max_edge=1024, lighting_mode="lit_precision_preview", finish_profile="polished",
            include_diagnostics=True,
        )
        full_ms = int((time.perf_counter() - t_full0) * 1000)
        full_pipeline_latencies_ms.append(full_ms)
        lit_latencies_ms.append(ren_lit.processingTimeMs)

        _save_b64(ren_lit.unlitBaselinePngBase64, EVIDENCE_DIR / "06_Unlit_Baseline" / f"{scene_name}_{stone_slug}_unlit.png")
        _save_b64(ren_lit.illuminationMapPngBase64, EVIDENCE_DIR / "07_Illumination_Maps" / f"{scene_name}_illum.png")
        _save_b64(ren_lit.contactShadowMapPngBase64, EVIDENCE_DIR / "08_Contact_Shadow_Maps" / f"{scene_name}_cshadow.png")
        _save_b64(ren_lit.ambientOcclusionMapPngBase64, EVIDENCE_DIR / "09_Ambient_Occlusion_Maps" / f"{scene_name}_ao.png")
        _save_b64(ren_lit.specularReflectionMapPngBase64, EVIDENCE_DIR / "10_Reflection_Maps" / f"{scene_name}_refl.png")
        _save_b64(ren_lit.renderedPngBase64, EVIDENCE_DIR / "11_Final_Lit_Renderings" / f"{scene_name}_{stone_slug}_lit.png")

        if ren_lit.unlitBaselinePngBase64 and ren_lit.renderedPngBase64:
            u_arr = np.array(Image.open(io.BytesIO(base64.b64decode(ren_lit.unlitBaselinePngBase64))).convert("RGB"))
            l_arr = np.array(Image.open(io.BytesIO(base64.b64decode(ren_lit.renderedPngBase64))).convert("RGB"))
            o_res = cv2.resize(orig_rgb, (l_arr.shape[1], l_arr.shape[0]), interpolation=cv2.INTER_AREA)
            _save_rgb(np.hstack([o_res, u_arr, l_arr]), EVIDENCE_DIR / "12_Unlit_Vs_Lit_Comparisons" / f"{scene_name}_orig_unlit_lit.png")

        # Export Polished vs Honed vs Matte comparison on first 2 scenes
        if idx < 2 and ren_lit.renderedPngBase64:
            fin_imgs = [np.array(Image.open(io.BytesIO(base64.b64decode(ren_lit.renderedPngBase64))).convert("RGB"))]
            for fin in ("honed", "matte"):
                rf = rendering_service.generate_render(
                    orig_rgb, orig_hash, t_mask, p_mask, geom.h_plane_to_image, geom.h_image_to_plane,
                    "bench-p07", scene_name, 1, floor_surf.surfaceId, "floor", stone_slug,
                    prepared[stone_slug], 1, f"geom-{scene_name}", 1,
                    output_max_edge=1024, lighting_mode="lit_precision_preview", finish_profile=fin,
                )
                if rf.renderedPngBase64:
                    fin_imgs.append(np.array(Image.open(io.BytesIO(base64.b64decode(rf.renderedPngBase64))).convert("RGB")))
            if len(fin_imgs) == 3:
                _save_rgb(np.hstack(fin_imgs), EVIDENCE_DIR / "13_Finish_Comparisons" / f"{scene_name}_polished_honed_matte.png")

        # Material switch latency on cached scene lighting
        t_sw0 = time.perf_counter()
        _ = rendering_service.generate_render(
            orig_rgb, orig_hash, t_mask, p_mask, geom.h_plane_to_image, geom.h_image_to_plane,
            "bench-p07", scene_name, 1, floor_surf.surfaceId, "floor", "golden-statuario-marble",
            prepared["golden-statuario-marble"], 1, f"geom-{scene_name}", 1,
            output_max_edge=1024, lighting_mode="lit_precision_preview", finish_profile="polished",
        )
        switch_latencies_ms.append(int((time.perf_counter() - t_sw0) * 1000))

        track_b_rows.append({
            "scene": scene_name,
            "stoneId": stone_slug,
            "renderStatus": ren_lit.renderStatus,
            "coverageRatio": ren_lit.coverageRatio,
            "protectedLeakage": ren_lit.protectedLeakagePixels,
            "outsideLeakage": ren_lit.outsideMaskLeakagePixels,
            "litRenderMs": ren_lit.processingTimeMs,
            "fullPipelineMs": full_ms,
            "opticalWarnings": ";".join(ren_lit.opticalWarnings),
        })

    def _write_csv(path: Path, rows: list[dict]) -> None:
        if not rows:
            return
        with open(path, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)

    _write_csv(EVIDENCE_DIR / "16_Benchmark_Results" / "phase07_track_a_isolation.csv", track_a_rows)
    _write_csv(EVIDENCE_DIR / "16_Benchmark_Results" / "phase07_track_b_automatic.csv", track_b_rows)

    rss_mb = _get_process_rss_mb()
    s_lit = sorted(lit_latencies_ms) if lit_latencies_ms else [0]
    s_sw = sorted(switch_latencies_ms) if switch_latencies_ms else [0]
    s_full = sorted(full_pipeline_latencies_ms) if full_pipeline_latencies_ms else [0]

    summary = {
        "scenesEvaluated": len(scenes),
        "pairedVeinMaeVsPlain": round(vein_mae, 4),
        "cacheDisabledSwitchIdentical": cache_disabled_switch_identical,
        "medianInitialLitRenderMs": statistics.median(s_lit),
        "p95InitialLitRenderMs": s_lit[min(len(s_lit) - 1, int(0.95 * len(s_lit)))],
        "medianMaterialSwitchLitMs": statistics.median(s_sw),
        "p95MaterialSwitchLitMs": s_sw[min(len(s_sw) - 1, int(0.95 * len(s_sw)))],
        "medianFullPipelineMs": statistics.median(s_full),
        "peakProcessRssMb": rss_mb,
    }
    (EVIDENCE_DIR / "16_Benchmark_Results" / "phase07_performance_summary.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )
    print("PHASE07_BENCHMARK_COMPLETE:", json.dumps(summary, indent=2))


if __name__ == "__main__":
    run_benchmark()
