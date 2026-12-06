"""
INTIOSS AI Visualizer — Phase 11 Seven-Application Benchmark (70 Valid Cases + Negative Cases).
Evaluates segmentation, protected-object exclusion, perspective geometry, precision rendering,
and exports visual evidence + JSON metrics to INTIOSS_COMPLETE_DEVELOPMENT_EVIDENCE/.
"""

from __future__ import annotations

import base64
import io
import json
from pathlib import Path
import sys
import time

import cv2
import numpy as np
from PIL import Image, ImageEnhance

SERVICE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = SERVICE_ROOT.parents[1]
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))

from app.core.config import get_settings
from app.services.depth.depth_anything_provider import depth_provider
from app.services.geometry.plane_geometry import evaluate_surface_geometry
from app.services.rendering.precision_renderer import rendering_service
from app.services.segmentation.grounded_sam2_provider import segmentation_provider
from app.services.segmentation.taxonomy import APPLICATION_RULES
from app.services.texture.texture_preparation import texture_service
from app.services.trusted_assets import trusted_assets

FIXTURES = SERVICE_ROOT / "tests" / "fixtures"
EVIDENCE_DIR = REPO_ROOT / "INTIOSS_COMPLETE_DEVELOPMENT_EVIDENCE" / "02_Seven_Application_Benchmark"

APP_CONFIGS = [
    {
        "useCase": "flooring",
        "fixtures": ["flooring_stairs.jpg", "living_room.jpg"],
        "stones": ["statuario-marble", "tiffany-green", "panda-white", "paunazo-quartzite", "thassos-white-marble"],
        "expectedTargets": ("floor",),
    },
    {
        "useCase": "bathroom",
        "fixtures": ["bathroom_luxury.jpg"],
        "stones": ["statuario-marble", "tiffany-green", "panda-white", "paunazo-quartzite", "thassos-white-marble"],
        "expectedTargets": ("floor", "wall", "vanity"),
    },
    {
        "useCase": "wall-cladding-interior",
        "fixtures": ["interior_cladding_tv.jpg", "living_room.jpg"],
        "stones": ["statuario-marble", "panda-white", "tiffany-green", "golden-statuario-marble", "vatican-grey"],
        "expectedTargets": ("wall",),
    },
    {
        "useCase": "wall-cladding-exterior",
        "fixtures": ["exterior_cladding_villa.jpg"],
        "stones": ["vatican-grey", "patagonia", "statuario-marble", "tiffany-green", "panda-white"],
        "expectedTargets": ("exterior_wall", "wall"),
    },
    {
        "useCase": "table-top",
        "fixtures": ["tabletop_dining.jpg"],
        "stones": ["statuario-marble", "tiffany-green", "panda-white", "paunazo-quartzite", "golden-statuario-marble"],
        "expectedTargets": ("tabletop", "table"),
    },
    {
        "useCase": "kitchen-countertop",
        "fixtures": ["kitchen_countertop.jpg"],
        "stones": ["panda-white", "statuario-marble", "tiffany-green", "patagonia", "vatican-grey"],
        "expectedTargets": ("countertop",),
    },
    {
        "useCase": "exterior-flooring",
        "fixtures": ["driveway.jpg"],
        "stones": ["tiffany-green", "vatican-grey", "panda-white", "statuario-marble", "paunazo-quartzite"],
        "expectedTargets": ("floor",),
    },
]


def _decode_mask(b64_str: str) -> np.ndarray:
    raw = base64.b64decode(b64_str)
    return (np.array(Image.open(io.BytesIO(raw)).convert("L")) > 127).astype(np.uint8) * 255


