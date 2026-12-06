/**
 * Server-side guest session & project ownership helper.
 * Signs guest session IDs using HMAC-SHA256 so a browser cannot spoof
 * another user's projectId.
 */

import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "intioss_vis_sess";

function getSessionSecret(): string {
  return (
    process.env.VISUALIZER_SESSION_SECRET ||
    process.env.CV_SERVICE_API_KEY ||
    "intioss-dev-ephemeral-session-secret"
  );
}

function signId(sessionId: string): string {
  const mac = crypto
    .createHmac("sha256", getSessionSecret())
    .update(sessionId)
    .digest("hex")
    .slice(0, 24);
  return `${sessionId}.${mac}`;
}

function verifySignedToken(token: string | undefined | null): string | null {
  if (!token || !token.includes(".")) return null;
  const [sid, mac] = token.split(".", 2);
  if (!sid || !mac) return null;
  const expected = signId(sid).split(".", 2)[1];
  if (mac.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) {
    return null;
  }
  return sid;
}

export async function getOrCreateAuthorizedSession(): Promise<{
  sessionId: string;
  cookieHeaderValue: string;
  isNew: boolean;
}> {
  const jar = await cookies();
  const existing = verifySignedToken(jar.get(COOKIE_NAME)?.value);
  if (existing) {
    return {
      sessionId: existing,
      cookieHeaderValue: signId(existing),
      isNew: false,
    };
  }
  const fresh = `gs-${crypto.randomUUID()}`;
  return {
    sessionId: fresh,
    cookieHeaderValue: signId(fresh),
    isNew: true,
  };
}

/**
 * Derives a project-scoped backend identifier bound to the verified session
 * so cross-session projectId collisions or IDOR attempts are prevented.
 */
export function scopeProjectIdToSession(rawProjectId: string, sessionId: string): string {
  const cleanProj = rawProjectId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "default";
  const sessHash = crypto
    .createHash("sha256")
    .update(sessionId)
    .digest("hex")
    .slice(0, 12);
  return `${sessHash}_${cleanProj}`;
}
