import { NextResponse } from "next/server";
import { getQrSession, saveQrSession } from "@/lib/visualizer/serverStore";
import { validateImageMagicBytes } from "@/lib/visualizer/security";

export async function GET(
  _request: Request,
  { params }: { params: { token: string } }
) {
  const session = getQrSession(params.token);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "QR session not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    session: {
      token: session.token,
      status: session.status,
      expiresAt: session.expiresAt,
      imageDataUrl: session.status === "uploaded" ? session.imageDataUrl : undefined,
      fileName: session.fileName,
      width: session.width,
      height: session.height,
    },
  });
}

export async function POST(
  request: Request,
  { params }: { params: { token: string } }
) {
  const session = getQrSession(params.token);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Invalid QR upload token." },
      { status: 404 }
    );
  }

  if (session.status === "expired" || new Date(session.expiresAt).getTime() < Date.now()) {
    session.status = "expired";
    saveQrSession(session);
    return NextResponse.json(
      { success: false, error: "This QR session has expired. Please generate a fresh QR code." },
      { status: 410 }
    );
  }

  if (session.status === "cancelled") {
    return NextResponse.json(
      { success: false, error: "This QR session was cancelled." },
      { status: 410 }
    );
  }

  if (session.status === "uploaded") {
    return NextResponse.json(
      { success: false, error: "Single-use QR token has already been used." },
      { status: 409 }
    );
  }

  try {
    const body = (await request.json()) as {
      imageDataUrl?: string;
      fileName?: string;
      width?: number;
      height?: number;
    };

    if (!body.imageDataUrl || typeof body.imageDataUrl !== "string") {
      return NextResponse.json(
        { success: false, error: "Missing image data." },
        { status: 400 }
      );
    }

    const match = body.imageDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return NextResponse.json(
        { success: false, error: "Invalid image data format." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(match[2], "base64");
    const sig = validateImageMagicBytes(buffer);
    if (!sig.valid) {
      return NextResponse.json({ success: false, error: sig.error }, { status: 400 });
    }

    session.status = "uploaded";
    session.imageDataUrl = body.imageDataUrl;
    session.fileName = (body.fileName || "mobile-space.jpg").slice(0, 80);
    session.width = body.width;
    session.height = body.height;
    saveQrSession(session);

    return NextResponse.json({ success: true, status: "uploaded" });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to process mobile image upload." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { token: string } }
) {
  const session = getQrSession(params.token);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "QR session not found." },
      { status: 404 }
    );
  }
  session.status = "cancelled";
  session.imageDataUrl = undefined;
  saveQrSession(session);
  return NextResponse.json({ success: true, status: "cancelled" });
}
