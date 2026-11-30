import { NextResponse } from "next/server";
import { generateSecureToken } from "@/lib/visualizer/security";
import { saveShareRecord } from "@/lib/visualizer/serverStore";
import { ShareLinkRecord } from "@/lib/visualizer/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      projectId?: string;
      projectName?: string;
      spaceImageUrl?: string;
      renderedImageUrl?: string;
      primaryStoneSlug?: string | null;
      surfacesSummary?: ShareLinkRecord["surfacesSummary"];
      expiresInHours?: number | null;
    };

    if (!body.projectId || !body.spaceImageUrl || !body.renderedImageUrl) {
      return NextResponse.json(
        { success: false, error: "Missing visualization payload for share link." },
        { status: 400 }
      );
    }

    const token = generateSecureToken(16);
    const now = Date.now();
    const expiresAt =
      typeof body.expiresInHours === "number" && body.expiresInHours > 0
        ? new Date(now + body.expiresInHours * 3600 * 1000).toISOString()
        : null;

    const record: ShareLinkRecord = {
      token,
      projectId: body.projectId,
      projectName: (body.projectName || "INTIOSS Visualization").slice(0, 120),
      spaceImageUrl: body.spaceImageUrl,
      renderedImageUrl: body.renderedImageUrl,
      primaryStoneSlug: body.primaryStoneSlug || null,
      surfacesSummary: Array.isArray(body.surfacesSummary) ? body.surfacesSummary : [],
      createdAt: new Date(now).toISOString(),
      expiresAt,
      revoked: false,
    };

    saveShareRecord(record);

    return NextResponse.json({
      success: true,
      token: record.token,
      sharePath: `/ai-visualizer/shared/${record.token}`,
      expiresAt: record.expiresAt,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not create share link." },
      { status: 500 }
    );
  }
}
