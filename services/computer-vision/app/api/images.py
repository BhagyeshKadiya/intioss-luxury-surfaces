from fastapi import APIRouter, Depends, File, Form, Request, UploadFile
from ..core.config import get_settings
from ..core.errors import CVServiceError, ErrorCode
from ..core.logging import configure_logging
from ..core.security import verify_api_key
from ..schemas.images import (
    AnalysisCapabilities,
    ImageAnalyzeResponse,
    ImageMetadata,
    ProcessingMetadata,
)
from ..schemas.surfaces import SurfaceDetectionResponse
from ..services.image_preprocessing import analyze_and_preprocess_image
from ..services.segmentation.grounded_sam2_provider import segmentation_provider

router = APIRouter(prefix="/v1", tags=["images"])
logger = configure_logging()


@router.post("/images/analyze", response_model=ImageAnalyzeResponse)
async def analyze_image(
    request: Request,
    file: UploadFile = File(...),
    _auth: str = Depends(verify_api_key),
) -> ImageAnalyzeResponse:
    settings = get_settings()
    request_id = getattr(request.state, "request_id", "unknown")

    raw_bytes = await file.read(settings.max_upload_bytes + 1)
    if len(raw_bytes) > settings.max_upload_bytes:
        raise CVServiceError(
            ErrorCode.IMAGE_TOO_LARGE,
            f"Image exceeds maximum allowed upload size ({settings.max_upload_bytes // (1024 * 1024)} MB).",
            status_code=413,
        )

    result = analyze_and_preprocess_image(raw_bytes, settings)
    seg_status = segmentation_provider.get_status(settings)
    logger.info(
        f"Analyzed image {result.width}x{result.height} ({result.format_name})",
        extra={"request_id": request_id},
    )

    return ImageAnalyzeResponse(
        requestId=request_id,
        status="success",
        image=ImageMetadata(
            width=result.width,
            height=result.height,
            format=result.format_name,  # type: ignore[arg-type]
            aspectRatio=result.aspect_ratio,
            orientationNormalized=result.orientation_normalized,
            fileSizeBytes=result.file_size_bytes,
            megapixels=result.megapixels,
        ),
        processing=ProcessingMetadata(
            previewWidth=result.preview_width,
            previewHeight=result.preview_height,
            originalPreserved=result.original_preserved,
        ),
        capabilities=AnalysisCapabilities(
            semanticSegmentation=seg_status.packages_installed and seg_status.commercially_approved,
            depthEstimation=False,
        ),
    )


@router.post("/surfaces/detect", response_model=SurfaceDetectionResponse)
async def detect_surfaces(
    request: Request,
    file: UploadFile = File(...),
    projectId: str = Form(default="default-project"),
    imageId: str = Form(default="uploaded-image"),
    imageVersion: int = Form(default=1),
    useCase: str = Form(default="flooring"),
    requestedSurfaceTypes: str = Form(default=""),
    includeDiagnostics: bool = Form(default=False),
    enableRefinement: bool = Form(default=True),
    _auth: str = Depends(verify_api_key),
) -> SurfaceDetectionResponse:
    settings = get_settings()
    request_id = getattr(request.state, "request_id", "unknown")

    raw_bytes = await file.read(settings.max_upload_bytes + 1)
    if len(raw_bytes) > settings.max_upload_bytes:
        raise CVServiceError(
            ErrorCode.IMAGE_TOO_LARGE,
            f"Image exceeds maximum allowed upload size ({settings.max_upload_bytes // (1024 * 1024)} MB).",
            status_code=413,
        )

    # Run Phase 01 validation & decompression bomb / magic byte checks first
    analyze_and_preprocess_image(raw_bytes, settings)

    req_types = [t.strip() for t in requestedSurfaceTypes.split(",") if t.strip()] or None
    return segmentation_provider.detect_surfaces(
        raw_bytes=raw_bytes,
        settings=settings,
        request_id=request_id,
        project_id=projectId,
        image_id=imageId,
        image_version=imageVersion,
        use_case=useCase,
        requested_surface_types=req_types,
        enable_refinement=enableRefinement,
        include_diagnostics=includeDiagnostics and settings.environment != "production",
    )
