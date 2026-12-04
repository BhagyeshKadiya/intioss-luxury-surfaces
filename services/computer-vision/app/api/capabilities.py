from fastapi import APIRouter
from ..core.config import get_settings
from ..schemas.images import CapabilitiesMap, CapabilitiesResponse

router = APIRouter(prefix="/v1", tags=["capabilities"])


@router.get("/capabilities", response_model=CapabilitiesResponse)
async def get_capabilities() -> CapabilitiesResponse:
    settings = get_settings()
    return CapabilitiesResponse(
        service=settings.service_name,
        capabilities=CapabilitiesMap(
            imagePreprocessing=True,
            semanticSegmentation=False,
            maskRefinement=False,
            depthEstimation=False,
            perspectiveEstimation=False,
            materialRendering=False,
            aiImageEditing=False,
        ),
    )
