"""Phase 06 FastAPI Precision Material Rendering Endpoints."""

from __future__ import annotations

import hashlib
import json

import cv2
import numpy as np
from fastapi import APIRouter, Depends, File, Form, Query, Request, Response, UploadFile
from fastapi.concurrency import run_in_threadpool

from app.core.security import verify_api_key
from app.core.config import get_settings
from app.core.errors import CVServiceError, ErrorCode
from app.schemas.rendering import RenderGenerateResponse, RenderValidationReport
from app.services.image_preprocessing import analyze_and_preprocess_image
from PIL import Image, ImageOps
import io
from app.services.rendering.precision_renderer import _decode_mask_bytes, rendering_service
from app.services.trusted_assets import trusted_assets

router = APIRouter(prefix="/v1/renderings", tags=["rendering"])


@router.post("/generate", response_model=RenderGenerateResponse)
async def generate_precision_render(
    request: Request,
    file: UploadFile = File(...),
    targetMaskFile: UploadFile = File(...),
    protectedMaskFile: UploadFile | None = File(default=None),
    projectId: str = Form(default="dev-precision-render"),
    originalImageId: str = Form(default="dev-image"),
    imageVersion: int = Form(default=1),
    surfaceId: str = Form(default="surf-floor-1"),
    surfaceType: str = Form(default="floor"),
    stoneId: str = Form(...),
    textureId: str | None = Form(default=None),
    textureVersion: int = Form(default=1),
    geometryId: str = Form(default="geom-1"),
    geometryVersion: int = Form(default=1),
    homographyPlaneToImageJson: str = Form(...),
    homographyImageToPlaneJson: str = Form(...),
    maskProvenance: str = Form(default="accepted_automatic"),
    geometryProvenance: str = Form(default="depth_anything_v2_ransac"),
    orientationConsistencyStatus: str = Form(default="consistent"),
    layout: str = Form(default="repeated_slab"),
    rotationDegrees: float = Form(default=0.0),
    scaleFactor: float = Form(default=1.0),
    bookmatch: str = Form(default="off"),
    samplingMode: str = Form(default="bicubic_mip"),
    outputMaxEdge: int | None = Form(default=None),
    lightingMode: str = Form(default="unlit_opaque_replacement"),
    finishProfile: str = Form(default="polished"),
    contactShadowsEnabled: bool = Form(default=True),
    aoEnabled: bool = Form(default=True),
    reflectionEnabled: bool | None = Form(default=None),
    disableCache: bool = Form(default=False),
    includeDiagnostics: bool = Form(default=False),
    _auth: str = Depends(verify_api_key),
) -> RenderGenerateResponse:
    settings = get_settings()
    if settings.environment == "production":
        raise CVServiceError(
            ErrorCode.UNAUTHORIZED_REQUEST,
            "Raw mask/homography overrides are restricted to authorized dev testing.",
            status_code=403,
        )
    raw_bytes = await file.read(settings.max_upload_bytes + 1)
    if len(raw_bytes) > settings.max_upload_bytes:
        raise CVServiceError(
            ErrorCode.IMAGE_TOO_LARGE,
            "Original photograph exceeds maximum upload size.",
            status_code=413,
        )

    analyze_and_preprocess_image(raw_bytes, settings)
    pil_img = ImageOps.exif_transpose(Image.open(io.BytesIO(raw_bytes))).convert("RGB")
    orig_rgb = np.array(pil_img, dtype=np.uint8)
    orig_h, orig_w = orig_rgb.shape[:2]
    orig_hash = hashlib.sha256(raw_bytes).hexdigest()

    tmask_bytes = await targetMaskFile.read(settings.max_upload_bytes)
    target_mask = _decode_mask_bytes(tmask_bytes, orig_w, orig_h)
    if target_mask is None:
        raise CVServiceError(ErrorCode.INVALID_IMAGE, "Invalid target mask PNG.", status_code=400)

    prot_mask = None
    if protectedMaskFile is not None:
        pmask_bytes = await protectedMaskFile.read(settings.max_upload_bytes)
        prot_mask = _decode_mask_bytes(pmask_bytes, orig_w, orig_h)

    try:
        H_p2i = np.array(json.loads(homographyPlaneToImageJson), dtype=np.float64)
        H_i2p = np.array(json.loads(homographyImageToPlaneJson), dtype=np.float64)
        if H_p2i.shape != (3, 3) or H_i2p.shape != (3, 3):
            raise ValueError("Homography matrices must be 3x3.")
    except Exception as exc:
        raise CVServiceError(
            ErrorCode.INVALID_IMAGE,
            f"Invalid homography matrix payload: {exc}",
            status_code=400,
        ) from exc

    req_id = getattr(request.state, "request_id", None)
    return await run_in_threadpool(
        rendering_service.generate_render,
        original_rgb=orig_rgb,
        original_hash=orig_hash,
        target_mask=target_mask,
        protected_mask=prot_mask,
        H_p2i=H_p2i,
        H_i2p=H_i2p,
        project_id=projectId,
        original_image_id=originalImageId,
        image_version=imageVersion,
        surface_id=surfaceId,
        surface_type=surfaceType,
        stone_id=stoneId,
        texture_id=textureId,
        texture_version=textureVersion,
        geometry_id=geometryId,
        geometry_version=geometryVersion,
        mask_provenance=maskProvenance,
        geometry_provenance=geometryProvenance,
        orientation_consistency_status=orientationConsistencyStatus,
        layout=layout,
        rotation_deg=rotationDegrees,
        scale_factor=scaleFactor,
        bookmatch=bookmatch,
        sampling_mode=samplingMode,
        output_max_edge=outputMaxEdge,
        lighting_mode=lightingMode,
        finish_profile=finishProfile,
        contact_shadows_enabled=contactShadowsEnabled,
        ao_enabled=aoEnabled,
        reflection_enabled=reflectionEnabled,
        disable_cache=disableCache,
        include_diagnostics=includeDiagnostics and settings.environment != "production",
        request_id=req_id,
    )


