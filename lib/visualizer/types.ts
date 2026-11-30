import { ApplicationArea, FinishType, StoneProduct } from "@/lib/types";

export type DimensionUnit = "mm" | "cm" | "in" | "ft";
export type AreaUnit = "sqft" | "sqm";

export type VisualizerApplicationType =
  | ApplicationArea
  | "Kitchen Backsplash"
  | "Staircase"
  | "Vanity Top"
  | "Facade"
  | "Reception Counter"
  | "Fireplace"
  | "Window Jamb"
  | "Backlit Wall Panels";

export type SpaceCategory =
  | "All Spaces"
  | "Living Room"
  | "Bedroom"
  | "Bathroom"
  | "Powder Room"
  | "Kitchen"
  | "Kitchen Countertop"
  | "Dining Room"
  | "Table Top"
  | "Lobby"
  | "Reception"
  | "Hotel"
  | "Resort"
  | "Commercial Space"
  | "Office"
  | "Exterior"
  | "Villa Facade"
  | "Staircase"
  | "Terrace"
  | "Exterior Flooring"
  | "Parking Area"
  | "Window Jamb"
  | "Feature Wall"
  | "Fireplace"
  | "Luxury Retail";

export type SurfaceType =
  | "Floor"
  | "Interior Wall"
  | "Exterior Wall"
  | "Feature Wall"
  | "Facade"
  | "Kitchen Countertop"
  | "Kitchen Island"
  | "Backsplash"
  | "Bathroom Wall"
  | "Bathroom Floor"
  | "Vanity Countertop"
  | "Dining Tabletop"
  | "Coffee Tabletop"
  | "Stair Tread"
  | "Stair Riser"
  | "Column"
  | "Fireplace"
  | "Exterior Flooring"
  | "Window Jamb";

export interface Point2D {
  x: number; // Normalized 0..1 relative to image width
  y: number; // Normalized 0..1 relative to image height
}

/** Four corners in order: top-left, top-right, bottom-right, bottom-left */
export type PerspectiveQuad = [Point2D, Point2D, Point2D, Point2D];

export type BookmatchMode =
  | "none"
  | "2-slab-h"
  | "2-slab-v"
  | "4-slab-butterfly"
  | "4-slab-reverse-butterfly"
  | "4-slab-diamond"
  | "4-slab-cross-book"
  | "4-slab-open-book";

export type BookmatchVariantId =
  | "standard-lr"
  | "reverse-lr"
  | "mirrored-tb"
  | "reverse-tb"
  | "flip-both-lr"
  | "rotated-180-mirror"
  | "diagonal-book"
  | "vertical-split-lr"
  | "chevron-up"
  | "chevron-down"
  | "butterfly-center"
  | "reverse-butterfly-split"
  | "quarter-turn-cw"
  | "quarter-turn-ccw"
  | "open-vein-spread"
  | "closed-vein-converge";

export type LayoutPatternType =
  | "full-slab"
  | "seamless"
  | "grid"
  | "brick"
  | "half-overlap"
  | "third-overlap"
  | "vertical-stack"
  | "horizontal-stack"
  | "random-stagger"
  | "large-format"
  | "herringbone"
  | "custom";

export type StoneFinishOption =
  | FinishType
  | "Gloss"
  | "Matte"
  | "Satin";

export interface LayoutConfig {
  pattern: LayoutPatternType;
  rotationDeg: number; // 0..360
  scale: number; // 0.35..2.5
  slabWidthMm: number;
  slabHeightMm: number;
  offsetX: number; // -1..1
  offsetY: number; // -1..1
  jointWidthMm: number; // 0..12
  jointColor: string;
}

export interface BookmatchConfig {
  enabled: boolean;
  mode: BookmatchMode;
  variantId: BookmatchVariantId;
  flipHorizontal: boolean;
  flipVertical: boolean;
  rotationDeg: number;
  slabOrder: number[];
  seamAlignment: number; // -0.5..0.5
}

export interface FinishConfig {
  finish: StoneFinishOption;
  brightness: number; // -5..5, default 0
  reflectionIntensity: number; // 0..100
  roughness: number; // 0..100
  highlightStrength: number; // 0..100
}

