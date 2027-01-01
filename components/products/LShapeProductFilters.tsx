"use client";

import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  ChevronDown,
  Check,
  RotateCcw,
  Sparkles,
  Layers,
  Building2,
  Wrench,
  Globe,
  SlidersHorizontal,
  X,
  Grid3X3,
  LayoutGrid,
  Ruler,
  Sun,
} from "lucide-react";
import { StoneProduct } from "@/lib/types";
import { CATEGORY_TYPES_MAP } from "@/data/categoryTypes";
import {
  BACKLIT_READY_LABEL,
  type CatalogFacetCounts,
  getCatalogFinishOptions,
  getCatalogOriginOptions,
  getCatalogPatternOptions,
  getCatalogThicknessOptions,
  matchesApplicationFilter,
  matchesAvailabilityFilter,
  matchesCategoryFilter,
  matchesColorFilter,
  matchesFinishFilter,
  matchesOriginFilter,
  matchesSubCategoryFilter,
  matchesThicknessFilter,
  matchesVeiningFilter,
} from "@/lib/products/filterUtils";
import { FilterState, APPLICATION_OPTIONS } from "./ProductFilters";

export const PRIMARY_PRODUCTS = [
  { id: "Natural Stones", name: "Natural Stones", shortName: "Natural Stones" },
  { id: "Semi-Precious Stones", name: "Semi-Precious Stones", shortName: "Semi-Precious" },
  { id: "Exclusive Table Tops — Stone", name: "Exclusive Table Tops", shortName: "Table Tops" },
  { id: "Stone Veneers", name: "Stone Veneers", shortName: "Stone Veneers" },
  { id: "Stone Art", name: "Stone Art & Sculptures", shortName: "Stone Art" },
  { id: "Mosaics", name: "Mosaics & Medallions", shortName: "Mosaics" },
];

const ALL_PRODUCT_IDS = PRIMARY_PRODUCTS.map((p) => p.id);

export const COLOR_PALETTE_OPTIONS: {
  name: string;
  label: string;
  bg: string;
  border: string;
}[] = [
  { name: "White", label: "White", bg: "#FFFFFF", border: "#D6D3D1" },
  { name: "Beige", label: "Beige", bg: "#E5D3B8", border: "#CBB597" },
  { name: "Grey", label: "Grey", bg: "#8A8F98", border: "#6B7280" },
  { name: "Black", label: "Black", bg: "#18181B", border: "#09090B" },
  { name: "Gold-Yellow", label: "Gold", bg: "#D4AF37", border: "#A68620" },
  { name: "Brown", label: "Brown", bg: "#634130", border: "#442B1E" },
  { name: "Green", label: "Green", bg: "#1E563B", border: "#133D29" },
  { name: "Blue", label: "Blue", bg: "#1E4E8C", border: "#133563" },
  { name: "Pink", label: "Pink", bg: "#D98A92", border: "#B56A72" },
  { name: "Red", label: "Red", bg: "#A3222A", border: "#78151C" },
  { name: "Orange", label: "Orange", bg: "#EA580C", border: "#C2410C" },
  {
    name: "Multi",
    label: "Multi",
    bg: "linear-gradient(135deg, #FAF7F2 25%, #541B2A 55%, #DDB62B 85%)",
    border: "#DDB62B",
  },
];

const EXTRA_SWATCH_MAP: Record<string, { bg: string; border: string }> = {
  purple: { bg: "#6D28D9", border: "#4C1D95" },
  violet: { bg: "#7C3AED", border: "#5B21B6" },
  amethyst: { bg: "#7E22CE", border: "#581C87" },
  lavender: { bg: "#C084FC", border: "#9333EA" },
  teal: { bg: "#0F766E", border: "#115E59" },
  turquoise: { bg: "#0D9488", border: "#115E59" },
  cyan: { bg: "#0891B2", border: "#155E75" },
  copper: { bg: "#B45309", border: "#78350F" },
  bronze: { bg: "#92400E", border: "#713F12" },
  rust: { bg: "#9A3412", border: "#7C2D12" },
  terracotta: { bg: "#C2410C", border: "#9A3412" },
  orange: { bg: "#EA580C", border: "#C2410C" },
  peach: { bg: "#FDBA74", border: "#FB923C" },
  cream: { bg: "#FEF3C7", border: "#E5D3B8" },
  ivory: { bg: "#FAF7F2", border: "#D6CFC2" },
  yellow: { bg: "#EAB308", border: "#CA8A04" },
  amber: { bg: "#D97706", border: "#B45309" },
  silver: { bg: "#CBD5E1", border: "#94A3B8" },
  charcoal: { bg: "#334155", border: "#1E293B" },
  emerald: { bg: "#047857", border: "#065F46" },
  rose: { bg: "#E11D48", border: "#9F1239" },
  maroon: { bg: "#541B2A", border: "#300C16" },
};

function resolveDynamicColorSwatch(colorName: string): { bg: string; border: string } {
  const lower = colorName.trim().toLowerCase();
  const known = COLOR_PALETTE_OPTIONS.find(
    (c) => c.name.toLowerCase() === lower || c.label.toLowerCase() === lower
  );
  if (known) return { bg: known.bg, border: known.border };
  for (const [key, val] of Object.entries(EXTRA_SWATCH_MAP)) {
    if (lower.includes(key)) return val;
  }
  return { bg: lower, border: "#DDB62B" };
}

export function getDynamicColorOptions(allProducts: StoneProduct[]) {
  const options = [...COLOR_PALETTE_OPTIONS];
  const knownKeys = new Set<string>();
  options.forEach((opt) => {
    knownKeys.add(opt.name.toLowerCase());
    knownKeys.add(opt.label.toLowerCase());
  });

  allProducts.forEach((p) => {
    const raw = (p.colorFamily || "").trim();
    if (!raw) return;
    const lower = raw.toLowerCase();
    if (!knownKeys.has(lower)) {
      knownKeys.add(lower);
      const swatch = resolveDynamicColorSwatch(raw);
      options.push({
        name: raw,
        label: raw,
        bg: swatch.bg,
        border: swatch.border,
      });
    }
  });

  return options;
}

interface TopLFilterBarProps {
  filterState: FilterState;
  onFilterChange: (next: FilterState) => void;
  onClearAll: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: "featured" | "name-asc" | "name-desc";
  onSortChange: (sort: "featured" | "name-asc" | "name-desc") => void;
  density: "comfortable" | "compact";
  onDensityChange: (d: "comfortable" | "compact") => void;
  totalResults: number;
  totalProducts: number;
  activeFiltersCount: number;
  allProducts: StoneProduct[];
  facetCounts?: CatalogFacetCounts;
  onRemoveFilter: (key: keyof FilterState, val: string) => void;
}