@router.post("/trusted-generate", response_model=RenderGenerateResponse)
async def generate_trusted_precision_render(
    request: Request,
    projectId: str = Form(...),
    originalImageId: str = Form(...),
    imageVersion: int = Form(default=1),
    surfaceId: str = Form(...),
    geometryId: str = Form(...),
    geometryVersion: int = Form(default=1),
    stoneId: str = Form(...),
    textureId: str | None = Form(default=None),
    textureVersion: int = Form(default=1),
    layout: str = Form(default="repeated_slab"),
    rotationDegrees: float = Form(default=0.0),
    scaleFactor: float = Form(default=1.0),
    bookmatch: str = Form(default="off"),
    samplingMode: str = Form(default="bicubic_mip"),
    outputMaxEdge: int = Form(default=1024),
    lightingMode: str = Form(default="lit_precision_preview"),
    finishProfile: str = Form(default="polished"),
    contactShadowsEnabled: bool = Form(default=True),
    aoEnabled: bool = Form(default=True),
    reflectionEnabled: bool | None = Form(default=None),
    _auth: str = Depends(verify_api_key),
) -> RenderGenerateResponse:
    """
    Production-safe trusted rendering endpoint.
    Resolves original photograph, target/protected masks, and float64 geometry
    strictly from server-side TrustedAssetRegistry (never accepts raw browser masks/matrices).
    """
    settings = get_settings()
    bundle = trusted_assets.resolve_bundle(
        project_id=projectId,
        original_image_id=originalImageId,
        image_version=imageVersion,
        surface_id=surfaceId,
        geometry_id=geometryId,
        geometry_version=geometryVersion,
    )
    if bundle is None:
        raise CVServiceError(
            ErrorCode.UNAUTHORIZED_REQUEST,
            "Authorized scene assets not found, expired, or belong to a different project.",
            status_code=404,
        )

    req_id = getattr(request.state, "request_id", None)
    return await run_in_threadpool(
        rendering_service.generate_render,
        original_rgb=bundle.original_rgb,
        original_hash=bundle.original_hash,
        target_mask=bundle.target_mask,
        protected_mask=bundle.protected_mask,
        H_p2i=bundle.H_p2i,
        H_i2p=bundle.H_i2p,
        project_id=projectId,
        original_image_id=originalImageId,
        image_version=imageVersion,
        surface_id=surfaceId,
        surface_type=bundle.surface_type,
        stone_id=stoneId,
        texture_id=textureId,
        texture_version=textureVersion,
        geometry_id=geometryId,
        geometry_version=geometryVersion,
        mask_provenance=bundle.mask_provenance,
        geometry_provenance=bundle.geometry_provenance,
        orientation_consistency_status=bundle.orientation_consistency_status,
        layout=layout,
        rotation_deg=rotationDegrees,
        scale_factor=scaleFactor,
        bookmatch=bookmatch,
        sampling_mode=samplingMode,
        output_max_edge=max(256, min(2048, outputMaxEdge)),
        lighting_mode=lightingMode,
        finish_profile=finishProfile,
        contact_shadows_enabled=contactShadowsEnabled,
        ao_enabled=aoEnabled,
        reflection_enabled=reflectionEnabled,
        include_diagnostics=settings.environment != "production",
        request_id=req_id,
    )


@router.get("/{renderId}", response_model=RenderGenerateResponse)
async def get_render_result(
    renderId: str,
    projectId: str = Query(default="dev-precision-render"),
    _auth: str = Depends(verify_api_key),
) -> RenderGenerateResponse:
    return rendering_service.get_render(renderId, projectId)


@router.get("/{renderId}/validation", response_model=RenderValidationReport)
async def get_render_validation(
    renderId: str,
    projectId: str = Query(default="dev-precision-render"),
    _auth: str = Depends(verify_api_key),
) -> RenderValidationReport:
    return rendering_service.get_validation(renderId, projectId)


@router.get("/{renderId}/image")
async def get_render_image(
    renderId: str,
    projectId: str = Query(default="dev-precision-render"),
    _auth: str = Depends(verify_api_key),
) -> Response:
    png_bytes = rendering_service.get_image_png_bytes(renderId, projectId)
    return Response(content=png_bytes, media_type="image/png")
