import { NextResponse } from "next/server";
import { checkCvEngineHealth } from "@/lib/visualizer/cvServiceClient";

export const dynamic = "force-dynamic";

export async function GET() {
  const report = await checkCvEngineHealth();
  return NextResponse.json(report, {
    status: report.cvServiceReachable ? 200 : 503,
  });
}
