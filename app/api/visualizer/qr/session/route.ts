import { NextResponse } from "next/server";
import { generateSecureToken } from "@/lib/visualizer/security";
import { saveQrSession } from "@/lib/visualizer/serverStore";
import { QrSessionRecord } from "@/lib/visualizer/types";

export async function POST(request: Request) {
  try {
    let projectId: string | undefined;
    try {
      const body = (await request.json()) as { projectId?: string };
      projectId = typeof body?.projectId === "string" ? body.projectId : undefined;
    } catch {
      // Optional JSON body
    }

    const token = generateSecureToken(18);
    const now = Date.now();
    const session: QrSessionRecord = {
      token,
      projectId,
      status: "pending",
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 15 * 60 * 1000).toISOString(),
    };

    saveQrSession(session);

    return NextResponse.json({
      success: true,
      token: session.token,
      expiresAt: session.expiresAt,
      mobilePath: `/ai-visualizer/upload/mobile/${session.token}`,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not initialize QR upload session." },
      { status: 500 }
    );
  }
}
