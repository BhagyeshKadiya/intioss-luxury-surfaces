import { NextResponse } from "next/server";
import {
  estimateGeometryWithCvService,
  getCvServiceConfig,
} from "@/lib/visualizer/cvServiceClient";

export async function POST(request: Request) {
  try {
    const cfg = getCvServiceConfig();
    const form = await request.formData();
    const file = form.get("file");
    const forceGeometry = form.get("forceGeometry") === "true";

    if (!(file instanceof Blob)) {
      return NextResponse.json(
        { success: false, error: "INVALID_IMAGE", message: "Image file is required." },
        { status: 400 }
      );
    }

    if (
      cfg.geometryProvider !== "python-cv" &&
      !(forceGeometry && process.env.NODE_ENV !== "production")
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "MODEL_NOT_CONFIGURED",
          message: "Python geometry provider is disabled in production.",
        },
        { status: 503 }
      );
    }

    const targetMaskFile = form.get("targetMaskFile");
    const protectedMaskFile = form.get("protectedMaskFile");

    const result = await estimateGeometryWithCvService({
      fileBlob: file,
      fileName: file instanceof File ? file.name : "space.jpg",
      targetMaskBlob: targetMaskFile instanceof Blob ? targetMaskFile : null,
      protectedMaskBlob: protectedMaskFile instanceof Blob ? protectedMaskFile : null,
      projectId: String(form.get("projectId") || "dev-lab"),
      imageId: String(form.get("imageId") || "dev-image"),
      imageVersion: Number(form.get("imageVersion") || 1),
      surfaceId: String(form.get("surfaceId") || "surf-floor-1"),
      surfaceType: String(form.get("surfaceType") || "floor"),
      maskAssetId: form.get("maskAssetId") ? String(form.get("maskAssetId")) : undefined,
      maskVersion: form.get("maskVersion") ? String(form.get("maskVersion")) : undefined,
      maskProvenance: String(form.get("maskProvenance") || "accepted_automatic"),
      includeDiagnostics: process.env.NODE_ENV !== "production",
      signal: request.signal,
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch {
    return NextResponse.json(
      { success: false, error: "Geometry estimation service error." },
      { status: 500 }
    );
  }
}
