"""Phase 06 typed contracts for precision opaque stone rendering."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

from .surfaces import ImageBounds
from app.services.lighting.lighting_validation import LightingValidationReport


class MaterialRenderingRequest(BaseModel):
    projectId: str
    imageId: str
    surfaceId: str
    maskAssetId: str
    stoneSlug: str
    finish: Literal["Polished", "Honed", "Matte", "Leathered", "Brushed"] = "Polished"
    bookmatchMode: Literal["none", "2-slab-h", "2-slab-v", "4-slab"] = "none"
    scale: float = Field(default=1.0, ge=0.25, le=4.0)
    rotationDeg: float = Field(default=0.0, ge=0.0, le=360.0)


class MaterialRenderingResponse(BaseModel):
    requestId: str
    status: Literal["completed", "not_implemented"]
    outputAssetId: str | None = None


class RenderValidationReport(BaseModel):
    renderId: str
    renderStatus: Literal["completed", "needs_review", "rejected"]
    effectivePixelCount: int = Field(..., ge=0)
    projectedPixelCount: int = Field(..., ge=0)
    invalidProjectionPixels: int = Field(..., ge=0)
    coverageRatio: float = Field(..., ge=0.0, le=1.0)
    outsideMaskLeakagePixels: int = Field(..., ge=0)
    protectedLeakagePixels: int = Field(..., ge=0)
    sourceTextureValid: bool
    outputWidth: int = Field(..., ge=0)
    outputHeight: int = Field(..., ge=0)
    alphaOpaqueVerified: bool
    warnings: list[str] = Field(default_factory=list)
    rejectionReasons: list[str] = Field(default_factory=list)


class RenderTimingBreakdown(BaseModel):
    maskValidationMs: int = Field(0, ge=0)
    geometryValidationMs: int = Field(0, ge=0)
    textureLoadMs: int = Field(0, ge=0)
    uvMappingMs: int = Field(0, ge=0)
    textureSamplingMs: int = Field(0, ge=0)
    compositingMs: int = Field(0, ge=0)
    illuminationMs: int = Field(0, ge=0)
    contactShadowMs: int = Field(0, ge=0)
    reflectionMs: int = Field(0, ge=0)
    validationMs: int = Field(0, ge=0)
    encodingMs: int = Field(0, ge=0)
    totalMs: int = Field(0, ge=0)


class RenderGenerateResponse(BaseModel):
    renderId: str
    requestId: str
    projectId: str
    originalImageId: str
    imageVersion: int = 1
    surfaceId: str
    surfaceType: str
    stoneId: str
    textureId: str
    textureVersion: int = 1
    geometryId: str
    geometryVersion: int = 1
    renderStatus: Literal["completed", "needs_review", "rejected"]
    outputAssetId: str | None = None
    outputDimensions: ImageBounds
    rendererVersion: str = "p06-unlit-v1"
    lightingMode: Literal["unlit_opaque_replacement", "lit_precision_preview"] = (
        "unlit_opaque_replacement"
    )
    lightingVersion: str | None = None
    finishProfile: Literal["polished", "honed", "matte"] = "polished"
    illuminationAssetId: str | None = None
    contactShadowAssetId: str | None = None
    reflectionMethod: str | None = None
    reflectionConfidence: float | None = None
    opticalWarnings: list[str] = Field(default_factory=list)
    lightingValidationReport: LightingValidationReport | None = None
    maskProvenance: str = "accepted_automatic"
    geometryProvenance: str = "depth_anything_v2_ransac"
    samplingMethod: str = "bicubic_mip"
    layout: Literal["continuous", "repeated_slab", "grid"] = "repeated_slab"
    rotationDegrees: float = 0.0
    scaleFactor: float = 1.0
    bookmatch: Literal["off", "two_slab", "four_slab"] = "off"
    coverageRatio: float = Field(..., ge=0.0, le=1.0)
    protectedLeakagePixels: int = Field(..., ge=0)
    outsideMaskLeakagePixels: int = Field(..., ge=0)
    invalidProjectionPixels: int = Field(..., ge=0)
    cacheHit: bool = False
    processingTimeMs: int = Field(..., ge=0)
    warnings: list[str] = Field(default_factory=list)
    rejectionReasons: list[str] = Field(default_factory=list)
    validationReport: RenderValidationReport
    timing: RenderTimingBreakdown
    renderedPngBase64: str | None = None
    unlitBaselinePngBase64: str | None = None
    hardMaskPngBase64: str | None = None
    warpedTexturePngBase64: str | None = None
    effectiveMaskPngBase64: str | None = None
    illuminationMapPngBase64: str | None = None
    contactShadowMapPngBase64: str | None = None
    ambientOcclusionMapPngBase64: str | None = None
    specularReflectionMapPngBase64: str | None = None
