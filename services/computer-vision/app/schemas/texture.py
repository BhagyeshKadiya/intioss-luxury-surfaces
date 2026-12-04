"""Phase 05 typed natural stone texture preparation & bookmatch contracts."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

from .surfaces import ImageBounds


class SlabCorner(BaseModel):
    label: Literal["top_left", "top_right", "bottom_right", "bottom_left"]
    x: float = Field(..., ge=0.0, le=1.0)
    y: float = Field(..., ge=0.0, le=1.0)


class PhysicalSlabDimensions(BaseModel):
    slabWidthMm: float | None = None
    slabHeightMm: float | None = None
    slabThicknessMm: float | None = None
    dimensionsVerified: bool = False
    dimensionsSource: str = "unknown"
    aspectRatio: float = Field(..., gt=0.0)
    scaleStatus: Literal["verified_catalog_mm", "estimated_apparent_aspect"] = (
        "estimated_apparent_aspect"
    )


class TextureValidationReport(BaseModel):
    textureId: str
    materialValidationStatus: Literal["accepted", "needs_review", "rejected"]
    sourceAssetType: str
    slabDetectionConfidence: float = Field(..., ge=0.0, le=1.0)
    boundaryReliability: float = Field(..., ge=0.0, le=1.0)
    cornersValid: bool
    backgroundLeakageRatio: float = Field(..., ge=0.0, le=1.0)
    standExclusionVerified: bool
    alphaOpaqueVerified: bool
    usableWidth: int = Field(..., ge=0)
    usableHeight: int = Field(..., ge=0)
    colorHistogramCorrelation: float | None = None
    veinStructureSsim: float | None = None
    warnings: list[str] = Field(default_factory=list)
    rejectionReasons: list[str] = Field(default_factory=list)


class TextureDiagnosticsPreviews(BaseModel):
    detectedBoxPngBase64: str | None = None
    slabMaskPngBase64: str | None = None
    detectedCornersPngBase64: str | None = None
    cleanSourceRegionPngBase64: str | None = None
    interiorCropPngBase64: str | None = None
    fidelityComparisonPngBase64: str | None = None


class PreparedTextureContract(BaseModel):
    textureId: str
    stoneId: str
    sourceAssetId: str
    sourceImageHash: str
    textureVersion: int = 1
    processingVersion: str = "p05-tex-v1"
    sourceImageDimensions: ImageBounds
    sourceAssetType: Literal[
        "full_slab_photograph",
        "rectified_slab_photograph",
        "material_closeup",
        "installed_architectural_photograph",
        "unsupported_asset",
    ]
    slabMaskAssetId: str | None = None
    slabCorners: list[SlabCorner] = Field(default_factory=list)
    textureAssetId: str | None = None
    textureDimensions: ImageBounds | None = None
    physicalSlabDimensions: PhysicalSlabDimensions
    dimensionsVerified: bool = False
    colorSpace: str = "sRGB"
    alphaStatus: Literal["opaque_rgb", "transparent_defects", "invalid"] = "opaque_rgb"
    textureType: Literal["full_slab_texture", "clean_interior_texture", "rejected"] = (
        "full_slab_texture"
    )
    cropProvenance: str = "perspective_rectified_slab"
    geometryProvenance: str = "sam2_contour_quad_homography"
    materialValidationStatus: Literal["accepted", "needs_review", "rejected"]
    validationReport: TextureValidationReport
    warnings: list[str] = Field(default_factory=list)
    createdAt: str
    cacheHit: bool = False
    processingTimeMs: int = Field(..., ge=0)
    preparedTexturePngBase64: str | None = None
    interiorTexturePngBase64: str | None = None
    diagnostics: TextureDiagnosticsPreviews | None = None


class BookmatchPreviewResponse(BaseModel):
    textureId: str
    arrangement: Literal[
        "original",
        "horizontal_mirror",
        "vertical_mirror",
        "two_slab",
        "four_slab",
    ]
    isSimulatedDigitalBookmatch: bool = True
    disclaimer: str = (
        "Simulated digital bookmatch from a single prepared slab texture; "
        "does not guarantee physical consecutive-slab inventory."
    )
    dimensions: ImageBounds
    previewPngBase64: str
    processingTimeMs: int = Field(..., ge=0)
