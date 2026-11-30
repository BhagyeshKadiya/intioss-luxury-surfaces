import { DimensionUnit, EstimateInput, EstimateResult } from "./types";

const MM_PER_UNIT: Record<DimensionUnit, number> = {
  mm: 1,
  cm: 10,
  in: 25.4,
  ft: 304.8,
};

const SQMM_PER_SQFT = 304.8 * 304.8; // 92,903.04
const SQMM_PER_SQM = 1000 * 1000; // 1,000,000

/** Converts any supported linear unit to canonical millimeters. */
export function toMillimeters(value: number, unit: DimensionUnit): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Number((value * MM_PER_UNIT[unit]).toFixed(2));
}

/** Converts canonical millimeters to any target linear unit. */
export function fromMillimeters(mm: number, unit: DimensionUnit): number {
  if (!Number.isFinite(mm) || mm < 0) return 0;
  return Number((mm / MM_PER_UNIT[unit]).toFixed(2));
}

/** Formats canonical millimeter dimensions nicely in the chosen UI unit. */
export function formatDimensionPair(
  widthMm: number,
  heightMm: number,
  unit: DimensionUnit
): string {
  const w = fromMillimeters(widthMm, unit);
  const h = fromMillimeters(heightMm, unit);
  const suffix = unit === "in" ? '"' : ` ${unit}`;
  return `${w}${suffix} × ${h}${suffix}`;
}

/**
 * Parses catalog `specs.dimensions` strings (e.g. `130" x 79" (330 x 201 cm) · 20mm Thickness`)
 * into canonical millimeter dimensions. Falls back to standard architectural slab size if unparsed.
 */
export function parseDimensionsToMm(raw?: string): { widthMm: number; heightMm: number } {
  if (!raw) return { widthMm: 3020, heightMm: 1950 };

  // Prefer explicit cm in parentheses if present: `(330 x 201 cm)`
  const cmMatch = raw.match(/\((\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*cm\)/i);
  if (cmMatch) {
    return {
      widthMm: Math.round(Number(cmMatch[1]) * 10),
      heightMm: Math.round(Number(cmMatch[2]) * 10),
    };
  }

  // Next look for inches: `130" x 79"`
  const inMatch = raw.match(/(\d+(?:\.\d+)?)\s*["”]\s*[x×]\s*(\d+(?:\.\d+)?)\s*["”]?/i);
  if (inMatch) {
    return {
      widthMm: Math.round(Number(inMatch[1]) * 25.4),
      heightMm: Math.round(Number(inMatch[2]) * 25.4),
    };
  }

  return { widthMm: 3020, heightMm: 1950 };
}

/**
 * Deterministic Stone Material Estimation Calculation.
 * Uses canonical millimeter area math and enforces realistic edge/bookmatch rules.
 */
export function calculateStoneEstimate(input: EstimateInput): EstimateResult {
  const lenMm = toMillimeters(Math.max(0, input.length), input.unit);
  const widMm = toMillimeters(Math.max(0, input.width), input.unit);
  const htMm = toMillimeters(Math.max(0, input.height), input.unit);
  const rooms = Math.max(1, Math.round(input.roomCount || 1));

  // If width > 0 and length > 0 we compute floor/horizontal area; if height > 0 & width === 0 we treat as elevation wall.
  let singleAreaSqMm = 0;
  if (lenMm > 0 && widMm > 0 && htMm === 0) {
    singleAreaSqMm = lenMm * widMm;
  } else if (lenMm > 0 && htMm > 0 && widMm === 0) {
    singleAreaSqMm = lenMm * htMm;
  } else if (lenMm > 0 && widMm > 0 && htMm > 0) {
    // Both floor/length+width and wall height specified: treat primary plane as max(L*W, L*H) unless wall/floor separated
    singleAreaSqMm = lenMm * widMm;
  }

  const grossSqMm = singleAreaSqMm * rooms;
  const openingsSqMm = Math.max(0, input.openingsAreaSqFt || 0) * SQMM_PER_SQFT;
  const netSqMm = Math.max(0, grossSqMm - openingsSqMm);

  const extraPatternWastage =
    input.layoutPattern === "herringbone"
      ? 5
      : input.bookmatchRequired
      ? 5
      : 0;
  const effectiveWastage = Math.max(0, Math.min(45, (input.wastagePercent || 12) + extraPatternWastage));

  const requiredSqMm = netSqMm * (1 + effectiveWastage / 100);

  // Account for ~25mm perimeter blade kerf / squaring trim on usable slab dimensions
  const usableW = Math.max(200, (input.slabWidthMm || 3020) - 50);
  const usableH = Math.max(200, (input.slabHeightMm || 1950) - 50);
  const usableSlabSqMm = usableW * usableH;

  let theoreticalSlabCount =
    requiredSqMm > 0 ? Math.ceil(requiredSqMm / usableSlabSqMm) : 0;

  if (input.bookmatchRequired && theoreticalSlabCount > 0 && theoreticalSlabCount % 2 !== 0) {
    theoreticalSlabCount += 1; // Bookmatch requires paired consecutive slabs
  }

  return {
    grossAreaSqFt: Number((grossSqMm / SQMM_PER_SQFT).toFixed(2)),
    grossAreaSqM: Number((grossSqMm / SQMM_PER_SQM).toFixed(2)),
    netAreaSqFt: Number((netSqMm / SQMM_PER_SQFT).toFixed(2)),
    netAreaSqM: Number((netSqMm / SQMM_PER_SQM).toFixed(2)),
    requiredAreaSqFt: Number((requiredSqMm / SQMM_PER_SQFT).toFixed(2)),
    requiredAreaSqM: Number((requiredSqMm / SQMM_PER_SQM).toFixed(2)),
    usableSlabAreaSqFt: Number((usableSlabSqMm / SQMM_PER_SQFT).toFixed(2)),
    usableSlabAreaSqM: Number((usableSlabSqMm / SQMM_PER_SQM).toFixed(2)),
    theoreticalSlabCount,
    recommendedBookmatchPairs: input.bookmatchRequired
      ? Math.ceil(theoreticalSlabCount / 2)
      : 0,
    assumptions: [
      `Usable slab yields deducted 50mm perimeter trim (${usableW}mm × ${usableH}mm).`,
      `Applied wastage allowance: ${effectiveWastage}%${extraPatternWastage > 0 ? ` (includes +${extraPatternWastage}% pattern/bookmatch reserve)` : ""}.`,
      input.bookmatchRequired
        ? "Bookmatch enabled: slab count rounded up to even paired slabs."
        : "Standard single-sequence slab yield.",
    ],
    disclaimer:
      "Indicative architectural estimate only. Final slab quantities depend on laser site measurement, vein orientation, joint placement, cut-outs, and quarry block dimensions verified by INTIOSS technical engineers.",
    pricingStatus: "request-quotation",
  };
}
