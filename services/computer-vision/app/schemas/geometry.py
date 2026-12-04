"""Phase 04 typed depth estimation and perspective plane geometry contracts."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

from .surfaces import ImageBounds


class DepthStats(BaseModel):
    min: float
    max: float
    mean: float
    std: float
    p05: float
    p95: float


class DepthEstimateResponse(BaseModel):
    requestId: str
    projectId: str
    imageId: str
    imageVersion: int
    depthAssetId: str
    status: Literal["completed", "failed"]
    modelId: str
    modelRevision: str
    license: str
    depthRepresentation: Literal["relative_inverse_depth"] = "relative_inverse_depth"
    nearDirection: Literal["higher_value_is_nearer"] = "higher_value_is_nearer"
    imageDimensions: ImageBounds
    rawStats: DepthStats
    validDepthRatio: float = Field(..., ge=0.0, le=1.0)
    grayscalePngBase64: str | None = None
    colorizedPngBase64: str | None = None
    validDepthMaskPngBase64: str | None = None
    cacheHit: bool = False
    processingTimeMs: int = Field(..., ge=0)
    warnings: list[str] = Field(default_factory=list)


class CameraAssumptions(BaseModel):
    assumedFovDeg: float | None = None
    principalPointPx: list[float] | None = None
    focalLengthPx: float | None = None
    distortionAssumedZero: bool = True
    notes: str = "Uncalibrated monocular image; approximate pinhole intrinsics used."


class PlaneEstimate(BaseModel):
    model: Literal["inverse_depth_affine"] = "inverse_depth_affine"
    coefficients: list[float] = Field(default_factory=list)  # [a, b, c] for d(x_n, y_n) = a*x_n + b*y_n + c
    horizonYNormalized: float | None = None
    axisU: list[float] = Field(default_factory=list)
    axisV: list[float] = Field(default_factory=list)
    lineEvidenceUsed: bool = False
    orientationConsistencyStatus: str = "unverified"
    units: Literal["arbitrary_plane_units"] = "arbitrary_plane_units"


class PlaneFitMetrics(BaseModel):
    sampleCount: int = Field(..., ge=0)
    inlierCount: int = Field(..., ge=0)
    inlierRatio: float = Field(..., ge=0.0, le=1.0)
    rmseResidual: float = Field(..., ge=0.0)
    spatialCoverageRatio: float = Field(..., ge=0.0, le=1.0)


class VanishingPointInfo(BaseModel):
    x: float
    y: float
    atInfinity: bool = False
    supportLines: int = 0


class ProjectionDomain(BaseModel):
    uMin: float
    uMax: float
    vMin: float
    vMax: float


class GeometryQualityIndicators(BaseModel):
    homographyConditionNumber: float | None = None
    roundTripErrorPx: float | None = None
    roundTripMaxErrorPx: float | None = None
    roundTripP95ErrorPx: float | None = None
    fullMaskCoverageRatio: float = Field(..., ge=0.0, le=1.0)
    protectedLeakagePixels: int = Field(default=0, ge=0)
    outsideMaskLeakagePixels: int = Field(default=0, ge=0)
    architecturalLineCount: int = Field(default=0, ge=0)
    heuristicGeometryScore: float = Field(..., ge=0.0, le=1.0)


class GeometryDiagnosticsPreviews(BaseModel):
    grayscaleDepthPngBase64: str | None = None
    colorizedDepthPngBase64: str | None = None
    validDepthMaskPngBase64: str | None = None
    architecturalLinesPngBase64: str | None = None
    vanishingPointsPngBase64: str | None = None
    planeInliersPngBase64: str | None = None
    planeOutliersPngBase64: str | None = None
    legacyGridPngBase64: str | None = None
    newGridPngBase64: str | None = None


class GeometryEstimateResponse(BaseModel):
    requestId: str
    projectId: str
    imageId: str
    imageVersion: int
    surfaceId: str
    surfaceType: str
    geometryId: str
    status: Literal["completed", "needs_review", "low_confidence", "unsupported_surface", "failed"]
    coordinateSystem: Literal["normalized_top_left_origin"] = "normalized_top_left_origin"
    imageDimensions: ImageBounds
    depthAssetId: str
    depthRepresentation: Literal["relative_inverse_depth"] = "relative_inverse_depth"
    geometryMethod: Literal[
        "method_c_depth_assisted_plane",
        "method_b_line_vanishing_point",
        "method_a_legacy_quad",
        "unresolved",
    ]
    calibrationStatus: Literal["calibrated", "approximate_camera", "projective_only", "unresolved"]
    cameraAssumptions: CameraAssumptions
    planeEstimate: PlaneEstimate | None = None
    planeFitMetrics: PlaneFitMetrics | None = None
    vanishingPoints: list[VanishingPointInfo] = Field(default_factory=list)
    homographyPlaneToImage: list[list[float]] | None = None
    homographyImageToPlane: list[list[float]] | None = None
    projectionDomain: ProjectionDomain | None = None
    maskAssetId: str | None = None
    maskVersion: str
    maskProvenance: Literal["accepted_automatic", "verified_curated", "provisional_benchmark"]
    qualityIndicators: GeometryQualityIndicators
    warnings: list[str] = Field(default_factory=list)
    processingTimeMs: int = Field(..., ge=0)
    cacheHit: bool = False
    diagnosticPreviews: GeometryDiagnosticsPreviews | None = None


class GridPreviewResponse(BaseModel):
    requestId: str
    geometryId: str
    status: Literal["completed", "failed"]
    gridOverlayPngBase64: str
    fullMaskCoverageRatio: float = Field(..., ge=0.0, le=1.0)
    protectedLeakagePixels: int = Field(default=0, ge=0)
    outsideMaskLeakagePixels: int = Field(default=0, ge=0)
    processingTimeMs: int = Field(..., ge=0)
