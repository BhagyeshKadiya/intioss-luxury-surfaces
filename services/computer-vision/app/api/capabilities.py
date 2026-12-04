from fastapi import APIRouter
from ..core.config import get_settings
from ..schemas.images import CapabilitiesMap, CapabilitiesResponse
from ..services.depth.depth_anything_provider import depth_provider
from ..services.segmentation.grounded_sam2_provider import segmentation_provider

router = APIRouter(prefix="/v1", tags=["capabilities"])


@router.get("/capabilities", response_model=CapabilitiesResponse)
async def get_capabilities() -> CapabilitiesResponse:
    settings = get_settings()
    seg = segmentation_provider.get_status(settings)
    dep = depth_provider.get_model_info(settings)
    return CapabilitiesResponse(
        service=settings.service_name,
        capabilities=CapabilitiesMap(
            imagePreprocessing=True,
            semanticSegmentation=seg.packages_installed and seg.commercially_approved,
            maskRefinement=True,
            depthEstimation=dep.packages_installed and dep.commercially_approved,
            perspectiveEstimation=True,
            materialRendering=False,
            aiImageEditing=False,
        ),
    )
