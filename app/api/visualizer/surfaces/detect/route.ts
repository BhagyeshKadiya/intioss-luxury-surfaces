import { NextResponse } from "next/server";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import { getAiProviderStatus } from "@/lib/visualizer/providers";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { spaceId?: string };
    const status = getAiProviderStatus();

    if (body?.spaceId) {
      const space = VISUALIZER_SPACES.find((s) => s.id === body.spaceId);
      if (space) {
        return NextResponse.json({
          success: true,
          mode: "predefined-space",
          provider: "INTIOSS Pre-Mapped Architectural Geometry",
          surfaces: space.predefinedSurfaces,
        });
      }
    }

    return NextResponse.json({
      success: true,
      mode: status.segmentation.mode,
      provider: status.segmentation.provider,
      note:
        status.segmentation.mode === "local-cv"
          ? "External cloud SAM provider not configured; execute client Computer Vision plane detection & Smart Wand segmentation."
          : "Cloud segmentation configured.",
      surfaces: [],
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Surface detection service error." },
      { status: 500 }
    );
  }
}
