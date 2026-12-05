import { NextResponse } from "next/server";
import {
  cancelJobWithCvService,
  getJobStatusWithCvService,
} from "@/lib/visualizer/cvServiceClient";
import {
  getOrCreateAuthorizedSession,
  scopeProjectIdToSession,
} from "@/lib/visualizer/guestSession";

export async function GET(
  request: Request,
  context: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await context.params;
  const { searchParams } = new URL(request.url);
  const rawProjectId = searchParams.get("projectId") || "default";
  const session = await getOrCreateAuthorizedSession();
  const scopedProjectId = scopeProjectIdToSession(rawProjectId, session.sessionId);

  const res = await getJobStatusWithCvService({
    jobId,
    projectId: scopedProjectId,
  });
  return NextResponse.json(res.data, { status: res.status });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await context.params;
  const { searchParams } = new URL(request.url);
  const rawProjectId = searchParams.get("projectId") || "default";
  const session = await getOrCreateAuthorizedSession();
  const scopedProjectId = scopeProjectIdToSession(rawProjectId, session.sessionId);

  const res = await cancelJobWithCvService({
    jobId,
    projectId: scopedProjectId,
  });
  return NextResponse.json(res.data, { status: res.status });
}
