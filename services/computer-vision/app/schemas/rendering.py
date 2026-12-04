"""Phase 02+ typed material rendering contracts (not executed in Phase 01)."""

from typing import Literal
from pydantic import BaseModel, Field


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
