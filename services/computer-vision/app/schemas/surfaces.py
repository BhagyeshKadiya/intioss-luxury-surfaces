"""Phase 02 typed surface detection contracts (not executed in Phase 01)."""

from typing import Literal
from pydantic import BaseModel, Field


class NormalizedPoint(BaseModel):
    x: float = Field(..., ge=0.0, le=1.0)
    y: float = Field(..., ge=0.0, le=1.0)


class SurfaceDetectionRequest(BaseModel):
    projectId: str
    imageId: str
    useCase: str
    requestedSurfaceTypes: list[str] = Field(default_factory=lambda: ["floor"])
    imageVersion: int = Field(default=1, ge=1)


class DetectedSurfaceContract(BaseModel):
    surfaceId: str
    surfaceType: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    maskAssetId: str
    selectionPoint: NormalizedPoint


class SurfaceDetectionResponse(BaseModel):
    projectId: str
    imageId: str
    imageVersion: int
    status: Literal["completed", "no_surface_detected", "not_implemented"]
    surfaces: list[DetectedSurfaceContract] = Field(default_factory=list)
