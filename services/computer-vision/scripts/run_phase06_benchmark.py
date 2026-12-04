"""Phase 06 Benchmark: Track A (Rendering Isolation) + Track B (Automatic Pipeline on 8 Indoor Rooms)."""

from __future__ import annotations

import base64
import csv
import hashlib
import io
import json
import os
import statistics
import sys
import time
import tracemalloc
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
    evaluate_floor_geometry,
    validate_homography_and_roundtrip,
)
from app.services.rendering.precision_renderer import rendering_service  # noqa: E402
from app.services.segmentation.grounded_sam2_provider import segmentation_provider  # noqa: E402
from app.services.texture.catalog_registry import (  # noqa: E402
    CANONICAL_CATALOG_SLABS,
    get_canonical_slab_path,
)
from app.services.texture.texture_preparation import texture_service  # noqa: E402

EVIDENCE_DIR = Path(
    r"C:\Users\DC\.gemini\antigravity\brain\66c021b9-6157-4880-a93a-64cb3a6d4113\INTIOSS_PHASE_06_EVIDENCE"
)


def _save_b64(b64_str: str | None, out_path: Path) -> None:
    if not b64_str:
        return
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(base64.b64decode(b64_str))


def _save_rgb(rgb: np.ndarray, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgb, mode="RGB").save(out_path, format="PNG")


def _find_8_indoor_scenes() -> list[tuple[str, Path]]:
    candidates = [
        ("statuario_grey_living", REPO_ROOT / "public" / "images" / "stones" / "statuario" / "statuario-flooring.png"),
        ("montano_pulchiano_living", REPO_ROOT / "public" / "images" / "stones" / "montano-pulchiano" / "montano-pulchiano-flooring.png"),
        ("thassos_lounge", REPO_ROOT / "public" / "images" / "stones" / "thassos" / "thassos-flooring.png"),
        ("golden_statuario_living", REPO_ROOT / "public" / "images" / "stones" / "golden-statuario" / "golden-statuario-flooring.png"),
        ("panda_white_living", REPO_ROOT / "public" / "images" / "stones" / "panda-white" / "panda-white-flooring.png"),
        ("paunazo_living", REPO_ROOT / "public" / "images" / "stones" / "paunazo" / "paunazo-flooring.png"),
        ("vatican_grey_living", REPO_ROOT / "public" / "images" / "stones" / "vatican-grey" / "vatican-grey-flooring.png"),
        ("michael_angelo_living", REPO_ROOT / "public" / "images" / "stones" / "michael-angelo" / "michael-angelo-flooring.png"),
    ]
    out = [(name, p) for name, p in candidates if p.exists()]
    if len(out) < 8:
        for p in sorted((REPO_ROOT / "public" / "images" / "stones").rglob("*-flooring.png")):
            if all(p != existing for _, existing in out):
                out.append((p.stem.replace("-", "_"), p))
            if len(out) >= 8:
                break
    return out[:8]


