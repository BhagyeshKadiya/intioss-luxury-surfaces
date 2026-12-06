"""RunPod Serverless GPU Worker Handler for INTIOSS AI Visualizer (Phase 08).

Supports two operations over RunPod Serverless:
- `analyze_space`: Grounding DINO + SAM 2.1 floor segmentation + Depth Anything V2 perspective geometry.
- `render_stone`: Trusted precision rendering using canonical stone textures and stored geometry.

All credentials and storage URLs are supplied via environment variables; no secrets are hardcoded.
"""

from __future__ import annotations

import base64
import logging
import os
import time
import urllib.request
from typing import Any

import cv2
import numpy as np

from app.core.config import get_settings
from app.services.depth.depth_anything_provider import depth_provider
from app.services.geometry.plane_geometry import evaluate_floor_geometry
from app.services.rendering.precision_renderer import rendering_service
from app.services.segmentation.grounded_sam2_provider import segmentation_provider
from app.services.texture.texture_preparation import texture_service
from app.services.trusted_assets import trusted_assets

logger = logging.getLogger("intioss.runpod")


def _load_image_from_payload(job_input: dict[str, Any]) -> np.ndarray:
    image_b64 = job_input.get("imageBase64")
    image_url = job_input.get("imageUrl")
    if image_b64:
        raw = base64.b64decode(image_b64)
        arr = np.frombuffer(raw, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is not None:
            return img
    if image_url:
        req = urllib.request.Request(str(image_url), headers={"User-Agent": "INTIOSS-Worker/1.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read()
        arr = np.frombuffer(raw, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is not None:
            return img
    raise ValueError("Missing or undecodable imageBase64 / imageUrl in RunPod job input.")


def handle_analyze_space(job_input: dict[str, Any]) -> dict[str, Any]:
    t0 = time.perf_counter()
    project_id = str(job_input.get("projectId") or "").strip()
    if not project_id:
        return {"error": "PROJECT_ID_REQUIRED", "message": "projectId is required."}

    bgr = _load_image_from_payload(job_input)
    h, w = bgr.shape[:2]

    seg = segmentation_provider.segment_floor_from_bgr(bgr)
    if not seg.floor_detected or seg.floor_mask is None:
        return {
            "error": "FLOOR_NOT_DETECTED",
            "message": "We couldn't reliably identify a suitable floor in this photograph.",
            "confidence": float(getattr(seg, "confidence", 0.0)),
        }

    depth_res = depth_provider.estimate_depth_from_bgr(bgr)
    geom_res = evaluate_floor_geometry(
        depth_map=depth_res.depth_map,
        floor_mask=seg.floor_mask,
        image_width=w,
        image_height=h,
        image_bgr=bgr,
    )

    record = trusted_assets.save_analyzed_space(
        project_id=project_id,
        image_bgr=bgr,
        floor_mask=seg.floor_mask,
        protected_mask=seg.protected_mask,
        geometry_payload=geom_res.model_dump() if hasattr(geom_res, "model_dump") else dict(geom_res),
    )

    return {
        "status": "completed",
        "projectId": project_id,
        "originalImageHash": record.original_image_hash,
        "width": w,
        "height": h,
        "floorCoverageRatio": float(np.mean(seg.floor_mask > 127)),
        "geometryConfidence": float(getattr(geom_res, "geometryConfidence", 0.0)),
        "durationMs": round((time.perf_counter() - t0) * 1000.0, 2),
    }


def handle_render_stone(job_input: dict[str, Any]) -> dict[str, Any]:
    t0 = time.perf_counter()
    project_id = str(job_input.get("projectId") or "").strip()
    stone_id = str(job_input.get("stoneId") or "").strip()
    if not project_id or not stone_id:
        return {"error": "INVALID_INPUT", "message": "projectId and stoneId are required."}

    bundle = trusted_assets.resolve_bundle(project_id)
    if bundle is None:
        return {"error": "ASSET_NOT_FOUND", "message": "Analyzed space bundle not found for projectId."}

    texture_service.get_texture_with_rgb(stone_id)

    result = rendering_service.render_floor(
        image_bgr=bundle.image_bgr,
        floor_mask=bundle.floor_mask,
        protected_mask=bundle.protected_mask,
        geometry_payload=bundle.geometry,
        stone_id=stone_id,
        finish=str(job_input.get("finish") or "polished"),
        rotation_deg=float(job_input.get("rotationDeg") or 0.0),
        scale=float(job_input.get("scale") or 1.0),
        enable_shadows=bool(job_input.get("enableShadows", True)),
        enable_reflections=bool(job_input.get("enableReflections", True)),
        original_image_hash=bundle.original_image_hash,
    )

    return {
        "status": "completed",
        "projectId": project_id,
        "stoneId": stone_id,
        "renderedImageDataUrl": result["renderedImageDataUrl"],
        "warnings": result.get("warnings", []),
        "durationMs": round((time.perf_counter() - t0) * 1000.0, 2),
    }


def handler(job: dict[str, Any]) -> dict[str, Any]:
    job_input = job.get("input") or {}
    op = str(job_input.get("operation") or "analyze_space").strip()
    if op == "analyze_space":
        return handle_analyze_space(job_input)
    if op == "render_stone":
        return handle_render_stone(job_input)
    return {"error": "UNSUPPORTED_OPERATION", "message": f"Unsupported operation: {op}"}


if __name__ == "__main__":
    settings = get_settings()
    logger.info("Starting INTIOSS RunPod worker (env=%s)", settings.environment)
    try:
        import runpod  # type: ignore

        runpod.serverless.start({"handler": handler})
    except ImportError:
        logger.warning("runpod SDK not installed; worker module loaded for dry-run validation.")
