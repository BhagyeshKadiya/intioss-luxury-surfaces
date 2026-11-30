import { PRODUCTS } from "@/data/products";
import { StoneProduct } from "@/lib/types";
import { parseDimensionsToMm } from "./units";
import {
  BookmatchConfig,
  CatalogStoneExtended,
  FinishConfig,
  LayoutConfig,
  VisualizerApplicationType,
} from "./types";

function deriveShade(colorFamily: string): "Light" | "Medium" | "Dark" {
  const c = colorFamily.toLowerCase();
  if (c.includes("white") || c.includes("beige") || c.includes("ivory") || c.includes("pink")) {
    return "Light";
  }
  if (c.includes("black") || c.includes("brown") || c.includes("green") || c.includes("charcoal")) {
    return "Dark";
  }
  return "Medium";
}

function parseThicknessNumbers(thicknesses: string[]): number[] {
  const nums = thicknesses
    .map((t) => {
      const m = t.match(/(\d+(?:\.\d+)?)\s*mm/i);
      return m ? Number(m[1]) : null;
    })
    .filter((n): n is number => n !== null);
  return nums.length > 0 ? nums : [20];
}

export function getExtendedCatalog(): CatalogStoneExtended[] {
  return PRODUCTS.map((p) => {
    const { widthMm, heightMm } = parseDimensionsToMm(p.specs?.dimensions);
    const isMarbleOrQuartzite =
      p.subCategory === "Marble" ||
      p.subCategory === "Quartzite" ||
      p.veining === "Bookmatch-ready";
    return {
      ...p,
      widthMm,
      heightMm,
      thicknessMm: parseThicknessNumbers(p.thicknesses),
      shade: deriveShade(p.colorFamily),
      bookmatchAvailable: isMarbleOrQuartzite,
    };
  });
}

export function findCatalogStoneBySlug(slug?: string | null): CatalogStoneExtended | undefined {
  if (!slug) return undefined;
  return getExtendedCatalog().find((s) => s.slug === slug);
}

/**
 * Checks verified stone compatibility for an architectural application.
 * Never invents claims about slip, acid, or exterior durability not supported by catalog data.
 */
export function getApplicationCompatibility(
  stone: StoneProduct,
  application: VisualizerApplicationType
): { recommended: boolean; advisory: string | null } {
  const appLower = application.toLowerCase();
  const isDirectMatch = (stone.applications || []).some(
    (a) => a.toLowerCase() === appLower || appLower.includes(a.toLowerCase()) || a.toLowerCase().includes(appLower)
  );

  // Additional verified semantic mappings (e.g., Kitchen Backsplash maps to Kitchen Countertop / Wall Cladding Interior)
  const sub = (stone.subCategory || stone.category || "").toLowerCase();
  const isQuartzite = sub.includes("quartz");
  const isMarble = sub.includes("marble");

  if (appLower.includes("backsplash") || appLower.includes("vanity") || appLower.includes("reception")) {
    const wallOrCounter = (stone.applications || []).some((a) =>
      /wall cladding — interior|kitchen countertop|bathroom|table top/i.test(a)
    );
    if (wallOrCounter) {
      return { recommended: true, advisory: null };
    }
  }

  if (appLower.includes("fireplace") || appLower.includes("feature wall")) {
    const interiorWall = (stone.applications || []).some((a) =>
      /wall cladding — interior|feature wall/i.test(a)
    );
    if (interiorWall) {
      return { recommended: true, advisory: null };
    }
  }

  if (!isDirectMatch) {
    return {
      recommended: false,
      advisory: `${stone.name} does not list "${application}" in its primary verified applications (${stone.applications.join(
        ", "
      )}). Please verify structural suitability, slip finish, and sealer specification with an INTIOSS stone specialist before ordering.`,
    };
  }

  if (isMarble && (appLower.includes("kitchen") || appLower.includes("exterior"))) {
    return {
      recommended: true,
      advisory: `Advisory: ${stone.name} is a natural marble. Periodic sealing is recommended, and Honed/Leathered/Flamed finishes should be verified for wet or culinary exposure.`,
    };
  }

  if (isQuartzite && appLower.includes("bathroom") && appLower.includes("floor")) {
    return {
      recommended: true,
      advisory:
        "Advisory: Specify a Honed or Leathered finish for wet floor areas and verify slip resistance on site.",
    };
  }

  return { recommended: true, advisory: null };
}

export function createDefaultBookmatchConfig(stone?: CatalogStoneExtended): BookmatchConfig {
  return {
    enabled: Boolean(stone?.bookmatchAvailable),
    mode: stone?.bookmatchAvailable ? "2-slab-h" : "none",
    variantId: "standard-lr",
    flipHorizontal: false,
    flipVertical: false,
    rotationDeg: 0,
    slabOrder: [0, 1, 2, 3],
    seamAlignment: 0,
  };
}

export function createDefaultLayoutConfig(
  stone?: CatalogStoneExtended,
  application?: VisualizerApplicationType
): LayoutConfig {
  const isFloorOrFacade =
    application === "Flooring" ||
    application === "Exterior Flooring" ||
    application === "Facade" ||
    application === "Wall Cladding — Exterior";

  return {
    pattern: isFloorOrFacade ? "large-format" : "full-slab",
    rotationDeg: 0,
    scale: isFloorOrFacade ? 0.9 : 1,
    slabWidthMm: stone?.widthMm || 3020,
    slabHeightMm: stone?.heightMm || 1950,
    offsetX: 0,
    offsetY: 0,
    jointWidthMm: isFloorOrFacade ? 1.5 : 2,
    jointColor: "#D6CEC2",
  };
}

export function createDefaultFinishConfig(stone?: CatalogStoneExtended): FinishConfig {
  const defaultFinish = stone?.finishes?.[0] || "Polished";
  return {
    finish: defaultFinish,
    brightness: 0,
    reflectionIntensity: defaultFinish === "Polished" ? 45 : 15,
    roughness: defaultFinish === "Polished" ? 15 : 55,
    highlightStrength: defaultFinish === "Polished" ? 40 : 12,
  };
}
