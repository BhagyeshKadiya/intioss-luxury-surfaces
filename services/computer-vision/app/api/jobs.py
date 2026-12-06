"""
Phase 08 Asynchronous Inference Job API & Worker Queue.
Runs heavy AI pipelines (Grounding DINO + SAM 2.1 + Depth Anything V2 + Geometry)
and trusted rendering jobs asynchronously in a bounded ThreadPoolExecutor,
persisting results into TrustedAssetRegistry scoped by projectId.
"""

from __future__ import annotations

import base64
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import io
import threading
import time
import uuid

import numpy as np
from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.core.errors import CVServiceError, ErrorCode
from app.core.security import verify_api_key
from app.services.depth.depth_anything_provider import depth_provider
from app.services.geometry.plane_geometry import evaluate_surface_geometry
from app.services.image_preprocessing import analyze_and_preprocess_image
from app.services.rendering.precision_renderer import rendering_service
from app.services.segmentation.grounded_sam2_provider import segmentation_provider
from app.services.segmentation.taxonomy import APPLICATION_RULES, normalize_use_case_key
from app.services.trusted_assets import trusted_assets

router = APIRouter(prefix="/v1/jobs", tags=["jobs"])

_EXECUTOR = ThreadPoolExecutor(max_workers=2, thread_name_prefix="cv-job")
_JOBS_LOCK = threading.Lock()
_JOBS: dict[str, dict] = {}


class JobStatusResponse(BaseModel):
    jobId: str
    jobType: str
    projectId: str
    status: str  # queued | processing | completed | failed | cancelled
    stage: str
    completedStages: list[str] = Field(default_factory=list)
    createdAt: str
    updatedAt: str
    processingTimeMs: int = 0
    error: str | None = None
    result: dict | None = None


def _update_job(job_id: str, **updates) -> None:
    with _JOBS_LOCK:
        job = _JOBS.get(job_id)
        if not job:
            return
        if job.get("status") == "cancelled" and updates.get("status") != "cancelled":
            return
        job.update(updates)
        job["updatedAt"] = datetime.now(timezone.utc).isoformat()


def _run_analyze_space_job(
    job_id: str,
    raw_bytes: bytes,
    project_id: str,
    image_id: str,
    image_version: int,
    use_case: str,
) -> None:
    t0 = time.perf_counter()
    settings = get_settings()
    try:
        _update_job(
            job_id,
            status="processing",
            stage="identifying_floor",
            completedStages=["uploading_space"],
        )
        pil_img = ImageOps.exif_transpose(Image.open(io.BytesIO(raw_bytes))).convert("RGB")
        orig_rgb = np.array(pil_img, dtype=np.uint8)
        trusted_assets.save_original_image(project_id, image_id, image_version, raw_bytes, orig_rgb)

        norm_use_case = normalize_use_case_key(use_case)
        rule = APPLICATION_RULES.get(norm_use_case, APPLICATION_RULES["flooring"])
        requested_surfaces = list(rule.allowed_targets)

        det = segmentation_provider.detect_surfaces(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=job_id,
            project_id=project_id,
            image_id=image_id,
            image_version=image_version,
            use_case=norm_use_case,
            requested_surface_types=requested_surfaces,
            enable_refinement=True,
        )
        candidates = [
            s for s in det.surfaces if s.surfaceType in rule.allowed_targets and s.maskPngBase64
        ]
        if not candidates:
            friendly_surface_names = {
                "flooring": "floor",
                "exterior-flooring": "exterior floor, patio, or driveway",
                "bathroom": "bathroom floor, wall, or vanity",
                "wall-cladding-interior": "interior wall",
                "wall-cladding-exterior": "exterior building facade or wall",
                "table-top": "tabletop",
                "kitchen-countertop": "kitchen countertop or island",
            }
            sname = friendly_surface_names.get(norm_use_case, "target surface")
            _update_job(
                job_id,
                status="failed",
                stage="no_target_surface_detected",
                error=f"We couldn't reliably identify a suitable {sname} in this photograph. Please try another image.",
                processingTimeMs=int((time.perf_counter() - t0) * 1000),
            )
            return

        _update_job(
            job_id,
            stage="analyzing_perspective",
            completedStages=["uploading_space", "identifying_floor"],
        )

        rh, rw = orig_rgb.shape[:2]
        p_mask = (
            (
                np.array(
                    Image.open(io.BytesIO(base64.b64decode(det.protectedMaskPngBase64))).convert("L")
                )
                > 127
            ).astype(np.uint8)
            * 255
            if det.protectedMaskPngBase64
            else np.zeros((rh, rw), dtype=np.uint8)
        )

        _, depth_f32, valid_depth = depth_provider.predict_depth(
            raw_bytes=raw_bytes,
            settings=settings,
            request_id=job_id,
            project_id=project_id,
            image_id=image_id,
            image_version=image_version,
            include_previews=False,
        )

        accepted_surfaces: list[dict] = []
        for surf in candidates:
            t_mask = (
                np.array(
                    Image.open(io.BytesIO(base64.b64decode(surf.maskPngBase64))).convert("L")
                )
                > 127
            ).astype(np.uint8) * 255
            geom = evaluate_surface_geometry(orig_rgb, depth_f32, valid_depth, t_mask, p_mask, surf.surfaceType)
            if geom.h_plane_to_image is None or geom.h_image_to_plane is None:
                continue

            geom_id = f"geom-{uuid.uuid4().hex[:10]}"
            orient = getattr(geom.quality_indicators, "orientationConsistencyStatus", "consistent")
            saved = trusted_assets.save_scene_analysis(
                project_id=project_id,
                image_id=image_id,
                image_version=image_version,
                surface_id=surf.surfaceId,
                surface_type=surf.surfaceType,
                mask_provenance="accepted_automatic",
                target_mask=t_mask,
                protected_mask=p_mask,
                geometry_id=geom_id,
                geometry_version=1,
                geometry_provenance="depth_anything_v2_ransac",
                orientation_consistency_status=orient,
                H_p2i=geom.h_plane_to_image,
                H_i2p=geom.h_image_to_plane,
            )
            accepted_surfaces.append(
                {
                    "surfaceId": surf.surfaceId,
                    "surfaceType": surf.surfaceType,
                    "label": surf.rawLabel,
                    "confidence": surf.confidence,
                    "areaRatio": surf.areaRatio,
                    "geometryId": geom_id,
                    "geometryVersion": 1,
                    "maskAssetId": saved["maskAssetId"],
                }
            )

        if not accepted_surfaces:
            _update_job(
                job_id,
                status="failed",
                stage="geometry_failed",
                error="We couldn't reliably determine surface perspective for this photograph. Please try another angle.",
                processingTimeMs=int((time.perf_counter() - t0) * 1000),
            )
            return

        # Order by allowed_targets priority, then descending areaRatio
        target_order = {t: i for i, t in enumerate(rule.allowed_targets)}
        accepted_surfaces.sort(
            key=lambda s: (target_order.get(s["surfaceType"], 99), -float(s.get("areaRatio", 0.0)))
        )
        primary = accepted_surfaces[0]

        _update_job(
            job_id,
            status="completed",
            stage="ready_for_stone_selection",
            completedStages=[
                "uploading_space",
                "identifying_floor",
                "analyzing_perspective",
                "preparing_visualization",
            ],
            processingTimeMs=int((time.perf_counter() - t0) * 1000),
            result={
                "projectId": project_id,
                "originalImageId": image_id,
                "imageVersion": image_version,
                "useCase": norm_use_case,
                "surfaceId": primary["surfaceId"],
                "surfaceType": primary["surfaceType"],
                "confidence": primary["confidence"],
                "geometryId": primary["geometryId"],
                "geometryVersion": 1,
                "maskAssetId": primary["maskAssetId"],
                "surfaces": accepted_surfaces,
                "imageDimensions": {"width": rw, "height": rh},
            },
        )
    except Exception as exc:
        _update_job(
            job_id,
            status="failed",
            stage="error",
            error=f"Scene analysis error: {type(exc).__name__}",
            processingTimeMs=int((time.perf_counter() - t0) * 1000),
        )


