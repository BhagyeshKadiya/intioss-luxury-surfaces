import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import { findCatalogStoneBySlug } from "@/lib/visualizer/catalogBridge";
import {
  generatePrecisionRenderWithCvService,
  getCvServiceConfig,
} from "@/lib/visualizer/cvServiceClient";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");

async function readCanonicalPublicImage(publicRelativeUrl: string): Promise<{
  blob: Blob;
  fileName: string;
}> {
  const cleanRel = publicRelativeUrl.replace(/^\/+/, "");
  const resolved = path.resolve(PUBLIC_DIR, cleanRel);
  if (!resolved.startsWith(PUBLIC_DIR + path.sep)) {
    throw new Error("Invalid canonical asset path.");
  }
  const buf = await fs.readFile(resolved);
  const ext = path.extname(resolved).toLowerCase();
  const mime =
    ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  return {
    blob: new Blob([buf], { type: mime }),
    fileName: path.basename(resolved),
  };
}

function base64PngToBlob(b64: string): Blob {
  const clean = b64.replace(/^data:image\/\w+;base64,/, "");
  const buf = Buffer.from(clean, "base64");
  return new Blob([buf], { type: "image/png" });
}

export async function POST(request: Request) {
  try {
    const cfg = getCvServiceConfig();
    if (process.env.NODE_ENV === "production" && !cfg.precisionRenderingEnabled) {
      return NextResponse.json(
        {
          status: "error",
          error: {
            code: "MODEL_NOT_CONFIGURED",
            message: "Precision rendering lab endpoint is disabled in production.",
          },
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const spaceId = String(body.spaceId || "");
    const stoneId = String(body.stoneId || "");
    const targetMaskB64 = String(body.targetMaskBase64 || "");
    const protectedMaskB64 = body.protectedMaskBase64
      ? String(body.protectedMaskBase64)
      : "";

    const space = VISUALIZER_SPACES.find((s) => s.id === spaceId);
    if (!space) {
      return NextResponse.json(
        {
          status: "error",
          error: { code: "INVALID_IMAGE", message: "Canonical spaceId is required." },
        },
        { status: 400 }
      );
    }
    const stone = findCatalogStoneBySlug(stoneId);
    if (!stone) {
      return NextResponse.json(
        {
          status: "error",
          error: { code: "INVALID_IMAGE", message: "Canonical catalog stoneId is required." },
        },
        { status: 400 }
      );
    }
    if (!targetMaskB64) {
      return NextResponse.json(
        {
          status: "error",
          error: { code: "INVALID_MASK", message: "Target mask PNG is required." },
        },
        { status: 400 }
      );
    }

    const loadedSpace = await readCanonicalPublicImage(space.imageUrl);
    const targetMaskBlob = base64PngToBlob(targetMaskB64);
    const protectedMaskBlob = protectedMaskB64 ? base64PngToBlob(protectedMaskB64) : null;

    const result = await generatePrecisionRenderWithCvService({
      fileBlob: loadedSpace.blob,
      fileName: loadedSpace.fileName,
      targetMaskBlob,
      protectedMaskBlob,
      projectId: String(body.projectId || "dev-precision-render"),
      originalImageId: space.id,
      imageVersion: Number(body.imageVersion || 1),
      surfaceId: String(body.surfaceId || "surf-floor-1"),
      surfaceType: String(body.surfaceType || "floor"),
      stoneId: stone.slug,
      textureId: body.textureId ? String(body.textureId) : undefined,
      textureVersion: Number(body.textureVersion || 1),
      geometryId: String(body.geometryId || "geom-1"),
      geometryVersion: Number(body.geometryVersion || 1),
      homographyPlaneToImageJson: JSON.stringify(body.homographyPlaneToImage || []),
      homographyImageToPlaneJson: JSON.stringify(body.homographyImageToPlane || []),
      maskProvenance: String(body.maskProvenance || "accepted_automatic"),
      geometryProvenance: String(body.geometryProvenance || "depth_anything_v2_ransac"),
      orientationConsistencyStatus: String(body.orientationConsistencyStatus || "consistent"),
      layout: String(body.layout || "repeated_slab"),
      rotationDegrees: Number(body.rotationDegrees || 0),
      scaleFactor: Number(body.scaleFactor || 1.0),
      bookmatch: String(body.bookmatch || "off"),
      samplingMode: String(body.samplingMode || "bicubic_mip"),
      outputMaxEdge: typeof body.outputMaxEdge === "number" ? body.outputMaxEdge : 1024,
      lightingMode:
        body.lightingMode === "lit_precision_preview"
          ? "lit_precision_preview"
          : "unlit_opaque_replacement",
      finishProfile:
        body.finishProfile === "honed" || body.finishProfile === "matte"
          ? body.finishProfile
          : "polished",
      contactShadowsEnabled:
        typeof body.contactShadowsEnabled === "boolean" ? body.contactShadowsEnabled : true,
      aoEnabled: typeof body.aoEnabled === "boolean" ? body.aoEnabled : true,
      reflectionEnabled:
        typeof body.reflectionEnabled === "boolean" ? body.reflectionEnabled : undefined,
      disableCache: body.disableCache === true,
      includeDiagnostics: process.env.NODE_ENV !== "production" && body.includeDiagnostics !== false,
      signal: request.signal,
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Precision rendering error.";
    return NextResponse.json(
      {
        status: "error",
        error: { code: "RENDER_FAILED", message },
      },
      { status: 500 }
    );
  }
}
