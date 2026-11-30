import fs from "fs";
import path from "path";
import os from "os";
import {
  QrSessionRecord,
  ShareLinkRecord,
  VisualizerProject,
} from "./types";
import { VisualizerAnalyticsEvent } from "./analytics";

export interface RenderJobRecord {
  id: string;
  projectId: string;
  stoneSlug: string;
  surfaceType: string;
  status: "completed" | "failed" | "cancelled";
  provider: string;
  durationMs: number;
  createdAt: string;
  error?: string;
}

export interface EnquiryLeadRecord {
  id: string;
  fullName: string;
  city: string;
  customerType: string;
  projectType: string;
  selectedStone: string;
  application: string;
  approxArea?: string;
  preferredViewingDate?: string;
  projectId?: string;
  createdAt: string;
}

interface StoreData {
  qrSessions: Record<string, QrSessionRecord>;
  projects: Record<string, VisualizerProject>;
  shares: Record<string, ShareLinkRecord>;
  renderJobs: RenderJobRecord[];
  analytics: VisualizerAnalyticsEvent[];
  leads: EnquiryLeadRecord[];
}

const STORE_FILE = path.join(os.tmpdir(), "intioss-visualizer-store.json");

const globalForStore = globalThis as unknown as {
  __intiossVisualizerStore?: StoreData;
};

function initStore(): StoreData {
  if (globalForStore.__intiossVisualizerStore) {
    return globalForStore.__intiossVisualizerStore;
  }

  let initial: StoreData = {
    qrSessions: {},
    projects: {},
    shares: {},
    renderJobs: [],
    analytics: [],
    leads: [],
  };

  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as Partial<StoreData>;
      initial = {
        qrSessions: parsed.qrSessions || {},
        projects: parsed.projects || {},
        shares: parsed.shares || {},
        renderJobs: Array.isArray(parsed.renderJobs) ? parsed.renderJobs : [],
        analytics: Array.isArray(parsed.analytics) ? parsed.analytics : [],
        leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      };
    }
  } catch {
    // Fallback cleanly to empty in-memory store
  }

  globalForStore.__intiossVisualizerStore = initial;
  return initial;
}

function persistStore(store: StoreData): void {
  globalForStore.__intiossVisualizerStore = store;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(store), "utf8");
  } catch {
    // Non-fatal on read-only serverless FS
  }
}

export function getStore(): StoreData {
  return initStore();
}

export function saveQrSession(session: QrSessionRecord): void {
  const store = initStore();
  store.qrSessions[session.token] = session;
  persistStore(store);
}

export function getQrSession(token: string): QrSessionRecord | null {
  const store = initStore();
  const s = store.qrSessions[token];
  if (!s) return null;
  if (s.status === "pending" && new Date(s.expiresAt).getTime() < Date.now()) {
    s.status = "expired";
    persistStore(store);
  }
  return s;
}

export function saveProjectRecord(project: VisualizerProject): void {
  const store = initStore();
  store.projects[project.id] = project;
  persistStore(store);
}

export function getProjectRecord(id: string): VisualizerProject | null {
  return initStore().projects[id] || null;
}

export function listProjectsForOwner(ownerToken: string): VisualizerProject[] {
  const all = Object.values(initStore().projects);
  return all
    .filter((p) => p.ownerToken === ownerToken)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function deleteProjectRecord(id: string, ownerToken: string): boolean {
  const store = initStore();
  const existing = store.projects[id];
  if (!existing || existing.ownerToken !== ownerToken) return false;
  delete store.projects[id];
  persistStore(store);
  return true;
}

export function saveShareRecord(share: ShareLinkRecord): void {
  const store = initStore();
  store.shares[share.token] = share;
  persistStore(store);
}

export function getShareRecord(token: string): ShareLinkRecord | null {
  const share = initStore().shares[token];
  if (!share) return null;
  if (share.revoked) return share;
  if (share.expiresAt && new Date(share.expiresAt).getTime() < Date.now()) {
    return { ...share, revoked: true };
  }
  return share;
}

export function revokeShareRecord(token: string): boolean {
  const store = initStore();
  const share = store.shares[token];
  if (!share) return false;
  share.revoked = true;
  persistStore(store);
  return true;
}

export function appendRenderJob(job: RenderJobRecord): void {
  const store = initStore();
  store.renderJobs.unshift(job);
  if (store.renderJobs.length > 200) store.renderJobs.length = 200;
  persistStore(store);
}

export function appendAnalyticsEvent(evt: VisualizerAnalyticsEvent): void {
  const store = initStore();
  store.analytics.unshift(evt);
  if (store.analytics.length > 500) store.analytics.length = 500;
  persistStore(store);
}

export function appendLeadRecord(lead: EnquiryLeadRecord): void {
  const store = initStore();
  store.leads.unshift(lead);
  if (store.leads.length > 200) store.leads.length = 200;
  persistStore(store);
}
