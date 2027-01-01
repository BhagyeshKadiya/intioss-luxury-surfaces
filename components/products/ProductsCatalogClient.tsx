"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PRODUCTS } from "@/data/products";
import { StoneProduct } from "@/lib/types";
import { ProductCard } from "@/components/products/ProductCard";
import { FilterState } from "@/components/products/ProductFilters";
import {
  TopLFilterBar,
  SideLFilterRail,
  PRIMARY_PRODUCTS,
  getDynamicColorOptions,
} from "@/components/products/LShapeProductFilters";
import { APPLICATION_OPTIONS } from "@/components/products/ProductFilters";
import { CompareDrawer } from "@/components/products/CompareDrawer";
import { MoodboardDrawer } from "@/components/products/MoodboardDrawer";
import { BespokeOrderForm } from "@/components/products/BespokeOrderForm";
import { getWhatsAppUrl } from "@/lib/config";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import { CATEGORY_TYPES_MAP } from "@/data/categoryTypes";
import {
  BACKLIT_READY_LABEL,
  computeCatalogFacetCounts,
  createCatalogFuse,
  filterCatalogProducts,
  getCatalogFinishOptions,
  getCatalogOriginOptions,
  getCatalogPatternOptions,
  getCatalogThicknessOptions,
} from "@/lib/products/filterUtils";
import {
  loadCatalogSnapshot,
  saveCatalogSnapshot,
  type CatalogSnapshot,
  type CatalogSort,
  type CatalogDensity,
} from "@/lib/catalogReturnState";
import {
  registerNavigationIntent,
  wasRecentPopNavigation,
  isDocumentReload,
  readHistoryEntryId,
  ensureFreshHistoryEntryId,
} from "@/lib/navigationIntent";

function normalizeColorParam(raw: string | null): string | null {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase();
  if (!lower) return null;
  if (lower === "gold" || lower === "yellow" || lower === "gold-yellow") return "Gold-Yellow";
  if (lower === "multi" || lower === "multicolor" || lower === "multicolour" || lower === "multi-color") {
    return "Multi";
  }
  return raw.trim();
}

function filterStateFromParams(sp: { get(name: string): string | null }): FilterState {
  const cat = sp.get("category");
  const sub = sp.get("subCategory") || sp.get("type");
  const app = sp.get("application");
  const col = normalizeColorParam(sp.get("color") || sp.get("colorFamily"));
  const origin = sp.get("origin");
  const finish = sp.get("finish");
  const thickness = sp.get("thickness");
  const backlit = sp.get("backlit");
  const isBacklit = backlit === "true" || backlit === "1";

  return {
    category: cat ? [cat] : [],
    subCategory: sub ? [sub] : [],
    colorFamily: col ? [col] : [],
    origin: origin ? [origin] : [],
    finishes: finish ? [finish] : [],
    applications: app ? [app] : [],
    thicknesses: thickness ? [thickness] : [],
    veining: [],
    priceTier: [],
    availability: isBacklit ? [BACKLIT_READY_LABEL] : [],
  };
}

const ITEMS_PER_PAGE = 12;

function getVisiblePageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

const ORDER_BASIS_CATEGORIES = [
  "Exclusive Table Tops — Stone",
  "Mosaics",
  "Stone Veneers",
  "Stone Art",
  "Artefacts",
];