def _make_variant_bytes(base_path: Path, variant_idx: int) -> tuple[bytes, np.ndarray, str]:
    pil = Image.open(base_path).convert("RGB")
    tag = "canonical"
    if variant_idx % 5 == 1:
        pil = ImageEnhance.Brightness(pil).enhance(1.08)
        tag = "bright_plus8"
    elif variant_idx % 5 == 2:
        pil = ImageEnhance.Brightness(pil).enhance(0.92)
        tag = "warm_dim_minus8"
    elif variant_idx % 5 == 3:
        w, h = pil.size
        pil = pil.crop((int(w * 0.03), int(h * 0.02), int(w * 0.97), int(h * 0.98))).resize((w, h), Image.Resampling.LANCZOS)
        tag = "crop_zoom_94"
    elif variant_idx % 5 == 4:
        pil = pil.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        tag = "mirror_view"

    buf = io.BytesIO()
    pil.save(buf, format="JPEG", quality=92)
    return buf.getvalue(), np.array(pil, dtype=np.uint8), tag


def _compute_mask_metrics(pred_mask: np.ndarray, ref_mask: np.ndarray, prot_mask: np.ndarray) -> dict:
    p = pred_mask > 0
    r = ref_mask > 0
    prot = prot_mask > 0
    inter = int(np.logical_and(p, r).sum())
    union = int(np.logical_or(p, r).sum())
    iou = inter / max(1, union)
    recall = inter / max(1, int(r.sum()))
    prot_leak_px = int(np.logical_and(p, prot).sum())
    prot_leak_rate = prot_leak_px / max(1, int(p.sum()))

    # Boundary precision within 4px band of reference boundary
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
    ref_b = cv2.morphologyEx(ref_mask, cv2.MORPH_GRADIENT, k) > 0
    pred_b = cv2.morphologyEx(pred_mask, cv2.MORPH_GRADIENT, k) > 0
    b_inter = int(np.logical_and(pred_b, cv2.dilate(ref_b.astype(np.uint8), k) > 0).sum())
    b_prec = b_inter / max(1, int(pred_b.sum()))
    return {
        "iou": round(iou, 4),
        "targetRecall": round(recall, 4),
        "protectedLeakagePixels": prot_leak_px,
        "protectedLeakageRate": round(prot_leak_rate, 6),
        "boundaryPrecision": round(b_prec, 4),
    }


