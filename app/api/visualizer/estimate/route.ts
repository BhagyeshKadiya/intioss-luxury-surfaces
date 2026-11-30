import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateStoneEstimate } from "@/lib/visualizer/units";
import { findCatalogStoneBySlug } from "@/lib/visualizer/catalogBridge";

const estimateSchema = z.object({
  length: z.number().nonnegative().max(100000),
  width: z.number().nonnegative().max(100000),
  height: z.number().nonnegative().max(100000).default(0),
  unit: z.enum(["mm", "cm", "in", "ft"]).default("ft"),
  openingsAreaSqFt: z.number().nonnegative().max(10000).default(0),
  roomCount: z.number().int().min(1).max(100).default(1),
  stoneSlug: z.string().optional(),
  slabWidthMm: z.number().positive().max(6000).optional(),
  slabHeightMm: z.number().positive().max(6000).optional(),
  wastagePercent: z.number().min(0).max(50).default(12),
  layoutPattern: z
    .enum([
      "full-slab",
      "seamless",
      "grid",
      "brick",
      "half-overlap",
      "third-overlap",
      "vertical-stack",
      "horizontal-stack",
      "random-stagger",
      "large-format",
      "herringbone",
      "custom",
    ])
    .default("full-slab"),
  bookmatchRequired: z.boolean().default(false),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = estimateSchema.parse(body);
    const stone = findCatalogStoneBySlug(parsed.stoneSlug);

    const result = calculateStoneEstimate({
      length: parsed.length,
      width: parsed.width,
      height: parsed.height,
      unit: parsed.unit,
      openingsAreaSqFt: parsed.openingsAreaSqFt,
      roomCount: parsed.roomCount,
      slabWidthMm: parsed.slabWidthMm || stone?.widthMm || 3020,
      slabHeightMm: parsed.slabHeightMm || stone?.heightMm || 1950,
      wastagePercent: parsed.wastagePercent,
      layoutPattern: parsed.layoutPattern,
      bookmatchRequired: parsed.bookmatchRequired,
    });

    return NextResponse.json({ success: true, estimate: result });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: err.errors[0]?.message || "Invalid estimate input." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Could not calculate estimate." },
      { status: 500 }
    );
  }
}
