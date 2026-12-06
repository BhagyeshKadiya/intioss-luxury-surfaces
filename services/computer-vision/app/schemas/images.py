from typing import Literal
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str
    version: str
    environment: str


class SegmentationReadiness(BaseModel):
    packagesInstalled: bool
    commerciallyApproved: bool
    weightsCached: bool
    modelInitialized: bool
    inferenceTested: bool
    detectorModel: str
    segmentationModel: str
    device: str


class DepthReadiness(BaseModel):
    packagesInstalled: bool
    commerciallyApproved: bool
    modelInitialized: bool
    inferenceTested: bool
    modelId: str
    modelRevision: str
    device: str


class ReadinessDependencies(BaseModel):
    serviceRunning: bool
    imagePreprocessingReady: bool
    semanticSegmentationConfigured: bool
    depthEstimationConfigured: bool
    perspectiveGeometryImplemented: bool = False
    diagnosticGridImplemented: bool = False
    materialRenderingImplemented: bool
    segmentation: SegmentationReadiness | None = None
    depth: DepthReadiness | None = None


class ReadinessResponse(BaseModel):
    status: Literal["ready", "partial"]
    service: str
    version: str
    dependencies: ReadinessDependencies


class CapabilitiesMap(BaseModel):
    imagePreprocessing: bool
    semanticSegmentation: bool
    maskRefinement: bool
    depthEstimation: bool
    perspectiveEstimation: bool
    materialRendering: bool
    aiImageEditing: bool


class CapabilitiesResponse(BaseModel):
    service: str
    capabilities: CapabilitiesMap


class ImageMetadata(BaseModel):
    width: int = Field(..., gt=0)
    height: int = Field(..., gt=0)
    format: Literal["JPEG", "PNG", "WEBP"]
    aspectRatio: float = Field(..., gt=0)
    orientationNormalized: bool
    fileSizeBytes: int = Field(..., gt=0)
    megapixels: float = Field(..., gt=0)


class ProcessingMetadata(BaseModel):
    previewWidth: int = Field(..., gt=0)
    previewHeight: int = Field(..., gt=0)
    originalPreserved: bool


class AnalysisCapabilities(BaseModel):
    semanticSegmentation: bool = False
    depthEstimation: bool = False


class ImageAnalyzeResponse(BaseModel):
    requestId: str
    status: Literal["success"]
    image: ImageMetadata
    processing: ProcessingMetadata
    capabilities: AnalysisCapabilities
