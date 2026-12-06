"""Phase 05 FastAPI endpoints for Original Natural Stone Texture Preparation & Bookmatch."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile

from app.core.config import get_settings
from app.core.errors import CVServiceError, ErrorCode
from app.core.security import verify_api_key
from app.schemas.texture import (
    BookmatchPreviewResponse,
    PreparedTextureContract,
    TextureValidationReport,
)
from app.services.image_preprocessing import analyze_and_preprocess_image
from app.services.texture.texture_preparation import texture_service

router = APIRouter(prefix="/v1/textures", tags=["textures"])


@router.post("/prepare", response_model=PreparedTextureContract)
async def prepare_stone_texture(
    file: UploadFile = File(...),
    projectId: str = Form(default="public-catalog"),
    stoneId: str = Form(...),
    sourceAssetId: str = Form(default="catalog-primary"),
    isPublicCatalog: bool = Form(default=True),
    slabWidthMm: float | None = Form(default=None),
    slabHeightMm: float | None = Form(default=None),
    slabThicknessMm: float | None = Form(default=None),
    maxEdge: int = Form(default=1024),
    includeDiagnostics: bool = Form(default=True),
    _auth: str = Depends(verify_api_key),
) -> PreparedTextureContract:
    settings = get_settings()
    raw_bytes = await file.read(settings.max_upload_bytes + 1)
    if len(raw_bytes) > settings.max_upload_bytes:
        raise CVServiceError(
            ErrorCode.IMAGE_TOO_LARGE,
            "Source slab image exceeds maximum allowed upload size.",
            status_code=413,
        )
    analyze_and_preprocess_image(raw_bytes, settings)
    return texture_service.prepare_texture(
        raw_bytes=raw_bytes,
        settings=settings,
        project_id=projectId,
        stone_id=stoneId,
        source_asset_id=sourceAssetId,
        is_public_catalog=isPublicCatalog,
        slab_width_mm=slabWidthMm,
        slab_height_mm=slabHeightMm,
        slab_thickness_mm=slabThicknessMm,
        max_edge=max(256, min(4096, maxEdge)),
        include_diagnostics=includeDiagnostics and settings.environment != "production",
    )


@router.get("/{textureId}", response_model=PreparedTextureContract)
async def get_prepared_texture(
    textureId: str,
    projectId: str = Query(default="public-catalog"),
    _auth: str = Depends(verify_api_key),
) -> PreparedTextureContract:
    return texture_service.get_texture(textureId, projectId)


@router.get("/{textureId}/validation", response_model=TextureValidationReport)
async def get_texture_validation(
    textureId: str,
    projectId: str = Query(default="public-catalog"),
    _auth: str = Depends(verify_api_key),
) -> TextureValidationReport:
    return texture_service.get_validation(textureId, projectId)


@router.post("/{textureId}/bookmatch-preview", response_model=BookmatchPreviewResponse)
async def preview_bookmatch(
    textureId: str,
    projectId: str = Form(default="public-catalog"),
    arrangement: str = Form(default="two_slab"),
    _auth: str = Depends(verify_api_key),
) -> BookmatchPreviewResponse:
    return texture_service.render_bookmatch_preview(
        texture_id=textureId,
        project_id=projectId,
        arrangement=arrangement,
    )
