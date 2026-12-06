"""Phase 02/03 typed surface detection contracts."""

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


class SurfaceDiagnostics(BaseModel):
    """Development-only internal diagnostic details (never exposed to customers)."""

    positivePoints: list[NormalizedPoint] = Field(default_factory=list)
    negativePoints: list[NormalizedPoint] = Field(default_factory=list)
    detectorBoxes: list[dict[str, float | str]] = Field(default_factory=list)
    initialMaskPngBase64: str | None = None
    refinedMaskPngBase64: str | None = None
    transparentGlassOverlap: bool = False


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
    samIou: float | None = Field(default=None, ge=0.0, le=1.0)
    heuristicQualityScore: float | None = Field(default=None, ge=0.0, le=1.0)
    refinementRounds: int = Field(default=0, ge=0)
    refinementStatus: str = "initial"
    positivePointsCount: int = Field(default=0, ge=0)
    negativePointsCount: int = Field(default=0, ge=0)
    selectionPoint: NormalizedPoint
    protectedRegionsSubtracted: list[str] = Field(default_factory=list)
    acceptanceStatus: Literal["accepted", "needs_review", "rejected"] = "accepted"
    rejectionReason: str | None = None
    sceneContextValid: bool = True
    completenessIndicator: float = Field(default=1.0, ge=0.0, le=1.0)


class Phase04GeometryInputContract(BaseModel):
    """Phase 04 depth/plane geometry interface contract (not implemented in Phase 03.1)."""

    contractVersion: str = "p04-input-v1"
    coordinateSystem: str = "normalized_top_left_origin"
    orientationNormalized: bool = True
    acceptedSurfaceIds: list[str] = Field(default_factory=list)
    depthModelTarget: str = "depth-anything-v2-small"
    geometryStatus: str = "ready_for_phase04_prototype"


class SurfaceDetectionResponse(BaseModel):
    requestId: str
    status: Literal[
        "completed",
        "needs_review",
        "low_confidence",
        "no_surface_detected",
        "failed",
    ]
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
    stageTimingsMs: dict[str, int] = Field(default_factory=dict)
    sceneContext: str = "unknown"
    phase04GeometryContract: Phase04GeometryInputContract | None = None
    diagnostics: SurfaceDiagnostics | None = None