function SideTickItem({
  checked,
  onClick,
  label,
  count,
}: {
  checked: boolean;
  onClick: () => void;
  label: string;
  count?: number | string;
}) {
  const isZero = typeof count === "number" && count === 0 && !checked;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onClick}
      className={`group w-full min-h-[44px] lg:min-h-0 flex items-center justify-between py-2 lg:py-1.5 px-2.5 rounded-lg text-left text-sm lg:text-xs font-montserrat transition-all cursor-pointer ${
        checked
          ? "bg-gold/15 text-maroon-deep font-semibold border border-gold/40"
          : isZero
            ? "bg-stone-50/70 hover:bg-[#FAF7F2] text-stone-600 hover:text-maroon-deep border border-transparent"
            : "hover:bg-[#FAF7F2] text-stone-700 hover:text-maroon-deep border border-transparent"
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`w-3.5 h-3.5 rounded-[4px] flex items-center justify-center border shrink-0 transition-colors ${
            checked
              ? "bg-maroon-deep border-gold text-gold"
              : "bg-white border-stone-300 group-hover:border-gold"
          }`}
        >
          {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
        </span>
        <span className="truncate">{label}</span>
      </div>
      {count !== undefined && (
        <span
          className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ml-2 shrink-0 ${
            checked
              ? "bg-maroon-deep text-gold font-bold"
              : "bg-stone-100 text-stone-600 group-hover:bg-gold/20 group-hover:text-maroon-deep"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function TopLFilterBar({
  filterState,
  onFilterChange,
  onClearAll,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  density,
  onDensityChange,
  totalResults,
  totalProducts,
  activeFiltersCount,
  allProducts,
  facetCounts,
  onRemoveFilter,
}: TopLFilterBarProps) {
  const toggleArrayFilter = (key: keyof FilterState, value: string) => {
    const current = filterState[key];
    const exists = current.includes(value);
    const updated = exists ? current.filter((v) => v !== value) : [...current, value];
    onFilterChange({ ...filterState, [key]: updated });
  };

  const handleCategoryToggle = (catId: string) => {
    const exists = filterState.category.includes(catId);
    if (exists) {
      const childTypes = CATEGORY_TYPES_MAP[catId] || [];
      onFilterChange({
        ...filterState,
        category: filterState.category.filter((c) => c !== catId),
        subCategory: filterState.subCategory.filter((s) => !childTypes.includes(s)),
      });
    } else {
      onFilterChange({
        ...filterState,
        category: [...filterState.category, catId],
      });
    }
  };

  const isAllCategories =
    filterState.category.length === 0 || filterState.category.length === ALL_PRODUCT_IDS.length;

  const activeCategoriesForSubs = useMemo(() => {
    return filterState.category.length > 0 ? filterState.category : Object.keys(CATEGORY_TYPES_MAP);
  }, [filterState.category]);

  // Sub-categories from CATEGORY_TYPES_MAP for selected categories (disjunctive counts)
  const visibleSubCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: { name: string; count: number }[] = [];
    activeCategoriesForSubs.forEach((cat) => {
      (CATEGORY_TYPES_MAP[cat] || []).forEach((sub) => {
        if (!seen.has(sub)) {
          seen.add(sub);
          const count =
            facetCounts?.subCategory[sub] ??
            allProducts.filter((p) => matchesSubCategoryFilter(p, sub)).length;
          list.push({ name: sub, count });
        }
      });
    });
    return list;
  }, [activeCategoriesForSubs, allProducts, facetCounts]);

  // All marble & stone colors + automatically discover any new colorFamily added to products
  const dynamicColorOptions = useMemo(() => getDynamicColorOptions(allProducts), [allProducts]);

  const colorCounts = useMemo(() => {
    const map = new Map<string, number>();
    dynamicColorOptions.forEach((opt) => {
      const count =
        facetCounts?.color[opt.name] ??
        allProducts.filter((p) => matchesColorFilter(p, opt.name)).length;
      map.set(opt.name, count);
    });
    return map;
  }, [dynamicColorOptions, allProducts, facetCounts]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    PRIMARY_PRODUCTS.forEach((prod) => {
      const count =
        facetCounts?.category[prod.id] ??
        allProducts.filter((p) => matchesCategoryFilter(p, prod.id)).length;
      map.set(prod.id, count);
    });
    return map;
  }, [allProducts, facetCounts]);

  // Unified mobile bottom sheet state (< 768px)
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const sheetDialogRef = React.useRef<HTMLDivElement | null>(null);
  const sheetCloseBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const sheetTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const pushedSheetRef = React.useRef(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!mobileSheetOpen) {
      document.body.classList.remove("mobile-sheet-open");
      return;
    }
    const prevOverflow = document.body.style.overflow;
    const triggerEl = sheetTriggerRef.current;
    document.body.style.overflow = "hidden";
    document.body.classList.add("mobile-sheet-open");
    const timer = window.setTimeout(() => sheetCloseBtnRef.current?.focus(), 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileSheetOpen(false);
        return;
      }
      if (e.key === "Tab" && sheetDialogRef.current) {
        const focusables = sheetDialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);

    if (window.innerWidth < 768 && !pushedSheetRef.current) {
      try {
        window.history.pushState({ intiossFilterSheet: true }, "");
        pushedSheetRef.current = true;
      } catch {}
    }
    const onPopState = () => {
      if (pushedSheetRef.current) {
        pushedSheetRef.current = false;
        setMobileSheetOpen(false);
      }
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove("mobile-sheet-open");
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", onPopState);
      if (pushedSheetRef.current) {
        pushedSheetRef.current = false;
        try {
          if (window.history.state?.intiossFilterSheet) {
            window.history.back();
          }
        } catch {}
      }
      triggerEl?.focus?.();
    };
  }, [mobileSheetOpen]);

  // Dynamic Finish / Origin / Thickness / Pattern / Lighting counts for the unified mobile bottom sheet
  const mobileFinishOptions = useMemo(() => {
    return getCatalogFinishOptions(allProducts).map((label) => ({
      label,
      count:
        facetCounts?.finishes[label] ??
        allProducts.filter((p) => matchesFinishFilter(p, label)).length,
    }));
  }, [allProducts, facetCounts]);

  const mobileOriginOptions = useMemo(() => {
    return getCatalogOriginOptions(allProducts).map((label) => ({
      label,
      count:
        facetCounts?.origin[label] ??
        allProducts.filter((p) => matchesOriginFilter(p, label)).length,
    }));
  }, [allProducts, facetCounts]);

  const mobileThicknessOptions = useMemo(() => {
    return getCatalogThicknessOptions(allProducts).map((label) => ({
      label,
      count:
        facetCounts?.thicknesses[label] ??
        allProducts.filter((p) => matchesThicknessFilter(p, label)).length,
    }));
  }, [allProducts, facetCounts]);

  const mobilePatternOptions = useMemo(() => {
    return getCatalogPatternOptions(allProducts).map((label) => ({
      label,
      count:
        facetCounts?.veining[label] ??
        allProducts.filter((p) => matchesVeiningFilter(p, label)).length,
    }));
  }, [allProducts, facetCounts]);

  const mobileBacklitCount = useMemo(() => {
    return (
      facetCounts?.availability[BACKLIT_READY_LABEL] ??
      allProducts.filter((p) => matchesAvailabilityFilter(p, BACKLIT_READY_LABEL)).length
    );
  }, [allProducts, facetCounts]);

  const mobileAppOptions = useMemo(() => {
    return APPLICATION_OPTIONS.map((app) => ({
      label: app,
      count:
        facetCounts?.applications[app] ??
        allProducts.filter((p) => matchesApplicationFilter(p, app)).length,
    }));
  }, [allProducts, facetCounts]);

  const nonSearchActiveCount =
    filterState.category.length +
    filterState.subCategory.length +
    filterState.colorFamily.length +
    filterState.origin.length +
    filterState.finishes.length +
    filterState.applications.length +
    filterState.thicknesses.length +
    filterState.veining.length +
    filterState.availability.length;

  return (
    <>
      {/* MOBILE COMPACT CATALOGUE TOOLBAR (< 768px only) */}
      <div className="md:hidden bg-white border border-[#DDB62B]/45 rounded-2xl p-3 shadow-xs space-y-2.5">
        <div className="flex items-center gap-2">
          <button
            ref={sheetTriggerRef}
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={mobileSheetOpen}
            className="min-h-[44px] flex-1 min-w-0 inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-maroon-deep text-ivory border border-gold rounded-xl text-xs font-montserrat uppercase tracking-[0.12em] font-semibold active:scale-[0.98] transition-transform cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-gold shrink-0" />
            <span className="truncate">
              Filters{nonSearchActiveCount > 0 ? ` (${nonSearchActiveCount})` : ""}
            </span>
          </button>

          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as "featured" | "name-asc" | "name-desc")}
            aria-label="Sort stones"
            className="min-h-[44px] flex-1 min-w-0 bg-[#FAF7F2] border border-[#DDB62B]/45 text-base font-montserrat text-maroon py-2 px-3 rounded-xl focus:outline-none focus:border-gold cursor-pointer"
          >
            <option value="featured">{searchQuery.trim() ? "Most Relevant" : "Sort By"}</option>
            <option value="name-asc">Name (A – Z)</option>
            <option value="name-desc">Name (Z – A)</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs font-montserrat px-0.5">
          <span className="text-stone-600 font-medium">
            Showing <strong className="text-maroon-deep font-bold">{totalResults}</strong> of{" "}
            {totalProducts}
          </span>
          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold text-maroon bg-[#DDB62B]/15 border border-[#DDB62B]/45 active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 text-gold-dark" />
              <span>Reset ({activeFiltersCount})</span>
            </button>
          )}
        </div>

        {activeFiltersCount > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5 -mx-0.5 px-0.5">
            {searchQuery.trim() && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-[#FAF7F2] border border-[#DDB62B]/40 text-maroon rounded-full shrink-0">
                <span>&ldquo;{searchQuery}&rdquo;</span>
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Remove search filter"
                  className="p-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filterState.colorFamily.map((c) => (
              <span key={`mc-${c}`} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-maroon-deep text-ivory border border-gold rounded-full shrink-0">
                <span>{c}</span>
                <button type="button" onClick={() => onRemoveFilter("colorFamily", c)} aria-label={`Remove ${c}`} className="p-0.5 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {filterState.category.map((cat) => (
              <span key={`mcat-${cat}`} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-maroon-deep text-ivory border border-gold rounded-full shrink-0">
                <span>{cat.replace(" — Stone", "")}</span>
                <button type="button" onClick={() => onRemoveFilter("category", cat)} aria-label={`Remove ${cat}`} className="p-0.5 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {filterState.subCategory.map((sub) => (
              <span key={`msub-${sub}`} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-gold text-maroon font-semibold rounded-full shrink-0">
                <span>{sub}</span>
                <button type="button" onClick={() => onRemoveFilter("subCategory", sub)} aria-label={`Remove ${sub}`} className="p-0.5 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {filterState.applications.map((app) => (
              <span key={`mapp-${app}`} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-[#FAF7F2] text-maroon border border-[#DDB62B]/40 rounded-full shrink-0">
                <span>{app}</span>
                <button type="button" onClick={() => onRemoveFilter("applications", app)} aria-label={`Remove ${app}`} className="p-0.5 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {filterState.finishes.map((f) => (
              <span key={`mf-${f}`} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-[#FAF7F2] text-maroon border border-[#DDB62B]/40 rounded-full shrink-0">
                <span>{f}</span>
                <button type="button" onClick={() => onRemoveFilter("finishes", f)} aria-label={`Remove ${f}`} className="p-0.5 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {filterState.origin.map((o) => (
              <span key={`mo-${o}`} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-[#FAF7F2] text-maroon border border-[#DDB62B]/40 rounded-full shrink-0">
                <span>{o}</span>
                <button type="button" onClick={() => onRemoveFilter("origin", o)} aria-label={`Remove ${o}`} className="p-0.5 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {filterState.thicknesses.map((t) => (
              <span key={`mt-${t}`} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-[#FAF7F2] text-maroon border border-[#DDB62B]/40 rounded-full shrink-0">
                <span>{t}</span>
                <button type="button" onClick={() => onRemoveFilter("thicknesses", t)} aria-label={`Remove ${t}`} className="p-0.5 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {filterState.veining.map((v) => (
              <span key={`mv-${v}`} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-[#FAF7F2] text-maroon border border-[#DDB62B]/40 rounded-full shrink-0">
                <span>{v}</span>
                <button type="button" onClick={() => onRemoveFilter("veining", v)} aria-label={`Remove ${v}`} className="p-0.5 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {filterState.availability.map((a) => (
              <span key={`mav-${a}`} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-gold text-maroon font-semibold rounded-full shrink-0">
                <span>{a}</span>
                <button type="button" onClick={() => onRemoveFilter("availability", a)} aria-label={`Remove ${a}`} className="p-0.5 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* UNIFIED MOBILE FILTER BOTTOM SHEET (all 7 groups, populated first, 0-match grouped) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {mobileSheetOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setMobileSheetOpen(false)}
                  className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998] md:hidden"
                />
                <motion.div
                  ref={sheetDialogRef}
                  role="dialog"
                  aria-modal="true"
                  aria-label="Filter stone catalogue"
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  data-lenis-prevent="true"
                  className="fixed inset-x-0 bottom-0 z-[9999] max-h-[88dvh] rounded-t-3xl bg-white border-t-2 border-[#DDB62B]/60 shadow-2xl flex flex-col overflow-hidden md:hidden"
                >
                  {/* Sheet Header */}
                  <div className="pt-3 pb-3 px-4 border-b border-[#DDB62B]/25 shrink-0 bg-white">
                    <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mb-2.5" />
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <SlidersHorizontal className="w-4 h-4 text-gold-dark shrink-0" />
                        <h2 className="font-marcellus text-lg text-maroon-deep truncate">
                          Filter Surfaces
                        </h2>
                        {nonSearchActiveCount > 0 && (
                          <span className="bg-maroon-deep text-gold px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0">
                            {nonSearchActiveCount}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {activeFiltersCount > 0 && (
                          <button
                            type="button"
                            onClick={onClearAll}
                            className="min-h-[44px] px-2.5 text-xs font-montserrat uppercase tracking-wider text-maroon underline cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                        <button
                          ref={sheetCloseBtnRef}
                          type="button"
                          onClick={() => setMobileSheetOpen(false)}
                          aria-label="Close filters"
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-stone-100 text-maroon-deep cursor-pointer"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Scrollable All-7-Groups Body */}
                  <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-5 luxury-scrollbar">
                    {/* 1. Color */}
                    <section className="pb-4 border-b border-[#DDB62B]/20">
                      <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold mb-2.5">
                        Color
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {dynamicColorOptions
                          .filter((s) => (colorCounts.get(s.name) ?? 0) > 0 || filterState.colorFamily.includes(s.name))
                          .map((swatch) => {
                            const selected = filterState.colorFamily.includes(swatch.name);
                            const count = colorCounts.get(swatch.name) ?? 0;
                            return (
                              <button
                                key={`ms-c-${swatch.name}`}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => toggleArrayFilter("colorFamily", swatch.name)}
                                className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-montserrat transition-colors cursor-pointer ${
                                  selected
                                    ? "bg-maroon-deep text-ivory border-gold font-semibold"
                                    : "bg-[#FAF7F2] text-stone-700 border-[#DDB62B]/35"
                                }`}
                              >
                                <span
                                  className="w-3.5 h-3.5 rounded-full border shrink-0"
                                  style={{ background: swatch.bg, borderColor: selected ? "#DDB62B" : swatch.border }}
                                />
                                <span>{swatch.label}</span>
                                <span className="text-[10px] font-mono opacity-75">({count})</span>
                              </button>
                            );
                          })}
                      </div>
                      {dynamicColorOptions.some((s) => (colorCounts.get(s.name) ?? 0) === 0 && !filterState.colorFamily.includes(s.name)) && (
                        <details className="mt-2.5">
                          <summary className="text-[11px] font-montserrat text-stone-500 cursor-pointer py-1">
                            Other Options (0 matches)
                          </summary>
                          <div className="flex flex-wrap gap-1.5 pt-2">
                            {dynamicColorOptions
                              .filter((s) => (colorCounts.get(s.name) ?? 0) === 0 && !filterState.colorFamily.includes(s.name))
                              .map((swatch) => (
                                <button
                                  key={`ms-c0-${swatch.name}`}
                                  type="button"
                                  onClick={() => toggleArrayFilter("colorFamily", swatch.name)}
                                  className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-stone-200 text-xs font-montserrat text-stone-500 bg-stone-50 cursor-pointer"
                                >
                                  <span className="w-3 h-3 rounded-full border border-stone-300 shrink-0" style={{ background: swatch.bg }} />
                                  <span>{swatch.label}</span>
                                  <span className="text-[10px] font-mono">(0)</span>
                                </button>
                              ))}
                          </div>
                        </details>
                      )}
                    </section>

                    {/* 2. Category */}
                    <section className="pb-4 border-b border-[#DDB62B]/20">
                      <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold mb-2.5">
                        Category
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {PRIMARY_PRODUCTS.filter((p) => (categoryCounts.get(p.id) ?? 0) > 0 || filterState.category.includes(p.id)).map((prod) => {
                          const selected = filterState.category.includes(prod.id);
                          const count = categoryCounts.get(prod.id) ?? 0;
                          return (
                            <button
                              key={`ms-cat-${prod.id}`}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => handleCategoryToggle(prod.id)}
                              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-montserrat transition-colors cursor-pointer ${
                                selected
                                  ? "bg-maroon-deep text-ivory border-gold font-semibold"
                                  : "bg-[#FAF7F2] text-stone-700 border-[#DDB62B]/35"
                              }`}
                            >
                              <span>{prod.shortName}</span>
                              <span className="text-[10px] font-mono opacity-75">({count})</span>
                            </button>
                          );
                        })}
                      </div>
                      {PRIMARY_PRODUCTS.some((p) => (categoryCounts.get(p.id) ?? 0) === 0 && !filterState.category.includes(p.id)) && (
                        <details className="mt-2.5">
                          <summary className="text-[11px] font-montserrat text-stone-500 cursor-pointer py-1">
                            Other Options (0 matches)
                          </summary>
                          <div className="flex flex-wrap gap-1.5 pt-2">
                            {PRIMARY_PRODUCTS.filter((p) => (categoryCounts.get(p.id) ?? 0) === 0 && !filterState.category.includes(p.id)).map((prod) => (
                              <button
                                key={`ms-cat0-${prod.id}`}
                                type="button"
                                onClick={() => handleCategoryToggle(prod.id)}
                                className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-stone-200 text-xs font-montserrat text-stone-500 bg-stone-50 cursor-pointer"
                              >
                                <span>{prod.shortName}</span>
                                <span className="text-[10px] font-mono">(0)</span>
                              </button>
                            ))}
                          </div>
                        </details>
                      )}
                    </section>

                    {/* 3. Product Type */}
                    <section className="pb-4 border-b border-[#DDB62B]/20">
                      <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold mb-2.5">
                        Type
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {visibleSubCategories.filter((s) => s.count > 0 || filterState.subCategory.includes(s.name)).map(({ name: sub, count }) => {
                          const selected = filterState.subCategory.includes(sub);
                          return (
                            <button
                              key={`ms-sub-${sub}`}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => toggleArrayFilter("subCategory", sub)}
                              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-montserrat transition-colors cursor-pointer ${
                                selected
                                  ? "bg-gold text-maroon-deep border-maroon-deep/30 font-bold"
                                  : "bg-[#FAF7F2] text-stone-700 border-[#DDB62B]/35"
                              }`}
                            >
                              <span>{sub}</span>
                              <span className="text-[10px] font-mono opacity-75">({count})</span>
                            </button>
                          );
                        })}
                      </div>
                      {visibleSubCategories.some((s) => s.count === 0 && !filterState.subCategory.includes(s.name)) && (
                        <details className="mt-2.5">
                          <summary className="text-[11px] font-montserrat text-stone-500 cursor-pointer py-1">
                            Other Options (0 matches)
                          </summary>
                          <div className="flex flex-wrap gap-1.5 pt-2">
                            {visibleSubCategories.filter((s) => s.count === 0 && !filterState.subCategory.includes(s.name)).map(({ name: sub }) => (
                              <button
                                key={`ms-sub0-${sub}`}
                                type="button"
                                onClick={() => toggleArrayFilter("subCategory", sub)}
                                className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-stone-200 text-xs font-montserrat text-stone-500 bg-stone-50 cursor-pointer"
                              >
                                <span>{sub}</span>
                                <span className="text-[10px] font-mono">(0)</span>
                              </button>
                            ))}
                          </div>
                        </details>
                      )}
                    </section>

                    {/* 4. Application */}
                    <section className="pb-4 border-b border-[#DDB62B]/20">
                      <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold mb-2">
                        Application
                      </h3>
                      <div className="space-y-0.5">
                        {mobileAppOptions.filter((o) => o.count > 0 || filterState.applications.includes(o.label)).map(({ label, count }) => (
                          <SideTickItem
                            key={`ms-app-${label}`}
                            checked={filterState.applications.includes(label)}
                            onClick={() => toggleArrayFilter("applications", label)}
                            label={label}
                            count={count}
                          />
                        ))}
                      </div>
                      {mobileAppOptions.some((o) => o.count === 0 && !filterState.applications.includes(o.label)) && (
                        <details className="mt-1.5">
                          <summary className="text-[11px] font-montserrat text-stone-500 cursor-pointer py-1">
                            Other Options (0 matches)
                          </summary>
                          <div className="space-y-0.5 pt-1">
                            {mobileAppOptions.filter((o) => o.count === 0 && !filterState.applications.includes(o.label)).map(({ label }) => (
                              <SideTickItem
                                key={`ms-app0-${label}`}
                                checked={false}
                                onClick={() => toggleArrayFilter("applications", label)}
                                label={label}
                                count={0}
                              />
                            ))}
                          </div>
                        </details>
                      )}
                    </section>

                    {/* 5. Finish */}
                    <section className="pb-4 border-b border-[#DDB62B]/20">
                      <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold mb-2">
                        Finish
                      </h3>
                      <div className="space-y-0.5">
                        {mobileFinishOptions.map(({ label, count }) => (
                          <SideTickItem
                            key={`ms-fin-${label}`}
                            checked={filterState.finishes.includes(label)}
                            onClick={() => toggleArrayFilter("finishes", label)}
                            label={label}
                            count={count}
                          />
                        ))}
                      </div>
                    </section>

                    {/* 6. Origin */}
                    <section className="pb-4 border-b border-[#DDB62B]/20">
                      <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold mb-2">
                        Origin
                      </h3>
                      <div className="space-y-0.5">
                        {mobileOriginOptions.map(({ label, count }) => (
                          <SideTickItem
                            key={`ms-ori-${label}`}
                            checked={filterState.origin.includes(label)}
                            onClick={() => toggleArrayFilter("origin", label)}
                            label={label}
                            count={count}
                          />
                        ))}
                      </div>
                    </section>

                    {/* 7. Thickness */}
                    <section className="pb-4 border-b border-[#DDB62B]/20">
                      <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold mb-2">
                        Thickness
                      </h3>
                      <div className="space-y-0.5">
                        {mobileThicknessOptions.map(({ label, count }) => (
                          <SideTickItem
                            key={`ms-thk-${label}`}
                            checked={filterState.thicknesses.includes(label)}
                            onClick={() => toggleArrayFilter("thicknesses", label)}
                            label={label}
                            count={count}
                          />
                        ))}
                      </div>
                    </section>

                    {/* 8. Pattern */}
                    <section className="pb-4 border-b border-[#DDB62B]/20">
                      <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold mb-2">
                        Pattern
                      </h3>
                      <div className="space-y-0.5">
                        {mobilePatternOptions.map(({ label, count }) => (
                          <SideTickItem
                            key={`ms-pat-${label}`}
                            checked={filterState.veining.includes(label)}
                            onClick={() => toggleArrayFilter("veining", label)}
                            label={label}
                            count={count}
                          />
                        ))}
                      </div>
                    </section>

                    {/* 9. Lighting */}
                    <section>
                      <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold mb-2">
                        Lighting
                      </h3>
                      <div className="space-y-0.5">
                        <SideTickItem
                          checked={filterState.availability.includes(BACKLIT_READY_LABEL)}
                          onClick={() => toggleArrayFilter("availability", BACKLIT_READY_LABEL)}
                          label={BACKLIT_READY_LABEL}
                          count={mobileBacklitCount}
                        />
                      </div>
                    </section>
                  </div>

                  {/* Sticky Footer CTA */}
                  <div
                    className="p-4 border-t border-[#DDB62B]/25 bg-[#FAF7F2] shrink-0"
                    style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
                  >
                    <button
                      type="button"
                      onClick={() => setMobileSheetOpen(false)}
                      className="w-full min-h-[46px] bg-maroon-deep text-ivory border border-gold rounded-full font-montserrat text-xs uppercase tracking-[0.18em] font-semibold active:scale-[0.98] transition-transform cursor-pointer"
                    >
                      Show {totalResults} Results
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* DESKTOP & TABLET L-SHAPE TOP BAR (>= 768px unchanged) */}
      <div className="hidden md:block bg-white border border-gold/50 rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_10px_32px_rgba(48,12,22,0.07)] relative z-40">
      {/* ROW 1: Single-Line Horizontal Scrollable Color Palette */}
      <div className="pb-2 border-b border-gold/20 flex items-center gap-2.5">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-montserrat uppercase tracking-[0.18em] text-maroon font-bold">
            Color
          </span>
          {filterState.colorFamily.length > 0 && (
            <span className="text-[9px] font-mono bg-maroon-deep text-gold px-1.5 py-0.5 rounded-full font-bold">
              {filterState.colorFamily.length}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto scrollbar-hide whitespace-nowrap py-0.5">
          <button
            type="button"
            onClick={() => onFilterChange({ ...filterState, colorFamily: [] })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-montserrat leading-none shrink-0 transition-all cursor-pointer ${
              filterState.colorFamily.length === 0
                ? "bg-maroon-deep text-ivory border-gold shadow-xs font-semibold"
                : "bg-[#FAF7F2] hover:bg-white text-stone-700 border-gold/30 hover:border-gold"
            }`}
          >
            <span>All</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                filterState.colorFamily.length === 0
                  ? "bg-gold/20 text-gold font-bold"
                  : "bg-stone-200/70 text-stone-700"
              }`}
            >
              {facetCounts?.allColorTotal ?? allProducts.length}
            </span>
          </button>

          {dynamicColorOptions.map((swatch) => {
            const selected = filterState.colorFamily.includes(swatch.name);
            const count = colorCounts.get(swatch.name) ?? 0;
            const isZero = count === 0 && !selected;
            return (
              <button
                key={swatch.name}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleArrayFilter("colorFamily", swatch.name)}
                title={swatch.label}
                className={`group inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border text-[11px] font-montserrat leading-none shrink-0 transition-all cursor-pointer ${
                  selected
                    ? "bg-maroon-deep text-ivory border-gold shadow-xs font-semibold"
                    : isZero
                      ? "bg-stone-50 hover:bg-[#FAF7F2] text-stone-600 border-stone-200 hover:border-gold"
                      : "bg-[#FAF7F2] hover:bg-white text-stone-700 border-gold/30 hover:border-gold"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border shrink-0 flex items-center justify-center shadow-2xs"
                  style={{
                    background: swatch.bg,
                    borderColor: selected ? "#DDB62B" : swatch.border,
                  }}
                >
                  {selected && (
                    <Check
                      className={`w-2 h-2 stroke-[3] ${
                        swatch.name === "White" || swatch.name === "Beige"
                          ? "text-maroon-deep"
                          : "text-white"
                      }`}
                    />
                  )}
                </span>
                <span>{swatch.label}</span>
                <span
                  className={`text-[10px] font-mono px-1 py-0.5 rounded-full ${
                    selected ? "bg-gold/20 text-gold font-bold" : "bg-stone-200/70 text-stone-700"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ROW 2: Single-Line Product Category */}
      <div className="py-2 border-b border-gold/20 flex items-center gap-2.5">
        <div className="flex items-center gap-1 shrink-0">
          <Layers className="w-3 h-3 text-gold-dark" />
          <span className="text-[10px] font-montserrat uppercase tracking-[0.18em] text-maroon font-bold">
            Category
          </span>
        </div>

        <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto scrollbar-hide whitespace-nowrap py-0.5">
          <button
            type="button"
            onClick={() => onFilterChange({ ...filterState, category: [], subCategory: [] })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-montserrat font-semibold border shrink-0 transition-all cursor-pointer ${
              isAllCategories
                ? "bg-maroon-deep text-ivory border-gold shadow-xs"
                : "bg-[#FAF7F2] text-stone-700 border-gold/35 hover:border-gold hover:text-maroon-deep"
            }`}
          >
            <span>All</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                isAllCategories
                  ? "bg-gold/20 text-gold font-bold"
                  : "bg-stone-200/70 text-stone-700"
              }`}
            >
              {facetCounts?.allCategoryTotal ?? allProducts.length}
            </span>
          </button>

          {PRIMARY_PRODUCTS.map((prod) => {
            const selected = filterState.category.includes(prod.id);
            const count = categoryCounts.get(prod.id) ?? 0;
            const isZero = count === 0 && !selected;
            return (
              <button
                key={prod.id}
                type="button"
                aria-pressed={selected}
                onClick={() => handleCategoryToggle(prod.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-montserrat font-semibold border shrink-0 transition-all cursor-pointer ${
                  selected
                    ? "bg-maroon-deep text-ivory border-gold shadow-xs"
                    : isZero
                      ? "bg-stone-50 text-stone-600 border-stone-200 hover:border-gold hover:text-maroon-deep"
                      : "bg-[#FAF7F2] text-stone-700 border-gold/35 hover:border-gold hover:text-maroon-deep"
                }`}
              >
                <span>{prod.shortName}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                    selected ? "bg-gold/20 text-gold font-bold" : "bg-stone-200/70 text-stone-700"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ROW 3: Double-Line Sub-Category (All Types Visible on Landing) */}
      <div className="py-2 border-b border-gold/20 flex items-start gap-2.5">
        <div className="flex items-center gap-1 shrink-0 pt-1">
          <Sparkles className="w-3 h-3 text-gold-dark" />
          <span className="text-[10px] font-montserrat uppercase tracking-[0.18em] text-maroon font-bold">
            Type
          </span>
        </div>

        <div className="flex-1 min-w-0 flex flex-nowrap overflow-x-auto scrollbar-hide snap-x sm:flex-wrap items-center gap-1.5 py-0.5">
          {visibleSubCategories.map(({ name: sub, count }) => {
            const selected = filterState.subCategory.includes(sub);
            const isZero = count === 0 && !selected;
            return (
              <button
                key={sub}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleArrayFilter("subCategory", sub)}
                className={`snap-start inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-full text-[11px] font-montserrat border shrink-0 whitespace-nowrap transition-all cursor-pointer ${
                  selected
                    ? "bg-gold text-maroon-deep border-maroon-deep/30 font-bold shadow-2xs"
                    : isZero
                      ? "bg-stone-50 text-stone-600 border-stone-200 hover:border-gold hover:bg-[#FAF7F2] hover:text-maroon-deep font-medium"
                      : "bg-white text-stone-700 border-gold/35 hover:border-gold hover:bg-[#FAF7F2] hover:text-maroon-deep font-medium"
                }`}
              >
                <span>{sub}</span>
                <span
                  className={`text-[10px] font-mono px-1 rounded-full ${
                    selected ? "bg-maroon-deep/15 text-maroon-deep" : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ROW 4: Results Count, Reset, Sort & Density */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs font-montserrat">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-stone-600 font-medium whitespace-nowrap">
            Showing <strong className="text-maroon-deep font-bold">{totalResults}</strong> of{" "}
            {totalProducts}
          </span>

          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-maroon hover:text-white bg-gold/15 hover:bg-maroon border border-gold/45 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 text-gold-dark" />
              <span>Reset ({activeFiltersCount})</span>
            </button>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 sm:gap-3">
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as "featured" | "name-asc" | "name-desc")}
            aria-label="Sort stones"
            className="h-9 sm:h-auto bg-[#FAF7F2] border border-[#DDB62B]/40 text-base sm:text-xs max-lg:landscape:text-base font-montserrat text-maroon py-1 px-3 rounded-full focus:outline-none focus:border-gold cursor-pointer"
          >
            <option value="featured">{searchQuery.trim() ? "Most Relevant" : "Sort By"}</option>
            <option value="name-asc">Name (A – Z)</option>
            <option value="name-desc">Name (Z – A)</option>
          </select>

          <div className="hidden sm:flex items-center border border-gold/35 bg-white rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => onDensityChange("comfortable")}
              className={`px-2.5 py-1.5 flex items-center gap-1 text-[11px] font-montserrat uppercase tracking-wider cursor-pointer transition-colors ${
                density === "comfortable" ? "bg-maroon text-gold font-semibold" : "text-stone-600"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>2 Col</span>
            </button>
            <button
              type="button"
              onClick={() => onDensityChange("compact")}
              className={`px-2.5 py-1.5 flex items-center gap-1 text-[11px] font-montserrat uppercase tracking-wider cursor-pointer transition-colors ${
                density === "compact" ? "bg-maroon text-gold font-semibold" : "text-stone-600"
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>3 Col</span>
            </button>
          </div>
        </div>
      </div>

      {/* Optional Active Pills */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-2.5 mt-2.5 border-t border-gold/20">
          <span className="text-[10px] font-raleway uppercase tracking-[0.2em] text-stone-700 mr-1 font-semibold">
            Active:
          </span>
          {searchQuery.trim() && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-[#FAF7F2] border border-gold/40 text-maroon rounded-full">
              <span>&ldquo;{searchQuery}&rdquo;</span>
              <button type="button" onClick={() => onSearchChange("")} aria-label="Clear search" className="hover:text-gold cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filterState.colorFamily.map((c) => (
            <span
              key={`c-${c}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-maroon-deep text-ivory border border-gold rounded-full"
            >
              <span>{c}</span>
              <button type="button" onClick={() => onRemoveFilter("colorFamily", c)} aria-label={`Remove ${c}`} className="hover:text-gold cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {filterState.category.map((cat) => (
            <span
              key={`cat-${cat}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-maroon-deep text-ivory border border-gold rounded-full"
            >
              <span>{cat.replace(" — Stone", "")}</span>
              <button type="button" onClick={() => onRemoveFilter("category", cat)} aria-label={`Remove ${cat}`} className="hover:text-gold cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {filterState.subCategory.map((sub) => (
            <span
              key={`sub-${sub}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-gold text-maroon font-semibold rounded-full"
            >
              <span>{sub}</span>
              <button type="button" onClick={() => onRemoveFilter("subCategory", sub)} aria-label={`Remove ${sub}`} className="hover:text-maroon-deep cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {filterState.applications.map((app) => (
            <span
              key={`app-${app}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-[#FAF7F2] text-maroon border border-gold/40 rounded-full"
            >
              <span>{app}</span>
              <button type="button" onClick={() => onRemoveFilter("applications", app)} aria-label={`Remove ${app}`} className="hover:text-gold cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {filterState.finishes.map((f) => (
            <span
              key={`f-${f}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-[#FAF7F2] text-maroon border border-gold/40 rounded-full"
            >
              <span>{f}</span>
              <button type="button" onClick={() => onRemoveFilter("finishes", f)} aria-label={`Remove ${f}`} className="hover:text-gold cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {filterState.origin.map((o) => (
            <span
              key={`o-${o}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-[#FAF7F2] text-maroon border border-gold/40 rounded-full"
            >
              <span>{o}</span>
              <button type="button" onClick={() => onRemoveFilter("origin", o)} aria-label={`Remove ${o}`} className="hover:text-gold cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {filterState.thicknesses.map((t) => (
            <span
              key={`t-${t}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-[#FAF7F2] text-maroon border border-gold/40 rounded-full"
            >
              <span>{t}</span>
              <button type="button" onClick={() => onRemoveFilter("thicknesses", t)} aria-label={`Remove ${t}`} className="hover:text-gold cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {filterState.veining.map((v) => (
            <span
              key={`v-${v}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-[#FAF7F2] text-maroon border border-gold/40 rounded-full"
            >
              <span>{v}</span>
              <button type="button" onClick={() => onRemoveFilter("veining", v)} aria-label={`Remove ${v}`} className="hover:text-gold cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {filterState.availability.map((a) => (
            <span
              key={`av-${a}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-gold text-maroon font-semibold rounded-full"
            >
              <span>{a}</span>
              <button type="button" onClick={() => onRemoveFilter("availability", a)} aria-label={`Remove ${a}`} className="hover:text-maroon-deep cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
    </>
  );
}

export function SideLFilterRail({
  filterState,
  onFilterChange,
  allProducts,
  facetCounts,
}: {
  filterState: FilterState;
  onFilterChange: (next: FilterState) => void;
  allProducts: StoneProduct[];
  facetCounts?: CatalogFacetCounts;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll & support Escape key when mobile filter bottom sheet is open
  React.useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const toggleSideFilter = (
    key: "applications" | "finishes" | "origin" | "thicknesses" | "veining" | "availability",
    value: string
  ) => {
    const current = filterState[key];
    const exists = current.includes(value);
    const updated = exists ? current.filter((v) => v !== value) : [...current, value];
    onFilterChange({ ...filterState, [key]: updated });
  };

  const sideActiveCount =
    filterState.applications.length +
    filterState.finishes.length +
    filterState.origin.length +
    filterState.thicknesses.length +
    filterState.veining.length +
    filterState.availability.length;

  // Dynamic disjunctive counts for Finishes, Origins, Thicknesses, Patterns & Lighting
  const availableFinishes = useMemo(() => {
    return getCatalogFinishOptions(allProducts).map((label) => ({
      label,
      count:
        facetCounts?.finishes[label] ??
        allProducts.filter((p) => matchesFinishFilter(p, label)).length,
    }));
  }, [allProducts, facetCounts]);

  const availableOrigins = useMemo(() => {
    return getCatalogOriginOptions(allProducts).map((label) => ({
      label,
      count:
        facetCounts?.origin[label] ??
        allProducts.filter((p) => matchesOriginFilter(p, label)).length,
    }));
  }, [allProducts, facetCounts]);

  const availableThicknesses = useMemo(() => {
    return getCatalogThicknessOptions(allProducts).map((label) => ({
      label,
      count:
        facetCounts?.thicknesses[label] ??
        allProducts.filter((p) => matchesThicknessFilter(p, label)).length,
    }));
  }, [allProducts, facetCounts]);

  const availablePatterns = useMemo(() => {
    return getCatalogPatternOptions(allProducts).map((label) => ({
      label,
      count:
        facetCounts?.veining[label] ??
        allProducts.filter((p) => matchesVeiningFilter(p, label)).length,
    }));
  }, [allProducts, facetCounts]);

  const backlitCount = useMemo(() => {
    return (
      facetCounts?.availability[BACKLIT_READY_LABEL] ??
      allProducts.filter((p) => matchesAvailabilityFilter(p, BACKLIT_READY_LABEL)).length
    );
  }, [allProducts, facetCounts]);

  const content = (
    <div className="space-y-3.5">
      {/* 1. Application Multi-Selector (Top of Side Filter) */}
      <div className="pb-3.5 border-b border-gold/25">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-gold-dark" />
            <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold">
              Application
            </h3>
          </div>
          {filterState.applications.length > 0 && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filterState, applications: [] })}
              className="text-[10px] font-montserrat text-gold-dark hover:text-maroon-deep underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-0.5">
          {APPLICATION_OPTIONS.map((app) => {
            const count =
              facetCounts?.applications[app] ??
              allProducts.filter((p) => matchesApplicationFilter(p, app)).length;
            return (
              <SideTickItem
                key={app}
                checked={filterState.applications.includes(app)}
                onClick={() => toggleSideFilter("applications", app)}
                label={app}
                count={count}
              />
            );
          })}
        </div>
      </div>

      {/* 2. Finish Multi-Selector */}
      <div className="pb-3.5 border-b border-gold/25">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-gold-dark" />
            <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold">
              Finish
            </h3>
          </div>
          {filterState.finishes.length > 0 && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filterState, finishes: [] })}
              className="text-[10px] font-montserrat text-gold-dark hover:text-maroon-deep underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-0.5">
          {availableFinishes.map(({ label: fin, count }) => (
            <SideTickItem
              key={fin}
              checked={filterState.finishes.includes(fin)}
              onClick={() => toggleSideFilter("finishes", fin)}
              label={fin}
              count={count}
            />
          ))}
        </div>
      </div>

      {/* 3. Origin Multi-Selector */}
      <div className="pb-3.5 border-b border-gold/25">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-gold-dark" />
            <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold">
              Origin
            </h3>
          </div>
          {filterState.origin.length > 0 && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filterState, origin: [] })}
              className="text-[10px] font-montserrat text-gold-dark hover:text-maroon-deep underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-0.5">
          {availableOrigins.map(({ label: country, count }) => (
            <SideTickItem
              key={country}
              checked={filterState.origin.includes(country)}
              onClick={() => toggleSideFilter("origin", country)}
              label={country}
              count={count}
            />
          ))}
        </div>
      </div>

      {/* 4. Thickness Multi-Selector */}
      <div className="pb-3.5 border-b border-gold/25">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Ruler className="w-3.5 h-3.5 text-gold-dark" />
            <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold">
              Thickness
            </h3>
          </div>
          {filterState.thicknesses.length > 0 && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filterState, thicknesses: [] })}
              className="text-[10px] font-montserrat text-gold-dark hover:text-maroon-deep underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-0.5">
          {availableThicknesses.map(({ label: thk, count }) => (
            <SideTickItem
              key={thk}
              checked={filterState.thicknesses.includes(thk)}
              onClick={() => toggleSideFilter("thicknesses", thk)}
              label={thk}
              count={count}
            />
          ))}
        </div>
      </div>

      {/* 5. Pattern Multi-Selector */}
      <div className="pb-3.5 border-b border-gold/25">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-gold-dark" />
            <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold">
              Pattern
            </h3>
          </div>
          {filterState.veining.length > 0 && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filterState, veining: [] })}
              className="text-[10px] font-montserrat text-gold-dark hover:text-maroon-deep underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-0.5">
          {availablePatterns.map(({ label: pat, count }) => (
            <SideTickItem
              key={pat}
              checked={filterState.veining.includes(pat)}
              onClick={() => toggleSideFilter("veining", pat)}
              label={pat}
              count={count}
            />
          ))}
        </div>
      </div>

      {/* 6. Lighting / Backlit Filter */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 text-gold-dark" />
            <h3 className="font-montserrat text-[11px] uppercase tracking-[0.18em] text-maroon-deep font-bold">
              Lighting
            </h3>
          </div>
          {filterState.availability.length > 0 && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filterState, availability: [] })}
              className="text-[10px] font-montserrat text-gold-dark hover:text-maroon-deep underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-0.5">
          <SideTickItem
            checked={filterState.availability.includes(BACKLIT_READY_LABEL)}
            onClick={() => toggleSideFilter("availability", BACKLIT_READY_LABEL)}
            label={BACKLIT_READY_LABEL}
            count={backlitCount}
          />
        </div>
      </div>
    </div>
  );

  return (
    <aside className="w-full lg:w-[270px] xl:w-[290px] shrink-0">
      {/* Tablet Bottom Sheet Trigger & Drawer (768px–1023px; < 768px uses unified sheet in TopLFilterBar) */}
      <div className="hidden md:block lg:hidden mb-4">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="w-full min-h-[44px] flex items-center justify-between px-4 py-3 bg-white border border-[#DDB62B]/50 rounded-2xl text-xs font-montserrat uppercase tracking-wider font-semibold text-maroon-deep shadow-xs cursor-pointer active:scale-[0.99] transition-transform"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-gold-dark" />
            <span>Refine Filters</span>
            {sideActiveCount > 0 && (
              <span className="bg-maroon-deep text-gold px-2 py-0.5 rounded-full text-[10px] font-bold">
                {sideActiveCount}
              </span>
            )}
          </span>
          <ChevronDown className="w-4 h-4 text-gold-dark" />
        </button>

        {mounted &&
          createPortal(
            <AnimatePresence>
              {mobileOpen && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998] lg:hidden"
                  />
                  <motion.div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Refine stone filters"
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    data-lenis-prevent="true"
                    className="fixed inset-x-0 bottom-0 z-[9999] max-h-[85dvh] rounded-t-3xl bg-white border-t-2 border-[#DDB62B]/60 shadow-2xl flex flex-col overflow-hidden lg:hidden"
                  >
                    {/* Grab Handle & Sheet Header */}
                    <div className="pt-3 pb-3 px-5 border-b border-[#DDB62B]/25 shrink-0 bg-white">
                      <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mb-3" />
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <SlidersHorizontal className="w-4 h-4 text-gold-dark" />
                          <h2 className="font-marcellus text-lg text-maroon-deep">
                            Refine Specifications
                          </h2>
                          {sideActiveCount > 0 && (
                            <span className="bg-maroon-deep text-gold px-2 py-0.5 rounded-full text-[10px] font-bold">
                              {sideActiveCount}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setMobileOpen(false)}
                          aria-label="Close filters"
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-stone-100 text-maroon-deep cursor-pointer"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    {/* Scrollable Body */}
                    <div className="flex-1 overflow-y-auto overscroll-contain p-5 luxury-scrollbar">
                      {content}
                    </div>

                    {/* Sticky Footer Action */}
                    <div
                      className="p-4 border-t border-[#DDB62B]/25 bg-[#FAF7F2] shrink-0"
                      style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
                    >
                      <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        className="w-full min-h-[46px] bg-maroon-deep text-ivory border border-gold rounded-full font-montserrat text-xs uppercase tracking-[0.18em] font-semibold active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        Show Results
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>,
            document.body
          )}
      </div>

      {/* Desktop Sticky Vertical Arm of the L-Shape */}
      <div className="hidden lg:block sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto luxury-scrollbar bg-white border border-gold/45 rounded-3xl p-4 sm:p-5 shadow-[0_12px_36px_rgba(48,12,22,0.06)]">
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-gold/25">
          <span className="font-raleway text-[10px] uppercase tracking-[0.22em] text-maroon font-bold">
            Refine Specifications
          </span>
          {sideActiveCount > 0 && (
            <span className="text-[10px] font-mono bg-maroon-deep text-gold px-2 py-0.5 rounded-full font-bold">
              {sideActiveCount}
            </span>
          )}
        </div>
        {content}
      </div>
    </aside>
  );
}
