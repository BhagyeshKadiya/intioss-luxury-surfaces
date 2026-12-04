"""Phase 02 typed surface detection contracts."""

from typing import Literal
from pydantic import BaseModel, Field


class NormalizedPoint(BaseModel):
    x: float = Field(..., ge=0.0, le=1.0)
    y: float = Field(..., ge=0.0, le=1.0)


class BoundingBox(BaseModel):
    x: int = Field(..., ge=0)
    y: int = Field(..., ge=0)
    width: int = Field(..., ge=0)
    height: int = Field(..., ge=0)


class EngineMetadata(BaseModel):
    provider: str
    detectorModel: str
    segmentationModel: str
    device: str
    modelVersion: str
    license: str
    cacheHit: bool = False


class ImageBounds(BaseModel):
    width: int = Field(..., gt=0)
    height: int = Field(..., gt=0)


class SurfaceDetectionRequest(BaseModel):
    projectId: str
    imageId: str
    useCase: str
    requestedSurfaceTypes: list[str] = Field(default_factory=lambda: ["floor"])
    imageVersion: int = Field(default=1, ge=1)


class DetectedSurfaceContract(BaseModel):
    surfaceId: str
    surfaceType: str
    rawLabel: str
    maskAssetId: str
    maskPngBase64: str
    imageDimensions: ImageBounds
    boundingBox: BoundingBox
    areaPixels: int = Field(..., ge=0)
    areaRatio: float = Field(..., ge=0.0, le=1.0)
    detectionMethod: str
    modelId: str
    modelVersion: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    selectionPoint: NormalizedPoint
    protectedRegionsSubtracted: list[str] = Field(default_factory=list)


class SurfaceDetectionResponse(BaseModel):
    requestId: str
    status: Literal["completed", "no_surface_detected"]
    projectId: str
    imageId: str
    imageVersion: int
    useCase: str
    engine: EngineMetadata
    image: ImageBounds
    surfaces: list[DetectedSurfaceContract] = Field(default_factory=list)
    protectedMaskPngBase64: str | None = None
    warnings: list[str] = Field(default_factory=list)
    customerMessage: str | None = None
    processingTimeMs: int = Field(..., ge=0)
