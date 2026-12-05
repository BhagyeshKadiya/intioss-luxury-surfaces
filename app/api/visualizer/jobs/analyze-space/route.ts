import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import {
  getCvServiceConfig,
  submitAnalyzeSpaceJobWithCvService,
} from "@/lib/visualizer/cvServiceClient";
import {
  getOrCreateAuthorizedSession,
  scopeProjectIdToSession,
} from "@/lib/visualizer/guestSession";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");

function isSupportedImageMagic(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  // WebP
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return true;
  }
  return false;
}

export async function POST(request: Request) {
  try {
    const cfg = getCvServiceConfig();
    const isAuthorizedEnv =
      process.env.NODE_ENV !== "production" ||
      cfg.stagingEnabled ||
      cfg.activeEngine === "python-cv";
    if (!isAuthorizedEnv) {
      return NextResponse.json(
        {
          status: "error",
          error: {
            code: "MODEL_NOT_CONFIGURED",
            message: "Precision scene analysis is disabled in production.",
          },
        },
        { status: 503 }
      );
    }

    const session = await getOrCreateAuthorizedSession();
    const contentType = request.headers.get("content-type") || "";
    let fileBlob: Blob | null = null;
    let fileName = "room.jpg";
    let rawProjectId = "default";
    let imageId = "room-1";
    let imageVersion = 1;
    let useCase = "flooring";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      rawProjectId = String(form.get("projectId") || "default");
      imageId = String(form.get("imageId") || "room-1");
      imageVersion = Number(form.get("imageVersion") || 1);
      useCase = String(form.get("useCase") || "flooring");
      const spaceId = form.get("spaceId") ? String(form.get("spaceId")) : "";
      const file = form.get("file");

      if (file instanceof Blob) {
        const buf = Buffer.from(await file.arrayBuffer());
        if (buf.length > 20 * 1024 * 1024 || !isSupportedImageMagic(buf)) {
          return NextResponse.json(
            {
              status: "error",
              error: {
                code: "INVALID_IMAGE",
                message: "Please upload a valid JPEG, PNG, or WebP photograph under 20 MB.",
              },
            },
            { status: 400 }
          );
        }
        fileBlob = new Blob([buf], { type: file.type || "image/jpeg" });
        fileName = file instanceof File ? file.name : "upload.jpg";
      } else if (spaceId) {
        const sp = VISUALIZER_SPACES.find((s) => s.id === spaceId || s.slug === spaceId);
        if (!sp) {
          return NextResponse.json(
            { status: "error", error: { code: "INVALID_IMAGE", message: "Unknown spaceId." } },
            { status: 400 }
          );
        }
        const resolved = path.resolve(PUBLIC_DIR, sp.imageUrl.replace(/^\/+/, ""));
        if (!resolved.startsWith(PUBLIC_DIR + path.sep)) {
          return NextResponse.json(
            { status: "error", error: { code: "INVALID_IMAGE", message: "Invalid path." } },
            { status: 400 }
          );
        }
        const buf = await fs.readFile(resolved);
        fileBlob = new Blob([buf], { type: "image/png" });
        fileName = path.basename(resolved);
        imageId = sp.id;
      }
    } else {
      const body = (await request.json()) as Record<string, unknown>;
      rawProjectId = String(body.projectId || "default");
      imageId = String(body.imageId || "room-1");
      imageVersion = Number(body.imageVersion || 1);
      useCase = String(body.useCase || "flooring");
      const spaceId = String(body.spaceId || "");
      const imageDataUrl = typeof body.imageDataUrl === "string" ? body.imageDataUrl : "";
      if (imageDataUrl.startsWith("data:image/")) {
        const commaIdx = imageDataUrl.indexOf(",");
        if (commaIdx > 0) {
          const b64 = imageDataUrl.slice(commaIdx + 1);
          const buf = Buffer.from(b64, "base64");
          if (buf.length > 20 * 1024 * 1024 || !isSupportedImageMagic(buf)) {
            return NextResponse.json(
              {
                status: "error",
                error: {
                  code: "INVALID_IMAGE",
                  message: "Please upload a valid JPEG, PNG, or WebP photograph under 20 MB.",
                },
              },
              { status: 400 }
            );
          }
          fileBlob = new Blob([buf], { type: "image/jpeg" });
          fileName = String(body.fileName || "custom-space.jpg");
          imageId = `custom-${Date.now()}`;
        }
      } else {
        const sp = VISUALIZER_SPACES.find((s) => s.id === spaceId || s.slug === spaceId);
        if (sp) {
          const resolved = path.resolve(PUBLIC_DIR, sp.imageUrl.replace(/^\/+/, ""));
          if (resolved.startsWith(PUBLIC_DIR + path.sep)) {
            const buf = await fs.readFile(resolved);
            fileBlob = new Blob([buf], { type: "image/png" });
            fileName = path.basename(resolved);
            imageId = sp.id;
          }
        }
      }
    }

    if (!fileBlob) {
      return NextResponse.json(
        {
          status: "error",
          error: { code: "INVALID_IMAGE", message: "Room photograph or canonical spaceId required." },
        },
        { status: 400 }
      );
    }

    const scopedProjectId = scopeProjectIdToSession(rawProjectId, session.sessionId);
    const result = await submitAnalyzeSpaceJobWithCvService({
      fileBlob,
      fileName,
      projectId: scopedProjectId,
      imageId,
      imageVersion,
      useCase,
      signal: request.signal,
    });

    const res = NextResponse.json(result.data, { status: result.status });
    if (session.isNew) {
      res.cookies.set("intioss_vis_sess", session.cookieHeaderValue, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }
    return res;
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        error: {
          code: "JOB_SUBMIT_FAILED",
          message: err instanceof Error ? err.message : "Failed to submit scene analysis job.",
        },
      },
      { status: 500 }
    );
  }
}
