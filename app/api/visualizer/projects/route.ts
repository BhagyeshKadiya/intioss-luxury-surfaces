import { NextResponse } from "next/server";
import {
  listProjectsForOwner,
  saveProjectRecord,
} from "@/lib/visualizer/serverStore";
import { VisualizerProject } from "@/lib/visualizer/types";

export async function GET(request: Request) {
  const ownerToken = request.headers.get("x-owner-token");
  if (!ownerToken) {
    return NextResponse.json(
      { success: false, error: "Missing owner token." },
      { status: 401 }
    );
  }
  const projects = listProjectsForOwner(ownerToken);
  return NextResponse.json({ success: true, projects });
}

export async function POST(request: Request) {
  try {
    const ownerToken = request.headers.get("x-owner-token");
    if (!ownerToken || ownerToken.length < 8) {
      return NextResponse.json(
        { success: false, error: "Valid owner token required." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as Partial<VisualizerProject>;
    if (!body.id || !body.name || !body.spaceImageUrl) {
      return NextResponse.json(
        { success: false, error: "Missing required project fields." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const project: VisualizerProject = {
      id: body.id,
      ownerToken,
      name: body.name.slice(0, 120),
      spaceId: body.spaceId ?? null,
      spaceImageUrl: body.spaceImageUrl,
      isCustomUpload: Boolean(body.isCustomUpload),
      application: body.application || "Flooring",
      surfaces: Array.isArray(body.surfaces) ? body.surfaces : [],
      versions: Array.isArray(body.versions) ? body.versions : [],
      favorite: Boolean(body.favorite),
      thumbnailDataUrl: body.thumbnailDataUrl,
      estimate: body.estimate,
      createdAt: body.createdAt || now,
      updatedAt: now,
    };

    saveProjectRecord(project);
    return NextResponse.json({ success: true, project });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not save visualizer project." },
      { status: 500 }
    );
  }
}
