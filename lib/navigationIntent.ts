/**
 * Lightweight, framework-neutral record of HOW the current client navigation
 * happened, so pages can distinguish Back/Forward (popstate) and document reloads
 * from fresh link navigation WITHOUT overwriting Next.js-owned history state.
 */

const POP_WINDOW_MS = 4000;

let registered = false;
let lastPopAt = 0;
let navigatedSinceLoad = false;

export function registerNavigationIntent(): void {
  if (typeof window === "undefined" || registered) return;
  registered = true;

  window.addEventListener("popstate", () => {
    lastPopAt = Date.now();
  });

  // Clicking an anchor link starts a fresh forward navigation — clear any recent
  // popstate flag so a link click within POP_WINDOW_MS of pressing Back is never
  // misclassified as a Back/Forward restoration.
  document.addEventListener(
    "click",
    (e) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.("a[href]")) {
        lastPopAt = 0;
      }
    },
    true
  );
}

/** True when a browser Back/Forward (popstate) happened moments ago. */
export function wasRecentPopNavigation(): boolean {
  return lastPopAt > 0 && Date.now() - lastPopAt < POP_WINDOW_MS;
}

/** Explicitly clear a consumed popstate marker. */
export function clearRecentPopNavigation(): void {
  lastPopAt = 0;
}

/** Called by the app shell whenever a client-side route change completes after first load. */
export function markClientNavigation(): void {
  navigatedSinceLoad = true;
}

export function hasClientNavigatedSinceLoad(): boolean {
  return navigatedSinceLoad;
}

/** True when the current document was produced by a browser reload. */
export function isDocumentReload(): boolean {
  if (typeof performance === "undefined") return false;
  const entry = performance.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  return entry?.type === "reload";
}

function generateEntryId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fallback below
  }
  return `e_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/** Read our non-invasive entry identifier from history.state without mutating anything. */
export function readHistoryEntryId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const state = window.history.state;
    if (state && typeof state === "object" && typeof state.__intiossEntryId === "string" && state.__intiossEntryId.length > 0) {
      return state.__intiossEntryId;
    }
  } catch {
    // history.state inaccessible
  }
  return null;
}

/**
 * Ensure the current history entry has a unique `__intiossEntryId`, preserving ALL
 * Next.js router properties (`__NA`, `tree`, `_N`, etc.).
 */
export function ensureFreshHistoryEntryId(): string {
  const newId = generateEntryId();
  if (typeof window === "undefined") return newId;
  try {
    const existing = window.history.state;
    const base = existing && typeof existing === "object" ? existing : {};
    window.history.replaceState({ ...base, __intiossEntryId: newId }, "");
  } catch {
    // Restricted environments where replaceState is disallowed
  }
  return newId;
}

/** Get the existing entry ID if present, otherwise assign and return a new one. */
export function getOrCreateHistoryEntryId(): { entryId: string; isExisting: boolean } {
  const existing = readHistoryEntryId();
  if (existing) return { entryId: existing, isExisting: true };
  return { entryId: ensureFreshHistoryEntryId(), isExisting: false };
}
