import { NextResponse } from "next/server";
import { getShareRecord, revokeShareRecord } from "@/lib/visualizer/serverStore";

export async function GET(
  _request: Request,
  { params }: { params: { token: string } }
) {
  const share = getShareRecord(params.token);
  if (!share) {
    return NextResponse.json(
      { success: false, error: "Shared visualization not found." },
      { status: 404 }
    );
  }
  if (share.revoked) {
    return NextResponse.json(
      { success: false, error: "This share link has been revoked or expired." },
      { status: 410 }
    );
  }
  return NextResponse.json({ success: true, share });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { token: string } }
) {
  const revoked = revokeShareRecord(params.token);
  if (!revoked) {
    return NextResponse.json(
      { success: false, error: "Share link not found." },
      { status: 404 }
    );
  }
  return NextResponse.json({ success: true, revoked: true });
}
