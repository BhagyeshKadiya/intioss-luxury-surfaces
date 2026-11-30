import { NextResponse } from "next/server";
import { verifyAdminAccess } from "@/lib/visualizer/security";
import { getStore } from "@/lib/visualizer/serverStore";
import { getAiProviderStatus } from "@/lib/visualizer/providers";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import { getExtendedCatalog } from "@/lib/visualizer/catalogBridge";

export async function GET(request: Request) {
  const providedKey = request.headers.get("x-admin-key");
  const auth = verifyAdminAccess(providedKey);

  if (!auth.configured) {
    return NextResponse.json(
      {
        success: false,
        configured: false,
        error:
          "Visualizer Admin Access is locked because VISUALIZER_ADMIN_KEY is not configured in the environment.",
      },
      { status: 503 }
    );
  }

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, configured: true, error: "Invalid administrator credentials." },
      { status: 401 }
    );
  }

  const store = getStore();
  const providerStatus = getAiProviderStatus();
  const projects = Object.values(store.projects);

  const stonePopularity: Record<string, number> = {};
  store.analytics.forEach((evt) => {
    if (evt.stoneSlug) {
      stonePopularity[evt.stoneSlug] = (stonePopularity[evt.stoneSlug] || 0) + 1;
    }
  });

  const eventCounts: Record<string, number> = {};
  store.analytics.forEach((evt) => {
    eventCounts[evt.event] = (eventCounts[evt.event] || 0) + 1;
  });

  return NextResponse.json({
    success: true,
    overview: {
      totalProjects: projects.length,
      uploadedSpaces: projects.filter((p) => p.isCustomUpload).length,
      qrSessionsCount: Object.keys(store.qrSessions).length,
      totalRenderJobs: store.renderJobs.length,
      successfulJobs: store.renderJobs.filter((j) => j.status === "completed").length,
      failedJobs: store.renderJobs.filter((j) => j.status === "failed").length,
      totalLeads: store.leads.length,
      totalShares: Object.keys(store.shares).length,
      catalogCount: getExtendedCatalog().length,
      curatedSpacesCount: VISUALIZER_SPACES.length,
    },
    stonePopularity: Object.entries(stonePopularity)
      .map(([slug, count]) => ({ slug, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    funnelCounts: eventCounts,
    renderJobs: store.renderJobs.slice(0, 30),
    leads: store.leads.slice(0, 30),
    providers: providerStatus,
    limits: {
      maxUploadMb: Number(process.env.VISUALIZER_MAX_UPLOAD_MB || "25"),
      qrExpiryMinutes: 15,
    },
  });
}
