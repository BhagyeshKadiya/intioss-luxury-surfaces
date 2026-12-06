import { NextResponse } from "next/server";
import { previewBookmatchWithCvService } from "@/lib/visualizer/cvServiceClient";

const VALID_ARRANGEMENTS = new Set([
  "original",
  "horizontal_mirror",
  "vertical_mirror",
  "two_slab",
  "four_slab",
]);

export async function POST(request: Request) {
  try {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        {
          status: "error",
          error: {
            code: "MODEL_NOT_CONFIGURED",
            message: "Bookmatch preview lab endpoint is disabled in production.",
          },
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as {
      textureId?: string;
      projectId?: string;
      arrangement?: string;
    };

    const textureId = String(body.textureId || "");
    const projectId = String(body.projectId || "dev-texture-lab");
    const arrangement = String(body.arrangement || "two_slab");

    if (!textureId || !VALID_ARRANGEMENTS.has(arrangement)) {
      return NextResponse.json(
        {
          status: "error",
          error: {
            code: "INVALID_REQUEST",
            message: "Valid textureId and arrangement are required.",
          },
        },
        { status: 400 }
      );
    }

    const result = await previewBookmatchWithCvService({
      textureId,
      projectId,
      arrangement: arrangement as
        | "original"
        | "horizontal_mirror"
        | "vertical_mirror"
        | "two_slab"
        | "four_slab",
      signal: request.signal,
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Bookmatch preview error.";
    return NextResponse.json(
      {
        status: "error",
        error: {
          code: "BOOKMATCH_FAILED",
          message,
        },
      },
      { status: 500 }
    );
  }
}
