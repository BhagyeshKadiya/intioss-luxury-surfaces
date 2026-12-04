"""Phase 04 versioned API endpoints for Depth Estimation and Floor Perspective Geometry."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile

from app.core.config import get_settings
from app.core.errors import CVServiceError, ErrorCode
from app.core.security import verify_api_key
from app.schemas.geometry import (
    DepthEstimateResponse,
    GeometryEstimateResponse,
    GridPreviewResponse,
)
from app.services.depth.depth_anything_provider import depth_provider
from app.services.geometry.geometry_service import geometry_service
from app.services.image_preprocessing import analyze_and_preprocess_image

router = APIRouter(prefix="/v1", tags=["geometry"])


@router.post("/depth/estimate", response_model=DepthEstimateResponse)
async def estimate_depth(
    request: Request,
    file: UploadFile = File(...),
    projectId: str = Form(default="default-project"),
    imageId: str = Form(default="uploaded-image"),
    imageVersion: int = Form(default=1),
    includePreviews: bool = Form(default=True),
    _auth: str = Depends(verify_api_key),
) -> DepthEstimateResponse:
    settings = get_settings()
    request_id = getattr(request.state, "request_id", "unknown")

    raw_bytes = await file.read(settings.max_upload_bytes + 1)
    if len(raw_bytes) > settings.max_upload_bytes:
        raise CVServiceError(
            ErrorCode.IMAGE_TOO_LARGE,
            f"Image exceeds maximum allowed upload size ({settings.max_upload_bytes // (1024 * 1024)} MB).",
            status_code=413,
        )

    analyze_and_preprocess_image(raw_bytes, settings)
    resp, _, _ = depth_provider.predict_depth(
        raw_bytes=raw_bytes,
        settings=settings,
        request_id=request_id,
        project_id=projectId,
        image_id=imageId,
        image_version=imageVersion,
        include_previews=includePreviews,
    )
    return resp


@router.post("/geometry/estimate", response_model=GeometryEstimateResponse)
async def estimate_geometry(
    request: Request,
    file: UploadFile = File(...),
    targetMaskFile: UploadFile | None = File(default=None),
    protectedMaskFile: UploadFile | None = File(default=None),
    projectId: str = Form(default="default-project"),
    imageId: str = Form(default="uploaded-image"),
    imageVersion: int = Form(default=1),
    surfaceId: str = Form(default="surf-floor-1"),
    surfaceType: str = Form(default="floor"),
    maskAssetId: str | None = Form(default=None),
    maskVersion: str | None = Form(default=None),
    maskProvenance: str = Form(default="accepted_automatic"),
    fx: float | None = Form(default=None),
    fy: float | None = Form(default=None),
    cx: float | None = Form(default=None),
    cy: float | None = Form(default=None),
    includeDiagnostics: bool = Form(default=True),
    _auth: str = Depends(verify_api_key),
) -> GeometryEstimateResponse:
    settings = get_settings()
    request_id = getattr(request.state, "request_id", "unknown")

    raw_bytes = await file.read(settings.max_upload_bytes + 1)
    if len(raw_bytes) > settings.max_upload_bytes:
        raise CVServiceError(
            ErrorCode.IMAGE_TOO_LARGE,
            "Image exceeds maximum allowed upload size.",
            status_code=413,
        )

    analyze_and_preprocess_image(raw_bytes, settings)
    target_bytes = await targetMaskFile.read() if targetMaskFile is not None else None
    prot_bytes = await protectedMaskFile.read() if protectedMaskFile is not None else None

    return geometry_service.estimate_geometry(
        raw_image_bytes=raw_bytes,
        settings=settings,
        request_id=request_id,
        project_id=projectId,
        image_id=imageId,
        image_version=imageVersion,
        surface_id=surfaceId,
        surface_type=surfaceType,
        mask_provenance=maskProvenance,
        target_mask_bytes=target_bytes,
        protected_mask_bytes=prot_bytes,
        mask_asset_id=maskAssetId,
        expected_mask_version=maskVersion,
        fx=fx,
        fy=fy,
        cx=cx,
        cy=cy,
        include_diagnostics=includeDiagnostics and settings.environment != "production",
    )


@router.post("/geometry/grid-preview", response_model=GridPreviewResponse)
async def preview_geometry_grid(
    request: Request,
    geometryId: str = Form(...),
    projectId: str = Form(default="default-project"),
    tileScale: float = Form(default=4.5),
    _auth: str = Depends(verify_api_key),
) -> GridPreviewResponse:
    request_id = getattr(request.state, "request_id", "unknown")
    return geometry_service.render_grid_preview(
        geometry_id=geometryId,
        project_id=projectId,
        request_id=request_id,
        tile_scale=tileScale,
    )


@router.get("/geometry/results/{geometryId}", response_model=GeometryEstimateResponse)
async def get_geometry_result(
    geometryId: str,
    projectId: str = Query(default="default-project"),
    _auth: str = Depends(verify_api_key),
) -> GeometryEstimateResponse:
    res = geometry_service.get_result(geometryId, projectId)
    if res is None:
        raise CVServiceError(
            ErrorCode.UNAUTHORIZED_REQUEST,
            "Geometry result not found, expired, or belongs to a different project.",
            status_code=404,
        )
    return res