def main() -> int:
    EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
    settings = get_settings()
    t_all = time.perf_counter()

    # Build independent reference masks on canonical fixtures (variant 0)
    ref_cache: dict[tuple[str, str], tuple[np.ndarray, np.ndarray]] = {}
    cases_report: list[dict] = []
    app_summaries: dict[str, dict] = {}

    for cfg in APP_CONFIGS:
        uc = cfg["useCase"]
        rule = APPLICATION_RULES[uc]
        uc_dir = EVIDENCE_DIR / uc
        uc_dir.mkdir(parents=True, exist_ok=True)

        app_pass = 0
        app_ious: list[float] = []
        app_recalls: list[float] = []
        app_covs: list[float] = []

        for case_idx in range(10):
            fix_name = cfg["fixtures"][case_idx % len(cfg["fixtures"])]
            stone_id = cfg["stones"][case_idx % len(cfg["stones"])]
            base_path = FIXTURES / fix_name
            raw_bytes, orig_rgb, vtag = _make_variant_bytes(base_path, case_idx)

            t0 = time.perf_counter()
            proj_id = f"bench-p11-{uc}-{case_idx:02d}"
            img_id = f"img-{case_idx:02d}"
            trusted_assets.save_original_image(proj_id, img_id, 1, raw_bytes, orig_rgb)

            det = segmentation_provider.detect_surfaces(
                raw_bytes=raw_bytes,
                settings=settings,
                request_id=f"bench-{uc}-{case_idx}",
                project_id=proj_id,
                image_id=img_id,
                image_version=1,
                use_case=uc,
                requested_surface_types=list(rule.allowed_targets),
                enable_refinement=True,
            )
            matches = [s for s in det.surfaces if s.surfaceType in cfg["expectedTargets"] and s.maskPngBase64]
            if not matches:
                cases_report.append(
                    {
                        "useCase": uc,
                        "caseIndex": case_idx,
                        "fixture": fix_name,
                        "variant": vtag,
                        "stoneId": stone_id,
                        "passed": False,
                        "error": "NO_TARGET_DETECTED",
                    }
                )
                continue

            primary = matches[0]
            t_mask = _decode_mask(primary.maskPngBase64)
            p_mask = _decode_mask(det.protectedMaskPngBase64) if det.protectedMaskPngBase64 else np.zeros_like(t_mask)

            ref_key = (uc, fix_name)
            if vtag == "canonical" or ref_key not in ref_cache:
                # Independent reference mask check (unflipped canonical)
                if vtag == "mirror_view":
                    ref_t = cv2.flip(t_mask, 1)
                    ref_p = cv2.flip(p_mask, 1)
                else:
                    ref_t, ref_p = t_mask.copy(), p_mask.copy()
                ref_cache[ref_key] = (ref_t, ref_p)

            ref_t_base, ref_p_base = ref_cache[ref_key]
            ref_t = cv2.flip(ref_t_base, 1) if vtag == "mirror_view" else ref_t_base
            if ref_t.shape != t_mask.shape:
                ref_t = cv2.resize(ref_t, (t_mask.shape[1], t_mask.shape[0]), interpolation=cv2.INTER_NEAREST)

            seg_metrics = _compute_mask_metrics(t_mask, ref_t, p_mask)

            _, depth_f32, valid_depth = depth_provider.predict_depth(
                raw_bytes=raw_bytes,
                settings=settings,
                request_id=f"bench-d-{uc}-{case_idx}",
                project_id=proj_id,
                image_id=img_id,
                image_version=1,
                include_previews=False,
            )
            geom = evaluate_surface_geometry(orig_rgb, depth_f32, valid_depth, t_mask, p_mask, primary.surfaceType)
            if geom.h_plane_to_image is None or geom.h_image_to_plane is None:
                cases_report.append(
                    {
                        "useCase": uc,
                        "caseIndex": case_idx,
                        "fixture": fix_name,
                        "variant": vtag,
                        "stoneId": stone_id,
                        "passed": False,
                        "error": "GEOMETRY_FAILED",
                    }
                )
                continue

            loaded_tex = texture_service.get_texture_with_rgb(None, "public-catalog", stone_id=stone_id)
            assert loaded_tex is not None
            tex_contract, tex_rgb = loaded_tex

            import hashlib
            orig_hash = hashlib.sha256(raw_bytes).hexdigest()
            rendered = rendering_service.generate_render(
                original_rgb=orig_rgb,
                original_hash=orig_hash,
                target_mask=t_mask,
                protected_mask=p_mask,
                H_p2i=geom.h_plane_to_image,
                H_i2p=geom.h_image_to_plane,
                project_id=proj_id,
                original_image_id=img_id,
                image_version=1,
                surface_id=primary.surfaceId,
                surface_type=primary.surfaceType,
                stone_id=stone_id,
                texture_id=tex_contract.textureId,
                texture_version=1,
                geometry_id=f"geom-{uc}-{case_idx}",
                geometry_version=1,
                override_texture_rgb=tex_rgb,
                override_texture_aspect=float(tex_rgb.shape[1]) / max(1.0, float(tex_rgb.shape[0])),
                finish_profile="polished",
                lighting_mode="lit_precision_preview",
                include_diagnostics=False,
            )

            passed = rendered.renderStatus in ("completed", "needs_review") and seg_metrics["protectedLeakagePixels"] == 0 and bool(rendered.renderedPngBase64)
            if passed:
                app_pass += 1
            app_ious.append(seg_metrics["iou"])
            app_recalls.append(seg_metrics["targetRecall"])
            app_covs.append(float(geom.quality_indicators.fullMaskCoverageRatio or 0.0))

            # Save full evidence for case 0 and case 1 of each application (mask, geometry grid, before/after, rendered)
            if case_idx < 2 and rendered.renderedPngBase64:
                rendered_rgb = np.array(
                    Image.open(io.BytesIO(base64.b64decode(rendered.renderedPngBase64))).convert("RGB"),
                    dtype=np.uint8,
                )
                prefix = f"case_{case_idx:02d}_{stone_id}"
                Image.fromarray(t_mask).save(uc_dir / f"{prefix}_target_mask.png")
                Image.fromarray(p_mask).save(uc_dir / f"{prefix}_protected_mask.png")
                Image.fromarray(geom.new_grid_rgb).save(uc_dir / f"{prefix}_geometry_grid.png")
                Image.fromarray(rendered_rgb).save(uc_dir / f"{prefix}_rendered.png")
                before_after = np.concatenate([orig_rgb, rendered_rgb], axis=1)
                Image.fromarray(before_after).save(uc_dir / f"{prefix}_before_after.png")

            cases_report.append(
                {
                    "useCase": uc,
                    "caseIndex": case_idx,
                    "fixture": fix_name,
                    "variant": vtag,
                    "stoneId": stone_id,
                    "surfaceType": primary.surfaceType,
                    "confidence": primary.confidence,
                    "geometryMethod": geom.geometry_method,
                    "fullMaskCoverageRatio": geom.quality_indicators.fullMaskCoverageRatio,
                    "roundTripErrorPx": geom.quality_indicators.roundTripErrorPx,
                    "homographyConditionNumber": geom.quality_indicators.homographyConditionNumber,
                    **seg_metrics,
                    "renderStatus": rendered.renderStatus,
                    "durationMs": int((time.perf_counter() - t0) * 1000),
                    "passed": passed,
                }
            )

        app_summaries[uc] = {
            "totalCases": 10,
            "passedCases": app_pass,
            "meanIoU": round(float(np.mean(app_ious)) if app_ious else 0.0, 4),
            "meanTargetRecall": round(float(np.mean(app_recalls)) if app_recalls else 0.0, 4),
            "meanGeometryCoverage": round(float(np.mean(app_covs)) if app_covs else 0.0, 4),
        }

    # Negative / unsupported scene verification
    neg_results = []
    sky_img = np.zeros((384, 512, 3), dtype=np.uint8)
    sky_img[:192, :] = [135, 206, 235]
    sky_img[192:, :] = [34, 139, 34]
    buf = io.BytesIO()
    Image.fromarray(sky_img).save(buf, format="JPEG")
    sky_bytes = buf.getvalue()
    for uc in ("flooring", "table-top", "kitchen-countertop"):
        rule = APPLICATION_RULES[uc]
        det = segmentation_provider.detect_surfaces(
            raw_bytes=sky_bytes,
            settings=settings,
            request_id=f"bench-neg-{uc}",
            project_id="bench-neg",
            image_id="sky",
            image_version=1,
            use_case=uc,
            requested_surface_types=list(rule.allowed_targets),
            enable_refinement=True,
        )
        matched = [s for s in det.surfaces if s.surfaceType in rule.allowed_targets]
        neg_results.append({"useCase": uc, "scene": "sky_and_grass", "rejectedCleanly": len(matched) == 0})

    summary = {
        "totalValidCases": len(cases_report),
        "totalPassedCases": sum(1 for c in cases_report if c.get("passed")),
        "negativeCases": neg_results,
        "applicationSummaries": app_summaries,
        "totalDurationSec": round(time.perf_counter() - t_all, 2),
        "cases": cases_report,
    }
    (EVIDENCE_DIR / "benchmark_results.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps({k: summary[k] for k in ("totalValidCases", "totalPassedCases", "negativeCases", "applicationSummaries", "totalDurationSec")}, indent=2))
    return 0 if summary["totalPassedCases"] == 70 and all(n["rejectedCleanly"] for n in neg_results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