function ProductsContent() {
  const searchParams = useSearchParams();

  // Initial filter state from URL params (default to All Products when no filter params are passed)
  const initialSearch = searchParams.get("q") || searchParams.get("search") || "";

  const [filterState, setFilterState] = useState<FilterState>(() =>
    filterStateFromParams(searchParams)
  );

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortBy, setSortBy] = useState<CatalogSort>("featured");
  const [density, setDensity] = useState<CatalogDensity>("comfortable");
  const [currentPage, setCurrentPage] = useState<number>(() => {
    const p = Number(searchParams.get("page"));
    return Number.isInteger(p) && p >= 1 ? p : 1;
  });
  const [restoreRevision, setRestoreRevision] = useState(0);
  const [skipRestoreAnimation, setSkipRestoreAnimation] = useState(false);

  // ---- Catalogue return-state (per-history-entry Back / Forward / reload restoration) ----
  const urlKey = `/products${searchParams.toString() ? "?" + searchParams.toString() : ""}`;
  const urlKeyRef = useRef(urlKey);
  urlKeyRef.current = urlKey;
  const entryIdRef = useRef<string>("");
  const stateReadyRef = useRef(false);
  const appliedUrlKeyRef = useRef(urlKey);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const isRestoringRef = useRef(false);
  const [pendingRestore, setPendingRestore] = useState<CatalogSnapshot | null>(null);
  const [stateReady, setStateReady] = useState(false);

  // On mount decide: restore (Back/Forward/reload with existing history entryId) or start fresh.
  useEffect(() => {
    registerNavigationIntent();
    const shouldRestore = wasRecentPopNavigation() || isDocumentReload();
    const existingEntryId = readHistoryEntryId();

    if (shouldRestore && existingEntryId) {
      const snap = loadCatalogSnapshot(existingEntryId, urlKeyRef.current);
      if (snap) {
        entryIdRef.current = existingEntryId;
        isRestoringRef.current = true;
        setSkipRestoreAnimation(true);
        setFilterState(snap.filterState);
        setSearchQuery(snap.searchQuery);
        setSortBy(snap.sortBy);
        setDensity(snap.density);
        setCurrentPage(snap.page ?? 1);
        prevQueryKeyRef.current = JSON.stringify([snap.filterState, snap.searchQuery, snap.sortBy]);
        setRestoreRevision((r) => r + 1);
        setPendingRestore(snap);
        stateReadyRef.current = true;
        setStateReady(true);
        return;
      }
    }

    // Fresh navigation (or reload/pop without a matching valid snapshot): allocate a new entryId
    // so this history entry is isolated from any other `/products` visit.
    entryIdRef.current = existingEntryId && shouldRestore ? existingEntryId : ensureFreshHistoryEntryId();
    stateReadyRef.current = true;
    setStateReady(true);
  }, []);

  // URL changes while this component remains mounted:
  // - If Back/Forward (popstate), look up the snapshot for that entryId + urlKey.
  // - If fresh category link click, allocate a new entryId and rebuild filters cleanly from URL.
  useEffect(() => {
    if (!stateReadyRef.current) return;
    if (appliedUrlKeyRef.current === urlKey) return;
    appliedUrlKeyRef.current = urlKey;

    if (wasRecentPopNavigation()) {
      const existingEntryId = readHistoryEntryId();
      if (existingEntryId) {
        const snap = loadCatalogSnapshot(existingEntryId, urlKey);
        if (snap) {
          entryIdRef.current = existingEntryId;
          isRestoringRef.current = true;
          setSkipRestoreAnimation(true);
          setFilterState(snap.filterState);
          setSearchQuery(snap.searchQuery);
          setSortBy(snap.sortBy);
          setDensity(snap.density);
          setCurrentPage(snap.page ?? 1);
          prevQueryKeyRef.current = JSON.stringify([snap.filterState, snap.searchQuery, snap.sortBy]);
          setRestoreRevision((r) => r + 1);
          setPendingRestore(snap);
          return;
        }
        entryIdRef.current = existingEntryId;
      }
    } else {
      entryIdRef.current = ensureFreshHistoryEntryId();
    }

    const nextFilters = filterStateFromParams(searchParams);
    const nextSearch = searchParams.get("q") || searchParams.get("search") || "";
    const nextPageParam = Number(searchParams.get("page"));
    const nextPage = Number.isInteger(nextPageParam) && nextPageParam >= 1 ? nextPageParam : 1;
    setFilterState(nextFilters);
    setSearchQuery(nextSearch);
    setSortBy("featured");
    setCurrentPage(nextPage);
    prevQueryKeyRef.current = JSON.stringify([nextFilters, nextSearch, "featured"]);
    setSkipRestoreAnimation(false);
    setRestoreRevision((r) => r + 1);
    setPendingRestore(null);
  }, [urlKey, searchParams]);

  // Restore scroll only AFTER the restored product list has been committed to the DOM.
  useEffect(() => {
    if (!pendingRestore) return;
    const snap = pendingRestore;
    let cancelled = false;
    const interactionEvents = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    const cancel = () => {
      cancelled = true;
      isRestoringRef.current = false;
      setSkipRestoreAnimation(false);
      cleanup();
    };
    const scrollToY = (y: number) => {
      const maxScroll = Math.max(
        0,
        Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) - window.innerHeight
      );
      const target = Math.min(maxScroll, Math.max(0, Math.round(y)));
      const lenis = (window as unknown as { __lenis?: { scrollTo: (v: number, o: { immediate: boolean }) => void } }).__lenis;
      if (lenis) lenis.scrollTo(target, { immediate: true });
      window.scrollTo({ top: target, behavior: "instant" as ScrollBehavior });
    };
    const attempt = () => {
      if (cancelled) return;
      const el = snap.productSlug
        ? document.querySelector<HTMLElement>(`[data-product-slug="${CSS.escape(snap.productSlug)}"]`)
        : null;
      if (el && typeof snap.cardTop === "number") {
        const currentCardTop = el.getBoundingClientRect().top;
        const delta = currentCardTop - snap.cardTop;
        if (Math.abs(delta) > 2) {
          scrollToY((window.scrollY || 0) + delta);
        }
      } else if (snap.scrollY > 0 && Math.abs((window.scrollY || 0) - snap.scrollY) > 2) {
        scrollToY(snap.scrollY);
      }
    };
    let ro: ResizeObserver | null = null;
    let settleTimer = 0;
    let hardCapTimer = 0;
    const gridNode = gridContainerRef.current;
    const onImgLoad = () => {
      if (cancelled) return;
      attempt();
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(cancel, 350);
    };
    const cleanup = () => {
      interactionEvents.forEach((evt) => window.removeEventListener(evt, cancel));
      gridNode?.removeEventListener("load", onImgLoad, true);
      ro?.disconnect();
      window.clearTimeout(settleTimer);
      window.clearTimeout(hardCapTimer);
    };
    interactionEvents.forEach((evt) => window.addEventListener(evt, cancel, { passive: true }));
    gridNode?.addEventListener("load", onImgLoad, true);

    const raf = requestAnimationFrame(() => {
      attempt();
      if (typeof document !== "undefined" && document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (!cancelled) attempt();
        });
      }
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(() => {
          if (cancelled) return;
          attempt();
          window.clearTimeout(settleTimer);
          settleTimer = window.setTimeout(cancel, 350);
        });
        ro.observe(document.body);
      }
      settleTimer = window.setTimeout(cancel, 350);
      hardCapTimer = window.setTimeout(cancel, 1200);
    });
    return () => {
      cancelAnimationFrame(raf);
      cancelled = true;
      cleanup();
    };
  }, [pendingRestore]);

  // Persist non-sensitive catalogue UI state when it changes (never on scroll events).
  const filterStateRef = useRef(filterState);
  const searchQueryRef = useRef(searchQuery);
  const sortByRef = useRef(sortBy);
  const densityRef = useRef(density);
  const currentPageRef = useRef(currentPage);
  const prevQueryKeyRef = useRef(JSON.stringify([filterState, searchQuery, sortBy]));
  filterStateRef.current = filterState;
  searchQueryRef.current = searchQuery;
  sortByRef.current = sortBy;
  densityRef.current = density;
  currentPageRef.current = currentPage;

  // Reset to page 1 when the user changes filters, search query, or sort order (never during Back restore).
  useEffect(() => {
    const queryKey = JSON.stringify([filterState, searchQuery, sortBy]);
    if (prevQueryKeyRef.current === queryKey) return;
    prevQueryKeyRef.current = queryKey;
    if (isRestoringRef.current) return;
    setSkipRestoreAnimation(false);
    setCurrentPage(1);
  }, [filterState, searchQuery, sortBy]);

  const persistNow = useCallback(
    (extra?: { productSlug?: string; cardTop?: number }) => {
      if (!stateReadyRef.current || !entryIdRef.current) return;
      // Avoid overwriting the saved scrollY with 0 before pending scroll restoration completes.
      if (isRestoringRef.current && !extra) return;
      const previous = loadCatalogSnapshot(entryIdRef.current, urlKeyRef.current);
      saveCatalogSnapshot({
        v: 2,
        entryId: entryIdRef.current,
        urlKey: urlKeyRef.current,
        filterState: filterStateRef.current,
        searchQuery: searchQueryRef.current,
        sortBy: sortByRef.current,
        density: densityRef.current,
        page: currentPageRef.current,
        productSlug: extra ? extra.productSlug : previous?.productSlug,
        cardTop: extra ? extra.cardTop : previous?.cardTop,
        scrollY: Math.max(0, Math.round(window.scrollY || 0)),
        savedAt: Date.now(),
      });
    },
    []
  );

  useEffect(() => {
    if (!stateReady) return;
    persistNow();
  }, [filterState, searchQuery, sortBy, density, currentPage, stateReady, persistNow]);

  // Save scroll for reloads / tab hides (single event, not continuous scroll tracking)
  useEffect(() => {
    const onHide = () => persistNow();
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [persistNow]);

  const handleBeforeProductNavigate = useCallback(
    (slug: string) => {
      const el = document.querySelector<HTMLElement>(`[data-product-slug="${CSS.escape(slug)}"]`);
      const cardTop = el ? Math.round(el.getBoundingClientRect().top) : undefined;
      persistNow({ productSlug: slug, cardTop });
    },
    [persistNow]
  );

  // Compare & Moodboard state
  const [compareList, setCompareList] = useState<StoneProduct[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [moodboard, setMoodboard] = useState<StoneProduct[]>([]);
  const [isMoodboardOpen, setIsMoodboardOpen] = useState(false);

  // Load moodboard from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("intioss_moodboard");
      if (saved) {
        const parsedSlugs: string[] = JSON.parse(saved);
        const matched = PRODUCTS.filter((p) => parsedSlugs.includes(p.slug));
        setMoodboard(matched);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleToggleMoodboard = (product: StoneProduct) => {
    setMoodboard((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      const updated = exists ? prev.filter((p) => p.id !== product.id) : [...prev, product];
      localStorage.setItem("intioss_moodboard", JSON.stringify(updated.map((p) => p.slug)));
      return updated;
    });
  };

  const handleToggleCompare = (product: StoneProduct) => {
    setCompareList((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.filter((p) => p.id !== product.id);
      }
      if (prev.length >= 3) {
        alert("You can compare up to 3 stones simultaneously.");
        return prev;
      }
      setIsCompareOpen(true);
      return [...prev, product];
    });
  };

  // Shared Fuse.js search index (typo-tolerant fallback)
  const fuse = useMemo(() => createCatalogFuse(PRODUCTS), []);

  // Precomputed option lists for disjunctive facet counting
  const facetOptions = useMemo(() => {
    const subSet = new Set<string>();
    Object.values(CATEGORY_TYPES_MAP).forEach((list) => list.forEach((s) => subSet.add(s)));
    return {
      colorNames: getDynamicColorOptions(PRODUCTS).map((c) => c.name),
      categoryIds: PRIMARY_PRODUCTS.map((p) => p.id),
      subCategories: Array.from(subSet),
      applications: APPLICATION_OPTIONS,
      finishes: getCatalogFinishOptions(PRODUCTS),
      origins: getCatalogOriginOptions(PRODUCTS),
      thicknesses: getCatalogThicknessOptions(PRODUCTS),
      patterns: getCatalogPatternOptions(PRODUCTS),
    };
  }, []);

  // Disjunctive faceted counts updated dynamically with search + other active filters
  const facetCounts = useMemo(
    () => computeCatalogFacetCounts(PRODUCTS, filterState, searchQuery, fuse, facetOptions),
    [filterState, searchQuery, fuse, facetOptions]
  );

  // Filtered & Sorted products using shared accurate filter helpers
  const filteredProducts = useMemo(() => {
    const list = filterCatalogProducts(PRODUCTS, filterState, searchQuery, fuse);

    return [...list].sort((a, b) => {
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      if (sortBy === "name-desc") return b.name.localeCompare(a.name);
      return 0;
    });
  }, [filterState, searchQuery, sortBy, fuse]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = useMemo(
    () => filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE),
    [filteredProducts, startIndex]
  );
  const visiblePages = useMemo(
    () => getVisiblePageNumbers(safePage, totalPages),
    [safePage, totalPages]
  );

  const handlePageChange = useCallback(
    (nextPage: number) => {
      const target = Math.max(1, Math.min(totalPages, nextPage));
      if (target === safePage) return;
      isRestoringRef.current = false;
      setSkipRestoreAnimation(false);
      setCurrentPage(target);
      requestAnimationFrame(() => {
        const el = gridContainerRef.current;
        const prefersReduced =
          typeof window !== "undefined" &&
          window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const topY = el
          ? Math.max(0, Math.round(el.getBoundingClientRect().top + (window.scrollY || 0) - 110))
          : 0;
        const lenis = (
          window as unknown as {
            __lenis?: { scrollTo: (v: number, o: { immediate: boolean }) => void };
          }
        ).__lenis;
        if (lenis) {
          lenis.scrollTo(topY, { immediate: Boolean(prefersReduced) });
        } else {
          window.scrollTo({ top: topY, behavior: prefersReduced ? "auto" : "smooth" });
        }
      });
    },
    [safePage, totalPages]
  );

  const clearAllFilters = () => {
    setFilterState({
      category: [],
      subCategory: [],
      colorFamily: [],
      origin: [],
      finishes: [],
      applications: [],
      thicknesses: [],
      veining: [],
      priceTier: [],
      availability: [],
    });
    setSearchQuery("");
  };

  const removeFilter = (key: keyof FilterState, val: string) => {
    setFilterState((prev) => {
      if (key === "category") {
        const childTypes = CATEGORY_TYPES_MAP[val] || [];
        return {
          ...prev,
          category: prev.category.filter((c) => c !== val),
          subCategory: prev.subCategory.filter((s) => !childTypes.includes(s)),
        };
      }
      return {
        ...prev,
        [key]: prev[key].filter((v) => v !== val),
      };
    });
  };

  const activeFiltersCount = useMemo(() => {
    return (
      filterState.category.length +
      filterState.subCategory.length +
      filterState.colorFamily.length +
      filterState.origin.length +
      filterState.finishes.length +
      filterState.applications.length +
      filterState.thicknesses.length +
      filterState.veining.length +
      filterState.availability.length +
      (searchQuery.trim() ? 1 : 0)
    );
  }, [filterState, searchQuery]);

  const hasNonSearchFilters = activeFiltersCount > (searchQuery.trim() ? 1 : 0);

  return (
    <div className="min-h-screen bg-ivory text-maroon pt-[72px] md:pt-[84px] pb-28 md:pb-16 relative">
      {/* Compact Top Bar: Breadcrumb (Left) + Catalog Search Bar (Right, replacing title) */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mb-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-gold/30 pb-2.5">
          <div className="flex items-center gap-2 text-[11px] font-raleway uppercase tracking-[0.22em] text-stone-600 font-medium">
            <Link href="/" className="hover:text-gold-dark transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-maroon font-semibold">Surface Catalog</span>
          </div>

          <div className="relative w-full sm:w-80 md:w-96">
            <Search className="w-4 h-4 text-gold-dark absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && searchQuery) {
                  e.preventDefault();
                  setSearchQuery("");
                }
              }}
              placeholder="Search stone, lot, color, origin, or backlit..."
              aria-label="Search stone catalog"
              className="w-full h-11 sm:h-9 bg-white border border-[#DDB62B]/45 hover:border-gold pl-10 pr-11 sm:pr-9 text-base max-lg:landscape:text-base lg:text-xs font-montserrat text-maroon-deep placeholder:text-stone-400 focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/25 transition-all rounded-full shadow-2xs"
            />
            <span className="sr-only" role="status" aria-live="polite">
              Showing {filteredProducts.length} of {PRODUCTS.length} surfaces
            </span>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-0 sm:right-1 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-8 sm:h-8 flex items-center justify-center text-stone-400 hover:text-maroon-deep cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* L-SHAPE COMPACT TOP BAR: Single-Line Color Palette + Category + Sub-Category */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 relative z-40">
        <TopLFilterBar
          filterState={filterState}
          onFilterChange={setFilterState}
          onClearAll={clearAllFilters}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          density={density}
          onDensityChange={setDensity}
          totalResults={filteredProducts.length}
          totalProducts={PRODUCTS.length}
          activeFiltersCount={activeFiltersCount}
          allProducts={PRODUCTS}
          facetCounts={facetCounts}
          onRemoveFilter={removeFilter}
        />
      </div>

      {/* L-SHAPE LOWER BODY: Left Vertical Sidebar (Application, Finish, Origin, Thickness, Pattern, Lighting) + Right Product Grid */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-4 sm:mt-5 relative z-10">
        <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8">
          {/* Left Arm of L: Application, Finish, Origin, Thickness, Pattern, Lighting */}
          <SideLFilterRail
            filterState={filterState}
            onFilterChange={setFilterState}
            allProducts={PRODUCTS}
            facetCounts={facetCounts}
          />

          {/* Right Main Area: Product Grid */}
          <main className="flex-1 w-full min-w-0">
            {filterState.category.length === 1 &&
              ORDER_BASIS_CATEGORIES.includes(filterState.category[0]) && (
                <BespokeOrderForm
                  categoryName={filterState.category[0]}
                  variant="full"
                  className="mb-8"
                />
              )}

            {filteredProducts.length === 0 ? (
              <div className="bg-white border border-gold/35 rounded-3xl p-12 sm:p-16 text-center shadow-sm">
                <span className="font-jost text-xs uppercase tracking-[0.25em] text-maroon block mb-2 font-medium">
                  Search & Filter
                </span>
                <h3 className="font-marcellus text-2xl sm:text-3xl text-maroon">
                  No surfaces match the selected filters.
                </h3>
                <p className="font-jost text-xs sm:text-sm text-grey mt-3 max-w-lg mx-auto leading-relaxed">
                  We source rare Italian marbles, quartzites, onyxes, and semi-precious slabs
                  directly from quarries worldwide. Our concierge can assist you directly.
                </p>
                <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                  <a
                    href={getWhatsAppUrl("Hello INTIOSS, I am inquiring about a specific stone requirement.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-maroon hover:bg-maroon-deep text-white px-6 py-3.5 font-montserrat text-xs uppercase tracking-[0.2em] font-medium border border-gold rounded-full shadow transition-colors"
                  >
                    <MessageSquare className="w-4 h-4 text-gold" />
                    <span>Inquire via WhatsApp</span>
                  </a>
                  {searchQuery.trim() && hasNonSearchFilters && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="min-h-[44px] px-5 py-2.5 text-xs font-montserrat uppercase tracking-wider text-maroon bg-[#FAF7F2] hover:bg-gold/15 border border-gold/45 rounded-full transition-colors cursor-pointer"
                    >
                      Clear Search
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs font-montserrat uppercase tracking-wider text-grey hover:text-maroon underline cursor-pointer"
                  >
                    Clear Filter Parameters
                  </button>
                </div>
              </div>
            ) : (
              <>
                <motion.div
                  key={`grid-${restoreRevision}-p${safePage}`}
                  ref={gridContainerRef}
                  layout={!skipRestoreAnimation}
                  className={`grid gap-6 sm:gap-7 ${
                    density === "compact"
                      ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
                      : "grid-cols-1 sm:grid-cols-2"
                  }`}
                >
                  <AnimatePresence>
                    {paginatedProducts.map((product) => (
                      <motion.div
                        layout={!skipRestoreAnimation}
                        initial={skipRestoreAnimation ? false : { opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: skipRestoreAnimation ? 0 : 0.3 }}
                        key={product.id}
                      >
                        <ProductCard
                          product={product}
                          isSavedToMoodboard={moodboard.some((p) => p.id === product.id)}
                          isSelectedForCompare={compareList.some((p) => p.id === product.id)}
                          onToggleMoodboard={handleToggleMoodboard}
                          onToggleCompare={handleToggleCompare}
                          density={density}
                          onBeforeNavigate={handleBeforeProductNavigate}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>

                {totalPages > 1 && (
                  <nav
                    aria-label="Catalog pagination"
                    className="mt-10 sm:mt-12 pt-6 border-t border-gold/30 flex flex-col sm:flex-row items-center justify-between gap-4"
                  >
                    <p className="font-montserrat text-[11px] uppercase tracking-[0.15em] text-stone-600 text-center sm:text-left">
                      Showing {startIndex + 1}–
                      {Math.min(startIndex + ITEMS_PER_PAGE, filteredProducts.length)} of{" "}
                      {filteredProducts.length} surfaces · Page {safePage} of {totalPages}
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => handlePageChange(safePage - 1)}
                        disabled={safePage === 1}
                        aria-label="Previous page"
                        className="min-w-[44px] min-h-[44px] px-3 inline-flex items-center justify-center gap-1 border border-gold/45 bg-white text-maroon hover:border-maroon hover:bg-maroon/5 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-montserrat uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4 shrink-0" />
                        <span className="hidden sm:inline">Prev</span>
                      </button>

                      {visiblePages.map((entry, idx) =>
                        entry === "ellipsis" ? (
                          <span
                            key={`ellipsis-${idx}`}
                            aria-hidden="true"
                            className="min-w-[32px] min-h-[44px] inline-flex items-center justify-center text-stone-500 font-montserrat text-xs select-none"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={entry}
                            type="button"
                            onClick={() => handlePageChange(entry)}
                            aria-label={`Page ${entry}`}
                            aria-current={entry === safePage ? "page" : undefined}
                            className={`min-w-[44px] min-h-[44px] px-3 inline-flex items-center justify-center border text-xs font-montserrat font-medium transition-colors cursor-pointer ${
                              entry === safePage
                                ? "bg-maroon-deep text-ivory border-maroon-deep font-semibold"
                                : "bg-white text-maroon border-gold/45 hover:border-maroon hover:bg-maroon/5"
                            }`}
                          >
                            {entry}
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        onClick={() => handlePageChange(safePage + 1)}
                        disabled={safePage === totalPages}
                        aria-label="Next page"
                        className="min-w-[44px] min-h-[44px] px-3 inline-flex items-center justify-center gap-1 border border-gold/45 bg-white text-maroon hover:border-maroon hover:bg-maroon/5 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-montserrat uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
                      >
                        <span className="hidden sm:inline">Next</span>
                        <ChevronRight className="w-4 h-4 shrink-0" />
                      </button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Floating Compare Drawer */}
      <CompareDrawer
        compareList={compareList}
        isOpen={isCompareOpen}
        onToggleOpen={() => setIsCompareOpen(!isCompareOpen)}
        onRemove={(id) => setCompareList((prev) => prev.filter((p) => p.id !== id))}
        onClear={() => setCompareList([])}
      />

      {/* Moodboard Shortlist Drawer */}
      <MoodboardDrawer
        moodboard={moodboard}
        isOpen={isMoodboardOpen}
        onClose={() => setIsMoodboardOpen(false)}
        onRemove={(id) => {
          setMoodboard((prev) => {
            const updated = prev.filter((p) => p.id !== id);
            localStorage.setItem("intioss_moodboard", JSON.stringify(updated.map((p) => p.slug)));
            return updated;
          });
        }}
        onClear={() => {
          setMoodboard([]);
          localStorage.removeItem("intioss_moodboard");
        }}
      />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ivory flex items-center justify-center">
          <span className="font-raleway text-xs uppercase tracking-widest text-gold animate-pulse">
            Loading INTIOSS Slabs...
          </span>
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
