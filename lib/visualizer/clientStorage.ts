import { CustomStoneAsset, VisualizerProject } from "./types";

const OWNER_KEY = "intioss_vis_owner_token";
const PROJECTS_KEY = "intioss_vis_projects";
const FAV_STONES_KEY = "intioss_vis_fav_stones";
const FAV_SPACES_KEY = "intioss_vis_fav_spaces";
const RECENT_STONES_KEY = "intioss_vis_recent_stones";
const CUSTOM_STONES_KEY = "intioss_vis_custom_stones";

export function getOrCreateOwnerToken(): string {
  if (typeof window === "undefined") return "ssr-owner";
  let token = localStorage.getItem(OWNER_KEY);
  if (!token) {
    token = `vis_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
    localStorage.setItem(OWNER_KEY, token);
  }
  return token;
}

export function loadLocalProjects(): VisualizerProject[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    return raw ? (JSON.parse(raw) as VisualizerProject[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalProject(project: VisualizerProject): void {
  if (typeof window === "undefined") return;
  try {
    const all = loadLocalProjects();
    const idx = all.findIndex((p) => p.id === project.id);
    const trimmed: VisualizerProject = {
      ...project,
      versions: (project.versions || []).slice(0, 8),
    };
    if (idx >= 0) {
      all[idx] = trimmed;
    } else {
      all.unshift(trimmed);
    }
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(all.slice(0, 20)));
  } catch {
    // Quota exceeded gracefully handled
  }
}

export function deleteLocalProject(id: string): void {
  if (typeof window === "undefined") return;
  try {
    const next = loadLocalProjects().filter((p) => p.id !== id);
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function getFavoriteStoneSlugs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(FAV_STONES_KEY) || "[]");
  } catch {
    return [];
  }
}

export function toggleFavoriteStoneSlug(slug: string): string[] {
  const curr = getFavoriteStoneSlugs();
  const next = curr.includes(slug) ? curr.filter((s) => s !== slug) : [slug, ...curr];
  if (typeof window !== "undefined") {
    localStorage.setItem(FAV_STONES_KEY, JSON.stringify(next));
  }
  return next;
}

export function getFavoriteSpaceIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(FAV_SPACES_KEY) || "[]");
  } catch {
    return [];
  }
}

export function toggleFavoriteSpaceId(id: string): string[] {
  const curr = getFavoriteSpaceIds();
  const next = curr.includes(id) ? curr.filter((s) => s !== id) : [id, ...curr];
  if (typeof window !== "undefined") {
    localStorage.setItem(FAV_SPACES_KEY, JSON.stringify(next));
  }
  return next;
}

export function getRecentStoneSlugs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(RECENT_STONES_KEY) || "[]");
  } catch {
    return [];
  }
}

export function pushRecentStoneSlug(slug: string): string[] {
  const curr = getRecentStoneSlugs().filter((s) => s !== slug);
  const next = [slug, ...curr].slice(0, 12);
  if (typeof window !== "undefined") {
    localStorage.setItem(RECENT_STONES_KEY, JSON.stringify(next));
  }
  return next;
}

export function getCustomStones(): CustomStoneAsset[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_STONES_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveCustomStone(asset: CustomStoneAsset): CustomStoneAsset[] {
  const all = [asset, ...getCustomStones().filter((c) => c.id !== asset.id)].slice(0, 12);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CUSTOM_STONES_KEY, JSON.stringify(all));
    } catch {
      // ignore quota error
    }
  }
  return all;
}
