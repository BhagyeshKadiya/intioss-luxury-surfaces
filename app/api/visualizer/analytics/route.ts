import { NextResponse } from "next/server";
import {
  appendAnalyticsEvent,
  appendRenderJob,
  RenderJobRecord,
} from "@/lib/visualizer/serverStore";
import { VisualizerAnalyticsEvent } from "@/lib/visualizer/analytics";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<VisualizerAnalyticsEvent> & {
      renderJob?: RenderJobRecord;
    };

    if (body.renderJob) {
      appendRenderJob(body.renderJob);
    }

    if (body.event) {
      appendAnalyticsEvent({
        event: body.event,
        stoneSlug: typeof body.stoneSlug === "string" ? body.stoneSlug.slice(0, 80) : undefined,
        spaceId: typeof body.spaceId === "string" ? body.spaceId.slice(0, 80) : undefined,
        application: typeof body.application === "string" ? body.application.slice(0, 80) : undefined,
        timestamp: body.timestamp || new Date().toISOString(),
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
}
