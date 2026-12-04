from fastapi import APIRouter
from ..core.config import get_settings
from ..schemas.images import HealthResponse, ReadinessDependencies, ReadinessResponse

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
    # In Phase 01 only image preprocessing is active; semantic segmentation, depth & rendering are unconfigured.
    return ReadinessResponse(
        status="partial",
        service=settings.service_name,
        version=settings.service_version,
        dependencies=ReadinessDependencies(
            serviceRunning=True,
            imagePreprocessingReady=True,
            semanticSegmentationConfigured=False,
            depthEstimationConfigured=False,
            materialRenderingImplemented=False,
        ),
    )
