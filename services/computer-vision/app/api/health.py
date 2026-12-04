from fastapi import APIRouter
from ..core.config import get_settings
from ..schemas.images import (
    HealthResponse,
    ReadinessDependencies,
    ReadinessResponse,
    SegmentationReadiness,
)
from ..services.segmentation.grounded_sam2_provider import segmentation_provider

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status="ok",
        service=settings.service_name,
        version=settings.service_version,
        environment=settings.environment,
    )


@router.get("/ready", response_model=ReadinessResponse)
async def readiness_check() -> ReadinessResponse:
    settings = get_settings()
    seg = segmentation_provider.get_status(settings)
    seg_ready = seg.packages_installed and seg.commercially_approved

    return ReadinessResponse(
        status="partial",
        service=settings.service_name,
        version=settings.service_version,
        dependencies=ReadinessDependencies(
            serviceRunning=True,
            imagePreprocessingReady=True,
            semanticSegmentationConfigured=seg_ready,
            depthEstimationConfigured=False,
            materialRenderingImplemented=False,
            segmentation=SegmentationReadiness(
                packagesInstalled=seg.packages_installed,
                commerciallyApproved=seg.commercially_approved,
                weightsCached=seg.weights_cached,
                modelInitialized=seg.model_initialized,
                inferenceTested=seg.inference_tested,
                detectorModel=seg.detector_model_id,
                segmentationModel=seg.segmentation_model_id,
                device=seg.device,
            ),
        ),
    )
