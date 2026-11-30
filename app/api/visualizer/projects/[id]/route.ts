import { NextResponse } from "next/server";
import {
  deleteProjectRecord,
  getProjectRecord,
  saveProjectRecord,
} from "@/lib/visualizer/serverStore";
import { VisualizerProject } from "@/lib/visualizer/types";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const ownerToken = request.headers.get("x-owner-token");
  const project = getProjectRecord(params.id);
  if (!project) {
    return NextResponse.json(
      { success: false, error: "Project not found." },
      { status: 404 }
    );
  }
  if (!ownerToken || project.ownerToken !== ownerToken) {
    return NextResponse.json(
      { success: false, error: "Unauthorized project access." },
      { status: 403 }
    );
  }
  return NextResponse.json({ success: true, project });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const ownerToken = request.headers.get("x-owner-token");
  const existing = getProjectRecord(params.id);
  if (!existing) {
    return NextResponse.json(
      { success: false, error: "Project not found." },
      { status: 404 }
    );
  }
  if (!ownerToken || existing.ownerToken !== ownerToken) {
    return NextResponse.json(
      { success: false, error: "Unauthorized project access." },
      { status: 403 }
    );
  }

  try {
    const patch = (await request.json()) as Partial<VisualizerProject>;
    const updated: VisualizerProject = {
      ...existing,
      name: typeof patch.name === "string" ? patch.name.slice(0, 120) : existing.name,
      application: patch.application || existing.application,
      surfaces: Array.isArray(patch.surfaces) ? patch.surfaces : existing.surfaces,
      versions: Array.isArray(patch.versions) ? patch.versions : existing.versions,
      favorite: typeof patch.favorite === "boolean" ? patch.favorite : existing.favorite,
      thumbnailDataUrl: patch.thumbnailDataUrl ?? existing.thumbnailDataUrl,
      estimate: patch.estimate ?? existing.estimate,
      updatedAt: new Date().toISOString(),
    };
    saveProjectRecord(updated);
    return NextResponse.json({ success: true, project: updated });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid update payload." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const ownerToken = request.headers.get("x-owner-token");
  if (!ownerToken) {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }
  const ok = deleteProjectRecord(params.id, ownerToken);
  if (!ok) {
    return NextResponse.json(
      { success: false, error: "Project not found or access denied." },
      { status: 404 }
    );
  }
  return NextResponse.json({ success: true });
}
