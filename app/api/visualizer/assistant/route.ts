import { NextResponse } from "next/server";
import { runGroundedStoneAssistant } from "@/lib/visualizer/ragAssistant";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { query?: string };
    const result = runGroundedStoneAssistant(typeof body?.query === "string" ? body.query : "");
    return NextResponse.json({ success: true, ...result });
  } catch {
    return NextResponse.json(
      { success: false, error: "Assistant failed to query INTIOSS catalog." },
      { status: 500 }
    );
  }
}
