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
} from "lucide-react";
import { StoneProduct } from "@/lib/types";
import { CATEGORY_TYPES_MAP } from "@/data/categoryTypes";
import {
  matchesApplicationFilter,
  matchesCategoryFilter,
  matchesColorFilter,
  matchesSubCategoryFilter,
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

const KNOWN_ORIGIN_COUNTRIES = [
  "Italy",
  "Greece",
  "Brazil",
  "India",
  "Spain",
  "Turkey",
  "South Africa",
  "Portugal",
  "Iran",
  "Egypt",
  "China",
  "Morocco",
  "Norway",
  "Madagascar",
];

function extractOriginLabel(rawOrigin: string): string {
  const trimmed = rawOrigin.trim();
  for (const country of KNOWN_ORIGIN_COUNTRIES) {
    if (trimmed.toLowerCase().includes(country.toLowerCase())) {
      return country;
    }
  }
  const parts = trimmed.split(",");
  if (parts.length > 1) {
    return parts[parts.length - 1].trim();
  }
  return trimmed;
}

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
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onClick}
      className={`group w-full min-h-[44px] lg:min-h-0 flex items-center justify-between py-2 lg:py-1.5 px-2.5 rounded-lg text-left text-sm lg:text-xs font-montserrat transition-all cursor-pointer ${
        checked
          ? "bg-gold/15 text-maroon-deep font-semibold border border-gold/40"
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
              : "bg-stone-100 text-stone-500 group-hover:bg-gold/20 group-hover:text-maroon-deep"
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

  // Sub-categories from CATEGORY_TYPES_MAP for selected categories
  const visibleSubCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: { name: string; count: number }[] = [];
    activeCategoriesForSubs.forEach((cat) => {
      (CATEGORY_TYPES_MAP[cat] || []).forEach((sub) => {
        if (!seen.has(sub)) {
          seen.add(sub);
          const count = allProducts.filter((p) => matchesSubCategoryFilter(p, sub)).length;
          list.push({ name: sub, count });
        }
      });
    });
    return list;
  }, [activeCategoriesForSubs, allProducts]);

  // All marble & stone colors + automatically discover any new colorFamily added to products
  const dynamicColorOptions = useMemo(() => {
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
  }, [allProducts]);

  const colorCounts = useMemo(() => {
    const map = new Map<string, number>();
    dynamicColorOptions.forEach((opt) => {
      const count = allProducts.filter((p) => matchesColorFilter(p, opt.name)).length;
      map.set(opt.name, count);
    });
    return map;
  }, [dynamicColorOptions, allProducts]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    PRIMARY_PRODUCTS.forEach((prod) => {
      const count = allProducts.filter((p) => matchesCategoryFilter(p, prod.id)).length;
      map.set(prod.id, count);
    });
    return map;
  }, [allProducts]);

  return (
    <div className="bg-white border border-gold/50 rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_10px_32px_rgba(48,12,22,0.07)] relative z-40">
      {/* ROW 1: Single-Line Horizontal Scrollable Color Palette */}
      <div className="pb-2 border-b border-gold/20 flex items-center gap-2.5">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-montserrat uppercase tracking-[0.18em] text-gold-dark font-bold">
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
                  : "bg-stone-200/70 text-stone-500"
              }`}
            >
              {allProducts.length}
            </span>
          </button>

          {dynamicColorOptions.map((swatch) => {
            const selected = filterState.colorFamily.includes(swatch.name);
            const count = colorCounts.get(swatch.name) ?? 0;
            return (
              <button
                key={swatch.name}
                type="button"
                onClick={() => toggleArrayFilter("colorFamily", swatch.name)}
                title={swatch.label}
                className={`group inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border text-[11px] font-montserrat leading-none shrink-0 transition-all cursor-pointer ${
                  selected
                    ? "bg-maroon-deep text-ivory border-gold shadow-xs font-semibold"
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
                    selected ? "bg-gold/20 text-gold font-bold" : "bg-stone-200/70 text-stone-500"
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
          <span className="text-[10px] font-montserrat uppercase tracking-[0.18em] text-gold-dark font-bold">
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
                  : "bg-stone-200/70 text-stone-500"
              }`}
            >
              {allProducts.length}
            </span>
          </button>

          {PRIMARY_PRODUCTS.map((prod) => {
            const selected = filterState.category.includes(prod.id);
            const count = categoryCounts.get(prod.id) ?? 0;
            return (
              <button
                key={prod.id}
                type="button"
                onClick={() => handleCategoryToggle(prod.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-montserrat font-semibold border shrink-0 transition-all cursor-pointer ${
                  selected
                    ? "bg-maroon-deep text-ivory border-gold shadow-xs"
                    : "bg-[#FAF7F2] text-stone-700 border-gold/35 hover:border-gold hover:text-maroon-deep"
                }`}
              >
                <span>{prod.shortName}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                    selected ? "bg-gold/20 text-gold font-bold" : "bg-stone-200/70 text-stone-500"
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
          <span className="text-[10px] font-montserrat uppercase tracking-[0.18em] text-gold-dark font-bold">
            Type
          </span>
        </div>

        <div className="flex-1 min-w-0 flex flex-nowrap overflow-x-auto scrollbar-hide snap-x sm:flex-wrap items-center gap-1.5 py-0.5">
          {visibleSubCategories.map(({ name: sub, count }) => {
            const selected = filterState.subCategory.includes(sub);
            return (
              <button
                key={sub}
                type="button"
                onClick={() => toggleArrayFilter("subCategory", sub)}
                className={`snap-start inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-full text-[11px] font-montserrat border shrink-0 whitespace-nowrap transition-all cursor-pointer ${
                  selected
                    ? "bg-gold text-maroon-deep border-maroon-deep/30 font-bold shadow-2xs"
                    : "bg-white text-stone-700 border-gold/35 hover:border-gold hover:bg-[#FAF7F2] hover:text-maroon-deep font-medium"
                }`}
              >
                <span>{sub}</span>
                <span
                  className={`text-[10px] font-mono px-1 rounded-full ${
                    selected ? "bg-maroon-deep/15 text-maroon-deep" : "bg-stone-100 text-stone-500"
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
            className="h-9 sm:h-auto bg-[#FAF7F2] border border-[#DDB62B]/40 text-base sm:text-xs font-montserrat text-maroon py-1 px-3 rounded-full focus:outline-none focus:border-gold cursor-pointer"
          >
            <option value="featured">Sort By</option>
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
          <span className="text-[10px] font-raleway uppercase tracking-[0.2em] text-stone-500 mr-1 font-semibold">
            Active:
          </span>
          {searchQuery.trim() && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] bg-[#FAF7F2] border border-gold/40 text-maroon rounded-full">
              <span>&ldquo;{searchQuery}&rdquo;</span>
              <button onClick={() => onSearchChange("")} className="hover:text-gold cursor-pointer">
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
              <button onClick={() => onRemoveFilter("colorFamily", c)} className="hover:text-gold cursor-pointer">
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
              <button onClick={() => onRemoveFilter("category", cat)} className="hover:text-gold cursor-pointer">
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
              <button onClick={() => onRemoveFilter("subCategory", sub)} className="hover:text-maroon-deep cursor-pointer">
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
              <button onClick={() => onRemoveFilter("applications", app)} className="hover:text-gold cursor-pointer">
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
              <button onClick={() => onRemoveFilter("finishes", f)} className="hover:text-gold cursor-pointer">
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
              <button onClick={() => onRemoveFilter("origin", o)} className="hover:text-gold cursor-pointer">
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
              <button onClick={() => onRemoveFilter("veining", v)} className="hover:text-gold cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function SideLFilterRail({
  filterState,
  onFilterChange,
  allProducts,
}: {
  filterState: FilterState;
  onFilterChange: (next: FilterState) => void;
  allProducts: StoneProduct[];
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
    key: "applications" | "finishes" | "origin" | "veining",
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
    filterState.veining.length;

  // Static Applications (all architectural spaces) + Dynamic Finishes, Origins & Patterns from allProducts
  const availableFinishes = useMemo(() => {
    const counts = new Map<string, number>();
    allProducts.forEach((p) => {
      (p.finishes || []).forEach((fin) => {
        const clean = String(fin).trim();
        if (clean) counts.set(clean, (counts.get(clean) || 0) + 1);
      });
    });
    return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
  }, [allProducts]);

  const availableOrigins = useMemo(() => {
    const counts = new Map<string, number>();
    allProducts.forEach((p) => {
      if (!p.origin) return;
      const label = extractOriginLabel(p.origin);
      if (label) counts.set(label, (counts.get(label) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
  }, [allProducts]);

  const availablePatterns = useMemo(() => {
    const counts = new Map<string, number>();
    allProducts.forEach((p) => {
      const pat = (p.veining || "").trim();
      if (pat) counts.set(pat, (counts.get(pat) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
  }, [allProducts]);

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
            const count = allProducts.filter((p) => matchesApplicationFilter(p, app)).length;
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

      {/* 4. Pattern Multi-Selector */}
      <div>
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
    </div>
  );

  return (
    <aside className="w-full lg:w-[270px] xl:w-[290px] shrink-0">
      {/* Mobile Bottom Sheet Trigger & Drawer */}
      <div className="lg:hidden mb-4">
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
      <div className="hidden lg:block sticky top-24 bg-white border border-gold/45 rounded-3xl p-4 sm:p-5 shadow-[0_12px_36px_rgba(48,12,22,0.06)]">
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-gold/25">
          <span className="font-raleway text-[10px] uppercase tracking-[0.22em] text-gold-dark font-bold">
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
