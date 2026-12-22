import type { FilterState } from "@/components/products/ProductFilters";

/**
 * Catalogue return-state store.
 *
 * Snapshots are keyed by the originating browser history entry ID (`entry:<id>`)
 * and validated against `urlKey` (pathname + search) so:
 * - Two `/products` entries in the same history stack never overwrite each other.
 * - A fresh `/products` visit never inherits another journey's state.
 * - Navigating to a different category URL never inherits stale search/sort state.
 * Only non-sensitive UI preferences are stored.
 * Falls back to an in-memory map when sessionStorage is unavailable or corrupted.
 */

const STORAGE_KEY = "intioss_catalog_v4";
const MAX_ENTRIES = 16;
const MAX_AGE_MS = 6 * 60 * 60 * 1000;

export type CatalogSort = "featured" | "name-asc" | "name-desc";
export type CatalogDensity = "comfortable" | "compact";

export interface CatalogSnapshot {
  v: 2;
  entryId: string;
  urlKey: string;
  filterState: FilterState;
  searchQuery: string;
  sortBy: CatalogSort;
  density: CatalogDensity;
  page?: number;
  productSlug?: string;
  cardTop?: number;
  scrollY: number;
  savedAt: number;
}

const FILTER_KEYS: (keyof FilterState)[] = [
  "category",
  "subCategory",
  "colorFamily",
  "origin",
  "finishes",
  "applications",
  "thicknesses",
  "veining",
  "priceTier",
  "availability",
];

const memoryStore = new Map<string, CatalogSnapshot>();

function makeKey(entryId: string): string {
  return `entry:${entryId}`;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string" && v.length < 200);
}

function sanitize(raw: unknown, expectedEntryId: string, expectedUrlKey: string): CatalogSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  if (s.v !== 2 || s.entryId !== expectedEntryId || s.urlKey !== expectedUrlKey) return null;
  if (typeof s.savedAt !== "number" || !Number.isFinite(s.savedAt) || Date.now() - s.savedAt > MAX_AGE_MS) {
    return null;
  }
  const fs = s.filterState as Record<string, unknown> | undefined;
  if (!fs || typeof fs !== "object") return null;
  const filterState = {} as Record<string, string[]>;
  for (const key of FILTER_KEYS) {
    const value = fs[key];
    if (!isStringArray(value)) return null;
    filterState[key] = value;
  }
  const sortBy: CatalogSort =
    s.sortBy === "name-asc" || s.sortBy === "name-desc" ? s.sortBy : "featured";
  const density: CatalogDensity = s.density === "compact" ? "compact" : "comfortable";
  return {
    v: 2,
    entryId: expectedEntryId,
    urlKey: expectedUrlKey,
    filterState: filterState as unknown as FilterState,
    searchQuery: typeof s.searchQuery === "string" ? s.searchQuery.slice(0, 200) : "",
    sortBy,
    density,
    page: typeof s.page === "number" && Number.isInteger(s.page) && s.page >= 1 ? s.page : 1,
    productSlug: typeof s.productSlug === "string" ? s.productSlug : undefined,
    cardTop: typeof s.cardTop === "number" && Number.isFinite(s.cardTop) ? s.cardTop : undefined,
    scrollY: typeof s.scrollY === "number" && Number.isFinite(s.scrollY) && s.scrollY >= 0 ? s.scrollY : 0,
    savedAt: s.savedAt,
  };
}

function readAll(): Record<string, unknown> {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function loadCatalogSnapshot(entryId: string, urlKey: string): CatalogSnapshot | null {
  if (typeof window === "undefined" || !entryId) return null;
  const key = makeKey(entryId);
  const fromStorage = sanitize(readAll()[key], entryId, urlKey);
  if (fromStorage) return fromStorage;
  return sanitize(memoryStore.get(key), entryId, urlKey);
}

export function saveCatalogSnapshot(snapshot: CatalogSnapshot): void {
  if (typeof window === "undefined" || !snapshot.entryId) return;
  const key = makeKey(snapshot.entryId);
  memoryStore.set(key, snapshot);
  // Trim in-memory store too
  if (memoryStore.size > MAX_ENTRIES) {
    const oldest = Array.from(memoryStore.entries())
      .sort((a, b) => a[1].savedAt - b[1].savedAt)
      .slice(0, memoryStore.size - MAX_ENTRIES);
    for (const [k] of oldest) memoryStore.delete(k);
  }
  try {
    const all = readAll();
    all[key] = snapshot;
    const keys = Object.keys(all);
    if (keys.length > MAX_ENTRIES) {
      keys
        .map((k) => ({ k, t: Number((all[k] as { savedAt?: number })?.savedAt) || 0 }))
        .sort((a, b) => a.t - b.t)
        .slice(0, keys.length - MAX_ENTRIES)
        .forEach(({ k }) => delete all[k]);
    }
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Storage unavailable or full: the in-memory copy still serves same-session Back navigation.
  }
}
