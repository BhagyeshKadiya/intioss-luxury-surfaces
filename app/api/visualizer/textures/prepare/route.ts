import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { findCatalogStoneBySlug } from "@/lib/visualizer/catalogBridge";
import { prepareStoneTextureWithCvService } from "@/lib/visualizer/cvServiceClient";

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
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : "image/jpeg";
  return {
    blob: new Blob([buf], { type: mime }),
    fileName: path.basename(resolved),
  };
}

export async function POST(request: Request) {
  try {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        {
          status: "error",
          error: {
            code: "MODEL_NOT_CONFIGURED",
            message: "Texture preparation lab endpoint is disabled in production.",
          },
        },
        { status: 503 }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let fileBlob: Blob | null = null;
    let fileName = "slab.png";
    let stoneId = "";
    let projectId = "dev-texture-lab";
    let sourceAssetId = "";
    let isPublicCatalog = true;
    let slabWidthMm: number | null = null;
    let slabHeightMm: number | null = null;
    let slabThicknessMm: number | null = null;
    let maxEdge = 1024;
    let includeDiagnostics = true;

    if (contentType.includes("application/json")) {
      const body = (await request.json()) as Record<string, unknown>;
      stoneId = String(body.stoneId || "");
      projectId = String(body.projectId || "dev-texture-lab");
      sourceAssetId = String(body.sourceAssetId || "");
      isPublicCatalog = body.isPublicCatalog !== false;
      slabWidthMm = typeof body.slabWidthMm === "number" ? body.slabWidthMm : null;
      slabHeightMm = typeof body.slabHeightMm === "number" ? body.slabHeightMm : null;
      slabThicknessMm = typeof body.slabThicknessMm === "number" ? body.slabThicknessMm : null;
      maxEdge = typeof body.maxEdge === "number" ? body.maxEdge : 1024;
      includeDiagnostics = body.includeDiagnostics !== false;
    } else {
      const form = await request.formData();
      const file = form.get("file");
      if (file instanceof Blob) {
        const ab = await file.arrayBuffer();
        fileBlob = new Blob([ab], { type: file.type || "image/png" });
        fileName = file instanceof File ? file.name : "slab.png";
      }
      stoneId = String(form.get("stoneId") || "");
      projectId = String(form.get("projectId") || "dev-texture-lab");
      sourceAssetId = String(form.get("sourceAssetId") || "");
      isPublicCatalog = form.get("isPublicCatalog") !== "false";
      slabWidthMm = form.get("slabWidthMm") ? Number(form.get("slabWidthMm")) : null;
      slabHeightMm = form.get("slabHeightMm") ? Number(form.get("slabHeightMm")) : null;
      slabThicknessMm = form.get("slabThicknessMm") ? Number(form.get("slabThicknessMm")) : null;
      maxEdge = form.get("maxEdge") ? Number(form.get("maxEdge")) : 1024;
      includeDiagnostics = form.get("includeDiagnostics") !== "false";
    }

    const catalogStone = stoneId ? findCatalogStoneBySlug(stoneId) : undefined;
    if (!fileBlob) {
      if (stoneId === "__negative_installed_room__") {
        const loaded = await readCanonicalPublicImage(
          "/images/stones/statuario/statuario-flooring.png"
        );
        fileBlob = loaded.blob;
        fileName = loaded.fileName;
        stoneId = "statuario-marble";
        if (!sourceAssetId) {
          sourceAssetId = "negative-installed-room-statuario";
        }
        isPublicCatalog = false;
      } else if (!catalogStone) {
        return NextResponse.json(
          {
            status: "error",
            error: {
              code: "INVALID_IMAGE",
              message: "Either an uploaded file or a valid canonical catalog stoneId is required.",
            },
          },
          { status: 400 }
        );
      } else {
        const loaded = await readCanonicalPublicImage(catalogStone.primaryImage);
        fileBlob = loaded.blob;
        fileName = loaded.fileName;
        if (!sourceAssetId) {
          sourceAssetId = `catalog-${catalogStone.slug}`;
        }
        if (slabWidthMm === null) slabWidthMm = catalogStone.widthMm;
        if (slabHeightMm === null) slabHeightMm = catalogStone.heightMm;
        if (slabThicknessMm === null) slabThicknessMm = catalogStone.thicknessMm?.[0] ?? 20;
      }
    } else {
      if (!stoneId) stoneId = "custom-upload";
      if (!sourceAssetId) sourceAssetId = `upload-${fileName}`;
    }

    const result = await prepareStoneTextureWithCvService({
      fileBlob,
      fileName,
      projectId,
      stoneId,
      sourceAssetId,
      isPublicCatalog,
      slabWidthMm,
      slabHeightMm,
      slabThicknessMm,
      maxEdge,
      includeDiagnostics,
      signal: request.signal,
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Texture preparation error.";
    return NextResponse.json(
      {
        status: "error",
        error: {
          code: "TEXTURE_PREP_FAILED",
          message,
        },
      },
      { status: 500 }
    );
  }
}