def run_benchmark() -> None:
    tracemalloc.start()
    settings = get_settings()

    for sub in (
        "02_Original_Rooms",
        "03_Original_Stone_References",
        "04_Prepared_Textures",
        "05_Target_And_Protected_Masks",
        "06_Perspective_Geometry",
        "07_Warped_Stone_Textures",
        "08_Uniform_Color_Replacement_Tests",
        "09_Final_Unlit_Renderings",
        "10_Legacy_Vs_Precision_Comparisons",
        "11_Material_Switching_Regression",
        "12_Benchmark_Results",
    ):
        (EVIDENCE_DIR / sub).mkdir(parents=True, exist_ok=True)

    # 1. Prepare canonical INTIOSS stone textures
    test_stones = [
        "thassos-white-marble",
        "golden-statuario-marble",
        "statuario-marble",
        "panda-white",
        "montano-pulchiano-marble",
        "paunazo-quartzite",
        "patagonia",
        "vatican-grey",
    ]
    prepared_map: dict[str, tuple[str, np.ndarray]] = {}
    for slug in test_stones:
        slab_path = get_canonical_slab_path(slug)
        assert slab_path is not None, f"Missing canonical slab for {slug}"
        raw = slab_path.read_bytes()
        (EVIDENCE_DIR / "03_Original_Stone_References" / f"{slug}_slab.png").write_bytes(raw)
        meta = CANONICAL_CATALOG_SLABS[slug]
        c = texture_service.prepare_texture(
            raw_bytes=raw,
            settings=settings,
            project_id="bench-p06",
            stone_id=slug,
            source_asset_id=f"catalog-{slug}",
            is_public_catalog=True,
            slab_width_mm=meta["widthMm"],
            slab_height_mm=meta["heightMm"],
            slab_thickness_mm=meta["thicknessMm"],
            max_edge=1024,
            include_diagnostics=False,
        )
        _save_b64(c.preparedTexturePngBase64, EVIDENCE_DIR / "04_Prepared_Textures" / f"{slug}_prepared.png")
        found = texture_service.get_texture_with_rgb(c.textureId, "bench-p06", stone_id=slug)
        assert found is not None
        prepared_map[slug] = (c.textureId, found[1])

    # 2. Uniform Color Replacement & Material Switching Regression on high-contrast fixture
    h_f, w_f = 540, 960
    ctrl_orig = np.full((h_f, w_f, 3), 215, dtype=np.uint8)
    for k in range(-4, 20):
        cv2.line(ctrl_orig, (k * 65, 260), (k * 65 + 220, h_f - 1), (25, 28, 35), 7)
    cv2.rectangle(ctrl_orig, (0, 0), (w_f - 1, 260), (185, 190, 198), -1)
    ctrl_target = np.zeros((h_f, w_f), dtype=np.uint8)
    cv2.fillConvexPoly(
        ctrl_target, np.array([[60, 270], [w_f - 60, 270], [w_f - 10, h_f - 10], [10, h_f - 10]], dtype=np.int32), 255
    )
    ctrl_prot = np.zeros((h_f, w_f), dtype=np.uint8)
    cv2.rectangle(ctrl_prot, (330, 320), (630, 470), 255, -1)
    ctrl_eff = np.where((ctrl_target > 0) & (ctrl_prot == 0), 255, 0).astype(np.uint8)
    from app.services.geometry.plane_geometry import build_camera_intrinsics, compute_depth_plane_homography

    K_c, _, _ = build_camera_intrinsics(w_f, h_f)
    H_p2i_c, H_i2p_c, _, _, _ = compute_depth_plane_homography([0.0, 0.44, 0.56], K_c, ctrl_eff, w_f, h_f)
    assert H_p2i_c is not None and H_i2p_c is not None

    solid_tex = np.tile(np.array([242, 238, 230], dtype=np.uint8), (256, 256, 1))
    unif_res = rendering_service.generate_render(
        original_rgb=ctrl_orig,
        original_hash="ctrl-unif-hash",
        target_mask=ctrl_target,
        protected_mask=ctrl_prot,
        H_p2i=H_p2i_c,
        H_i2p=H_i2p_c,
        project_id="bench-p06",
        original_image_id="ctrl-room",
        image_version=1,
        surface_id="surf-ctrl",
        surface_type="floor",
        stone_id="uniform-solid",
        texture_id="tex-solid",
        texture_version=1,
        geometry_id="geom-ctrl",
        geometry_version=1,
        include_diagnostics=True,
        override_texture_rgb=solid_tex,
    )
    _save_rgb(ctrl_orig, EVIDENCE_DIR / "08_Uniform_Color_Replacement_Tests" / "01_high_contrast_original.png")
    _save_b64(unif_res.renderedPngBase64, EVIDENCE_DIR / "08_Uniform_Color_Replacement_Tests" / "02_uniform_solid_replacement.png")
    _save_b64(unif_res.hardMaskPngBase64, EVIDENCE_DIR / "08_Uniform_Color_Replacement_Tests" / "03_uniform_hard_mask.png")

    # Material switching regression (A, B, C, D + 10x)
    thassos_id, _ = prepared_map["thassos-white-marble"]
    golden_id, _ = prepared_map["golden-statuario-marble"]
    sw_a = rendering_service.generate_render(
        ctrl_orig, "ctrl-sw", ctrl_target, ctrl_prot, H_p2i_c, H_i2p_c,
        "bench-p06", "ctrl-room", 1, "surf-ctrl", "floor", "golden-statuario-marble", golden_id, 1, "geom-ctrl", 1,
        request_id="sw-A",
    )
    sw_b = rendering_service.generate_render(
        ctrl_orig, "ctrl-sw", ctrl_target, ctrl_prot, H_p2i_c, H_i2p_c,
        "bench-p06", "ctrl-room", 1, "surf-ctrl", "floor", "thassos-white-marble", thassos_id, 1, "geom-ctrl", 1,
        request_id="sw-B",
    )
    sw_c = rendering_service.generate_render(
        ctrl_orig, "ctrl-sw", ctrl_target, ctrl_prot, H_p2i_c, H_i2p_c,
        "bench-p06", "ctrl-room", 1, "surf-ctrl", "floor", "thassos-white-marble", thassos_id, 1, "geom-ctrl", 1,
        request_id="sw-C",
    )
    sw_d = rendering_service.generate_render(
        ctrl_orig, "ctrl-sw", ctrl_target, ctrl_prot, H_p2i_c, H_i2p_c,
        "bench-p06", "ctrl-room", 1, "surf-ctrl", "floor", "golden-statuario-marble", golden_id, 1, "geom-ctrl", 1,
        request_id="sw-D",
    )
    _save_b64(sw_a.renderedPngBase64, EVIDENCE_DIR / "11_Material_Switching_Regression" / "A_golden_statuario.png")
    _save_b64(sw_b.renderedPngBase64, EVIDENCE_DIR / "11_Material_Switching_Regression" / "B_thassos_direct.png")
    _save_b64(sw_c.renderedPngBase64, EVIDENCE_DIR / "11_Material_Switching_Regression" / "C_thassos_after_golden.png")
    _save_b64(sw_d.renderedPngBase64, EVIDENCE_DIR / "11_Material_Switching_Regression" / "D_golden_after_thassos.png")
    b_eq_c = sw_b.renderedPngBase64 == sw_c.renderedPngBase64
    a_eq_d = sw_a.renderedPngBase64 == sw_d.renderedPngBase64

    # 3. Track A + Track B across 8 real indoor photographs
    scenes = _find_8_indoor_scenes()
    track_b_rows = []
    track_a_rows = []
    geom_rows = []
    render_latencies_ms = []

    for idx, (scene_name, scene_path) in enumerate(scenes):
        raw_room = scene_path.read_bytes()
        (EVIDENCE_DIR / "02_Original_Rooms" / f"{scene_name}.png").write_bytes(raw_room)
        pil_room = Image.open(io.BytesIO(raw_room)).convert("RGB")
        orig_rgb = np.array(pil_room, dtype=np.uint8)
        rh, rw = orig_rgb.shape[:2]
        orig_hash = hashlib.sha256(raw_room).hexdigest()

        # Automatic Segmentation (Track B)
        det = segmentation_provider.detect_surfaces(
            raw_bytes=raw_room,
            settings=settings,
            request_id=f"bench-det-{idx}",
            project_id="bench-p06",
            image_id=scene_name,
            image_version=1,
            use_case="flooring",
            requested_surface_types=["floor"],
            enable_refinement=True,
        )
        floor_surf = next((s for s in det.surfaces if s.surfaceType == "floor" and s.maskPngBase64), None)
        if floor_surf is None:
            track_b_rows.append({"scene": scene_name, "status": "no_floor_detected", "coverageRatio": 0.0})
            continue

        t_mask = (
            np.array(Image.open(io.BytesIO(base64.b64decode(floor_surf.maskPngBase64))).convert("L")) > 127
        ).astype(np.uint8) * 255
        p_mask = (
            np.array(Image.open(io.BytesIO(base64.b64decode(det.protectedMaskPngBase64))).convert("L")) > 127
        ).astype(np.uint8) * 255 if det.protectedMaskPngBase64 else np.zeros((rh, rw), dtype=np.uint8)

        _save_b64(floor_surf.maskPngBase64, EVIDENCE_DIR / "05_Target_And_Protected_Masks" / f"{scene_name}_target.png")
        if det.protectedMaskPngBase64:
            _save_b64(det.protectedMaskPngBase64, EVIDENCE_DIR / "05_Target_And_Protected_Masks" / f"{scene_name}_protected.png")

        # Depth + Geometry
        _, depth_f32, valid_depth_mask = depth_provider.predict_depth(
            raw_bytes=raw_room,
            settings=settings,
            request_id=f"bench-dep-{idx}",
            project_id="bench-p06",
            image_id=scene_name,
            image_version=1,
            include_previews=False,
        )
        geom_res = evaluate_floor_geometry(
            rgb_img=orig_rgb,
            depth_f32=depth_f32,
            valid_depth_mask=valid_depth_mask,
            target_mask=t_mask,
            protected_mask=p_mask,
            surface_type="floor",
        )
        if geom_res.h_plane_to_image is None or geom_res.h_image_to_plane is None:
            track_b_rows.append({"scene": scene_name, "status": f"geometry_{geom_res.status}", "coverageRatio": 0.0})
            continue

        # Real room serialized float64 homography precision check (Phase 05 Correction F)
        ser_p2i = np.array(json.loads(json.dumps(geom_res.h_plane_to_image.tolist())), dtype=np.float64)
        ser_i2p = np.array(json.loads(json.dumps(geom_res.h_image_to_plane.tolist())), dtype=np.float64)
        eff_m = np.where((t_mask > 0) & (p_mask == 0), 255, 0).astype(np.uint8)
        ok_rt, cond_rt, rms_rt, _ = validate_homography_and_roundtrip(ser_p2i, ser_i2p, eff_m)
        orient_status = getattr(
            geom_res.quality_indicators, "orientationConsistencyStatus", "consistent"
        )
        geom_rows.append(
            {
                "scene": scene_name,
                "resolution": f"{rw}x{rh}",
                "geometryStatus": geom_res.status,
                "serializedFloat64RmsPx": rms_rt,
                "conditionNumber": cond_rt,
                "roundTripPassed": ok_rt,
                "orientationConsistency": orient_status,
            }
        )
        grid_b64 = getattr(geom_res, "grid_overlay_png_b64", None) or getattr(
            geom_res, "perspective_grid_png_b64", None
        )
        if grid_b64:
            _save_b64(grid_b64, EVIDENCE_DIR / "06_Perspective_Geometry" / f"{scene_name}_grid.png")

        # Choose representative stone for this scene
        stone_slug = test_stones[idx % len(test_stones)]
        tex_id, _ = prepared_map[stone_slug]

        # Fresh render (Track B)
        ren = rendering_service.generate_render(
            original_rgb=orig_rgb,
            original_hash=orig_hash,
            target_mask=t_mask,
            protected_mask=p_mask,
            H_p2i=ser_p2i,
            H_i2p=ser_i2p,
            project_id="bench-p06",
            original_image_id=scene_name,
            image_version=1,
            surface_id=floor_surf.surfaceId,
            surface_type="floor",
            stone_id=stone_slug,
            texture_id=tex_id,
            texture_version=1,
            geometry_id=f"geom-{scene_name}",
            geometry_version=1,
            orientation_consistency_status=orient_status,
            output_max_edge=1024,
            include_diagnostics=True,
        )
        render_latencies_ms.append(ren.processingTimeMs)
        _save_b64(ren.warpedTexturePngBase64, EVIDENCE_DIR / "07_Warped_Stone_Textures" / f"{scene_name}_{stone_slug}_warped.png")
        _save_b64(ren.renderedPngBase64, EVIDENCE_DIR / "09_Final_Unlit_Renderings" / f"{scene_name}_{stone_slug}_p06.png")

        # Side-by-side Original vs Phase 06 Unlit Precision Render
        if ren.renderedPngBase64:
            ren_arr = np.array(Image.open(io.BytesIO(base64.b64decode(ren.renderedPngBase64))).convert("RGB"))
            orig_resized = cv2.resize(orig_rgb, (ren_arr.shape[1], ren_arr.shape[0]), interpolation=cv2.INTER_AREA)
            comp = np.hstack([orig_resized, ren_arr])
            _save_rgb(comp, EVIDENCE_DIR / "10_Legacy_Vs_Precision_Comparisons" / f"{scene_name}_orig_vs_p06.png")

        track_b_rows.append(
            {
                "scene": scene_name,
                "stoneId": stone_slug,
                "renderStatus": ren.renderStatus,
                "coverageRatio": ren.coverageRatio,
                "protectedLeakagePixels": ren.protectedLeakagePixels,
                "outsideMaskLeakagePixels": ren.outsideMaskLeakagePixels,
                "invalidProjectionPixels": ren.invalidProjectionPixels,
                "latencyMs": ren.processingTimeMs,
                "warnings": ";".join(ren.warnings),
            }
        )

        # Track A isolation: material switch on already-cached projection map (Thassos White)
        t_iso0 = time.perf_counter()
        ren_iso = rendering_service.generate_render(
            original_rgb=orig_rgb,
            original_hash=orig_hash,
            target_mask=t_mask,
            protected_mask=p_mask,
            H_p2i=ser_p2i,
            H_i2p=ser_i2p,
            project_id="bench-p06",
            original_image_id=scene_name,
            image_version=1,
            surface_id=floor_surf.surfaceId,
            surface_type="floor",
            stone_id="thassos-white-marble",
            texture_id=thassos_id,
            texture_version=1,
            geometry_id=f"geom-{scene_name}",
            geometry_version=1,
            orientation_consistency_status=orient_status,
            output_max_edge=1024,
            include_diagnostics=False,
        )
        iso_ms = int((time.perf_counter() - t_iso0) * 1000)
        render_latencies_ms.append(iso_ms)
        track_a_rows.append(
            {
                "scene": scene_name,
                "stoneId": "thassos-white-marble",
                "renderStatus": ren_iso.renderStatus,
                "coverageRatio": ren_iso.coverageRatio,
                "protectedLeakagePixels": ren_iso.protectedLeakagePixels,
                "outsideMaskLeakagePixels": ren_iso.outsideMaskLeakagePixels,
                "materialSwitchLatencyMs": iso_ms,
            }
        )

    _, peak_bytes = tracemalloc.get_traced_memory()
    tracemalloc.stop()

    def _write_csv(path: Path, rows: list[dict]) -> None:
        if not rows:
            return
        with open(path, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)

    _write_csv(EVIDENCE_DIR / "12_Benchmark_Results" / "phase06_track_b_automatic.csv", track_b_rows)
    _write_csv(EVIDENCE_DIR / "12_Benchmark_Results" / "phase06_track_a_isolation.csv", track_a_rows)
    (EVIDENCE_DIR / "12_Benchmark_Results" / "phase06_real_room_homography_precision.json").write_text(
        json.dumps(geom_rows, indent=2), encoding="utf-8"
    )

    sorted_lat = sorted(render_latencies_ms) if render_latencies_ms else [0]
    p95_idx = min(len(sorted_lat) - 1, int(0.95 * len(sorted_lat)))
    perf_summary = {
        "scenesEvaluated": len(scenes),
        "uniformReplacementPassed": unif_res.renderStatus == "completed" and unif_res.protectedLeakagePixels == 0,
        "materialSwitchingBEqualsC": b_eq_c,
        "materialSwitchingAEqualsD": a_eq_d,
        "medianRenderLatencyMs": statistics.median(sorted_lat),
        "p95RenderLatencyMs": sorted_lat[p95_idx],
        "peakTracedRamMb": round(peak_bytes / (1024 * 1024), 2),
        "trackBRows": track_b_rows,
        "trackARows": track_a_rows,
    }
    (EVIDENCE_DIR / "12_Benchmark_Results" / "phase06_performance_summary.json").write_text(
        json.dumps(perf_summary, indent=2), encoding="utf-8"
    )
    print("PHASE06_BENCHMARK_COMPLETE:", json.dumps({k: v for k, v in perf_summary.items() if not isinstance(v, list)}, indent=2))


if __name__ == "__main__":
    run_benchmark()