@router.post("/analyze-space", response_model=JobStatusResponse)
async def submit_analyze_space_job(
    file: UploadFile = File(...),
    projectId: str = Form(...),
    imageId: str = Form(...),
    imageVersion: int = Form(default=1),
    useCase: str = Form(default="flooring"),
    _auth: str = Depends(verify_api_key),
) -> JobStatusResponse:
    settings = get_settings()
    raw_bytes = await file.read(settings.max_upload_bytes + 1)
    if len(raw_bytes) > settings.max_upload_bytes:
        raise CVServiceError(
            ErrorCode.IMAGE_TOO_LARGE,
            "Uploaded room photograph exceeds maximum allowed size.",
            status_code=413,
        )
    analyze_and_preprocess_image(raw_bytes, settings)

    job_id = f"job-{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc).isoformat()
    record = {
        "jobId": job_id,
        "jobType": "analyze_space",
        "projectId": projectId,
        "status": "queued",
        "stage": "uploading_space",
        "completedStages": [],
        "createdAt": now,
        "updatedAt": now,
        "processingTimeMs": 0,
        "error": None,
        "result": None,
    }
    with _JOBS_LOCK:
        _JOBS[job_id] = record
    _EXECUTOR.submit(_run_analyze_space_job, job_id, raw_bytes, projectId, imageId, imageVersion, useCase)
    return JobStatusResponse(**record)


@router.get("/{jobId}", response_model=JobStatusResponse)
async def get_job_status(
    jobId: str,
    projectId: str = Query(...),
    _auth: str = Depends(verify_api_key),
) -> JobStatusResponse:
    with _JOBS_LOCK:
        job = _JOBS.get(jobId)
        if not job or job["projectId"] != projectId:
            raise CVServiceError(
                ErrorCode.UNAUTHORIZED_REQUEST,
                "Job not found or belongs to a different project.",
                status_code=404,
            )
        return JobStatusResponse(**job)


@router.post("/{jobId}/cancel", response_model=JobStatusResponse)
async def cancel_job(
    jobId: str,
    projectId: str = Query(...),
    _auth: str = Depends(verify_api_key),
) -> JobStatusResponse:
    with _JOBS_LOCK:
        job = _JOBS.get(jobId)
        if not job or job["projectId"] != projectId:
            raise CVServiceError(
                ErrorCode.UNAUTHORIZED_REQUEST,
                "Job not found or belongs to a different project.",
                status_code=404,
            )
        if job["status"] in ("queued", "processing"):
            job["status"] = "cancelled"
            job["stage"] = "cancelled"
            job["updatedAt"] = datetime.now(timezone.utc).isoformat()
        return JobStatusResponse(**job)
