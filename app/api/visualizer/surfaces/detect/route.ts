import { NextResponse } from "next/server";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import { getAiProviderStatus } from "@/lib/visualizer/providers";
import {
  detectSurfacesWithCvService,
  getCvServiceConfig,
} from "@/lib/visualizer/cvServiceClient";

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    const cvConfig = getCvServiceConfig();

    // Multipart upload -> experimental Python AI semantic segmentation (when enabled or explicitly requested in dev)
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      const forceAi = form.get("forceAi") === "true";

      if (!(file instanceof Blob)) {
        return NextResponse.json(
          { success: false, error: "INVALID_IMAGE", message: "Image file is required." },
          { status: 400 }
        );
      }

      if (
        cvConfig.detectionProvider !== "python-cv" &&
        !(forceAi && process.env.NODE_ENV !== "production")
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "MODEL_NOT_CONFIGURED",
            message: "Python semantic detection provider is disabled (VISUALIZER_DETECTION_PROVIDER=legacy).",
          },
          { status: 503 }
        );
      }

      const fileName = file instanceof File ? file.name : "upload.jpg";
      const isDev = process.env.NODE_ENV !== "production";
      const result = await detectSurfacesWithCvService({
        fileBlob: file,
        fileName,
        projectId: String(form.get("projectId") || "dev-project"),
        imageId: String(form.get("imageId") || "dev-image"),
        imageVersion: Number(form.get("imageVersion") || 1),
        useCase: String(form.get("useCase") || "flooring"),
        requestedSurfaceTypes: String(form.get("requestedSurfaceTypes") || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        includeDiagnostics: isDev && form.get("includeDiagnostics") === "true",
        enableRefinement: isDev ? form.get("enableRefinement") !== "false" : true,
        signal: request.signal,
      });

      return NextResponse.json(result.data, { status: result.status });
    }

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
