import { NextResponse } from "next/server";
import { findCatalogStoneBySlug } from "@/lib/visualizer/catalogBridge";
import {
  generateTrustedRenderWithCvService,
  getCvServiceConfig,
} from "@/lib/visualizer/cvServiceClient";
import {
  getOrCreateAuthorizedSession,
  scopeProjectIdToSession,
} from "@/lib/visualizer/guestSession";

export async function POST(request: Request) {
  try {
    const cfg = getCvServiceConfig();
    const isAuthorizedEnv =
      process.env.NODE_ENV !== "production" ||
      cfg.stagingEnabled ||
      cfg.activeEngine === "python-cv";
    if (!isAuthorizedEnv) {
      return NextResponse.json(
        {
          status: "error",
          error: {
            code: "MODEL_NOT_CONFIGURED",
            message: "Trusted precision rendering is disabled in production.",
          },
        },
        { status: 503 }
      );
    }

    const session = await getOrCreateAuthorizedSession();
    const body = (await request.json()) as Record<string, unknown>;
    const rawProjectId = String(body.projectId || "default");
    const scopedProjectId = scopeProjectIdToSession(rawProjectId, session.sessionId);

    const stoneId = String(body.stoneId || "");
    const stone = findCatalogStoneBySlug(stoneId);
    if (!stone) {
      return NextResponse.json(
        {
          status: "error",
          error: { code: "INVALID_STONE", message: "Authorized INTIOSS catalog stone required." },
        },
        { status: 400 }
      );
    }

    const originalImageId = String(body.originalImageId || "");
    const surfaceId = String(body.surfaceId || "");
    const geometryId = String(body.geometryId || "");
    if (!originalImageId || !surfaceId || !geometryId) {
      return NextResponse.json(
        {
          status: "error",
          error: {
            code: "INVALID_ASSET_REFERENCE",
            message: "originalImageId, surfaceId, and geometryId are required.",
          },
        },
        { status: 400 }
      );
    }

    const result = await generateTrustedRenderWithCvService({
      projectId: scopedProjectId,
      originalImageId,
      imageVersion: Number(body.imageVersion || 1),
      surfaceId,
      geometryId,
      geometryVersion: Number(body.geometryVersion || 1),
      stoneId: stone.slug,
      textureId: body.textureId ? String(body.textureId) : undefined,
      textureVersion: Number(body.textureVersion || 1),
      layout: String(body.layout || "repeated_slab"),
      rotationDegrees: Number(body.rotationDegrees || 0),
      scaleFactor: Number(body.scaleFactor || 1.0),
      bookmatch: String(body.bookmatch || "off"),
      finishProfile: String(body.finishProfile || "polished"),
      lightingMode: String(body.lightingMode || "lit_precision_preview"),
      outputMaxEdge: typeof body.outputMaxEdge === "number" ? body.outputMaxEdge : 1024,
      signal: request.signal,
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        error: {
          code: "TRUSTED_RENDER_FAILED",
          message: err instanceof Error ? err.message : "Trusted rendering error.",
        },
      },
      { status: 500 }
    );
  }
}
