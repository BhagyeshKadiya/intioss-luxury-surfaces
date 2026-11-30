import { NextResponse } from "next/server";
import { validateImageMagicBytes } from "@/lib/visualizer/security";

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      const declaredSizeRaw = form.get("declaredSize");
      const declaredSize = declaredSizeRaw ? Number(declaredSizeRaw) : undefined;
      if (!(file instanceof File)) {
        return NextResponse.json(
          { valid: false, error: "No image file provided." },
          { status: 400 }
        );
      }
      if (
        declaredSize !== undefined &&
        (!Number.isFinite(declaredSize) ||
          declaredSize <= 0 ||
          declaredSize > Number(process.env.VISUALIZER_MAX_UPLOAD_MB || "25") * 1024 * 1024)
      ) {
        return NextResponse.json(
          {
            valid: false,
            error: `File exceeds maximum allowed limit of ${process.env.VISUALIZER_MAX_UPLOAD_MB || "25"} MB.`,
          },
          { status: 400 }
        );
      }
      const arr = new Uint8Array(await file.arrayBuffer());
      const check = validateImageMagicBytes(arr);
      if (!check.valid) {
        return NextResponse.json({ valid: false, error: check.error }, { status: 400 });
      }
      return NextResponse.json({
        valid: true,
        mimeType: check.mimeType,
        bytes: declaredSize ?? arr.byteLength,
        name: file.name,
      });
    }

    const body = (await request.json()) as { dataUrl?: string; sizeBytes?: number };
    if (!body?.dataUrl || typeof body.dataUrl !== "string") {
      return NextResponse.json(
        { valid: false, error: "Missing image payload." },
        { status: 400 }
      );
    }

    const match = body.dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return NextResponse.json(
        { valid: false, error: "Malformed base64 image payload." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(match[2], "base64");
    const check = validateImageMagicBytes(bytes);
    if (!check.valid) {
      return NextResponse.json({ valid: false, error: check.error }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      mimeType: check.mimeType,
      bytes: bytes.byteLength,
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Failed to validate image upload." },
      { status: 500 }
    );
  }
}
