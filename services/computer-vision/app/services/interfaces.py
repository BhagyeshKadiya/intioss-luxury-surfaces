"""
Modular Provider Interfaces for Modules B through L (Phase 01 Foundation).
All future providers are defined as explicit abstract contracts that raise
CAPABILITY_NOT_IMPLEMENTED until implemented and verified in subsequent phases.
"""

from abc import ABC, abstractmethod
from typing import Any
from ..core.errors import CVServiceError, ErrorCode
from ..schemas.surfaces import SurfaceDetectionRequest, SurfaceDetectionResponse
from ..schemas.rendering import MaterialRenderingRequest, MaterialRenderingResponse


class SemanticSegmentationProvider(ABC):
    @abstractmethod
    def detect_surfaces(self, req: SurfaceDetectionRequest) -> SurfaceDetectionResponse:
        raise NotImplementedError


class MaskRefinementProvider(ABC):
    @abstractmethod
    def refine_mask(self, mask_id: str) -> Any:
        raise NotImplementedError


class DepthEstimationProvider(ABC):
    @abstractmethod
    def estimate_depth(self, image_bytes: bytes) -> Any:
        raise NotImplementedError


class PerspectiveEstimationProvider(ABC):
    @abstractmethod
    def estimate_planes(self, depth_map: Any) -> Any:
        raise NotImplementedError


class MaterialRenderingProvider(ABC):
    @abstractmethod
    def render_material(self, req: MaterialRenderingRequest) -> MaterialRenderingResponse:
        raise NotImplementedError


class AIImageEditingProvider(ABC):
    @abstractmethod
    def generate_preview(self, payload: dict[str, Any]) -> Any:
        raise NotImplementedError


class UnimplementedSegmentationProvider(SemanticSegmentationProvider):
    def detect_surfaces(self, req: SurfaceDetectionRequest) -> SurfaceDetectionResponse:
        raise CVServiceError(
            code=ErrorCode.CAPABILITY_NOT_IMPLEMENTED,
            message="Semantic segmentation is scheduled for Phase 02 and is not enabled in Phase 01.",
            status_code=501,
        )


class UnimplementedRenderingProvider(MaterialRenderingProvider):
    def render_material(self, req: MaterialRenderingRequest) -> MaterialRenderingResponse:
        raise CVServiceError(
            code=ErrorCode.CAPABILITY_NOT_IMPLEMENTED,
            message="Backend material rendering is not enabled in Phase 01.",
            status_code=501,
        )
