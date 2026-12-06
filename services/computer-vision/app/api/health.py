from fastapi import APIRouter
from ..core.config import get_settings
from ..schemas.images import (
    DepthReadiness,
    HealthResponse,
    ReadinessDependencies,
    ReadinessResponse,
    SegmentationReadiness,
)
from ..services.depth.depth_anything_provider import depth_provider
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
    dep = depth_provider.get_model_info(settings)
    dep_ready = dep.packages_installed and dep.commercially_approved
    fully_ready = (
        seg_ready
        and dep_ready
        and seg.model_initialized
        and seg.inference_tested
        and dep.model_initialized
        and dep.inference_tested
    )

    return ReadinessResponse(
        status="ready" if fully_ready else "partial",
        service=settings.service_name,
        version=settings.service_version,
        dependencies=ReadinessDependencies(
            serviceRunning=True,
            imagePreprocessingReady=True,
            semanticSegmentationConfigured=seg_ready,
            depthEstimationConfigured=dep_ready,
            perspectiveGeometryImplemented=True,
            diagnosticGridImplemented=True,
            materialRenderingImplemented=True,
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
            depth=DepthReadiness(
                packagesInstalled=dep.packages_installed,
                commerciallyApproved=dep.commercially_approved,
                modelInitialized=dep.model_initialized,
                inferenceTested=dep.inference_tested,
                modelId=dep.model_id,
                modelRevision=dep.model_revision,
                device=dep.device,
            ),
        ),
    )