export interface VisualizerSurface {
  id: string;
  label: string;
  surfaceType: SurfaceType;
  application: VisualizerApplicationType;
  polygon: Point2D[];
  excludePolygons?: Point2D[][];
  quad: PerspectiveQuad;
  /** Optional raw raster mask (width x height Uint8Clamped values 0..255) encoded in runtime memory, not inside global JSON snapshots */
  hasCustomRasterMask?: boolean;
  stoneSlug: string | null;
  customStoneId?: string | null;
  visible: boolean;
  bookmatch: BookmatchConfig;
  layout: LayoutConfig;
  finish: FinishConfig;
  detectedBy: "predefined" | "smart-wand" | "manual-brush" | "manual-polygon" | "ai-plane";
  confidence?: number;
}

export interface VisualizerSpace {
  id: string;
  slug: string;
  name: string;
  category: SpaceCategory;
  categories: SpaceCategory[];
  environment: "Interior" | "Exterior";
  roomSize: "Compact" | "Medium" | "Grand";
  imageUrl: string;
  verifiedDimensionsNote?: string;
  recommendedApplication: VisualizerApplicationType;
  predefinedSurfaces: Array<{
    id: string;
    label: string;
    surfaceType: SurfaceType;
    application: VisualizerApplicationType;
    polygon: Point2D[];
    excludePolygons?: Point2D[][];
    quad: PerspectiveQuad;
  }>;
}

export interface CustomStoneAsset {
  id: string;
  name: string;
  imageDataUrl: string;
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
  finish: StoneFinishOption;
  bookmatchPreferred: boolean;
  isCustomerProvided: true;
  createdAt: string;
}

export interface EstimateInput {
  length: number;
  width: number;
  height: number;
  unit: DimensionUnit;
  openingsAreaSqFt: number;
  roomCount: number;
  slabWidthMm: number;
  slabHeightMm: number;
  wastagePercent: number;
  layoutPattern: LayoutPatternType;
  bookmatchRequired: boolean;
}

export interface EstimateResult {
  grossAreaSqFt: number;
  grossAreaSqM: number;
  netAreaSqFt: number;
  netAreaSqM: number;
  requiredAreaSqFt: number;
  requiredAreaSqM: number;
  usableSlabAreaSqFt: number;
  usableSlabAreaSqM: number;
  theoreticalSlabCount: number;
  recommendedBookmatchPairs: number;
  assumptions: string[];
  disclaimer: string;
  pricingStatus: "request-quotation";
}

export interface ProjectVersion {
  id: string;
  label: string;
  createdAt: string;
  surfaces: VisualizerSurface[];
  thumbnailDataUrl?: string;
}

export interface VisualizerProject {
  id: string;
  ownerToken: string;
  name: string;
  spaceId: string | null;
  spaceImageUrl: string;
  isCustomUpload: boolean;
  application: VisualizerApplicationType;
  surfaces: VisualizerSurface[];
  versions: ProjectVersion[];
  favorite: boolean;
  thumbnailDataUrl?: string;
  estimate?: EstimateResult;
  createdAt: string;
  updatedAt: string;
}

export interface ShareLinkRecord {
  token: string;
  projectId: string;
  projectName: string;
  spaceImageUrl: string;
  renderedImageUrl: string;
  primaryStoneSlug: string | null;
  surfacesSummary: Array<{ label: string; stoneName: string; stoneSlug: string; finish: string; layout: string }>;
  createdAt: string;
  expiresAt: string | null;
  revoked: boolean;
}

export interface QrSessionRecord {
  token: string;
  projectId?: string;
  status: "pending" | "uploaded" | "expired" | "cancelled";
  imageDataUrl?: string;
  fileName?: string;
  width?: number;
  height?: number;
  createdAt: string;
  expiresAt: string;
}

export interface CatalogStoneExtended extends StoneProduct {
  widthMm: number;
  heightMm: number;
  thicknessMm: number[];
  shade: "Light" | "Medium" | "Dark";
  bookmatchAvailable: boolean;
}

export interface AiProviderStatus {
  segmentation: { provider: string; configured: boolean; mode: "cloud-ai" | "local-cv" };
  depth: { provider: string; configured: boolean; mode: "cloud-ai" | "planar-homography" };
  embeddings: { provider: string; configured: boolean; mode: "cloud-ai" | "canvas-lab-sobel" };
  assistant: { provider: string; configured: boolean; mode: "llm-rag" | "deterministic-rag" };
}
