"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Heart,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Check,
  X,
  ExternalLink,
  ZoomIn,
  Layers,
} from "lucide-react";
import {
  CatalogStoneExtended,
  CustomStoneAsset,
  DimensionUnit,
  StoneFinishOption,
} from "@/lib/visualizer/types";
import { formatDimensionPair, toMillimeters } from "@/lib/visualizer/units";
import {
  searchCatalogByVisualPhoto,
  VisualSearchMatch,
} from "@/lib/visualizer/cv/visualSearch";
import { trackVisualizerEvent } from "@/lib/visualizer/analytics";

interface StoneCatalogDrawerProps {
  isOpen: boolean;
  stones: CatalogStoneExtended[];
  selectedStoneSlug: string | null;
  favoriteSlugs: string[];
  recentSlugs: string[];
  customStones: CustomStoneAsset[];
  initialTab?: "collection" | "favorites" | "recent" | "visual-search" | "custom-upload";
  onClose: () => void;
  onSelectStone: (slug: string, customStoneId?: string) => void;
  onToggleFavorite: (slug: string) => void;
  onSaveCustomStone: (asset: CustomStoneAsset) => void;
}

const COLORS = [
  "White",
  "Beige",
  "Grey",
  "Black",
  "Gold-Yellow",
  "Green",
  "Blue",
  "Brown",
  "Red",
  "Multi",
];

export function StoneCatalogDrawer({
  isOpen,
  stones,
  selectedStoneSlug,
  favoriteSlugs,
  recentSlugs,
  customStones,
  initialTab = "collection",
  onClose,
  onSelectStone,
  onToggleFavorite,
  onSaveCustomStone,
}: StoneCatalogDrawerProps) {
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState("");
  const [unit, setUnit] = useState<DimensionUnit>("in");
  const [showFilters, setShowFilters] = useState(false);

  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedShades, setSelectedShades] = useState<string[]>([]);
  const [selectedVeining, setSelectedVeining] = useState<string[]>([]);
  const [selectedOrigins, setSelectedOrigins] = useState<string[]>([]);
  const [selectedApps, setSelectedApps] = useState<string[]>([]);
  const [selectedFinishes, setSelectedFinishes] = useState<string[]>([]);
  const [bookmatchOnly, setBookmatchOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"relevance" | "name-asc" | "recent">("relevance");

  // Visual Search state
  const [visualPhotoUrl, setVisualPhotoUrl] = useState<string | null>(null);
  const [visualMatches, setVisualMatches] = useState<VisualSearchMatch[]>([]);
  const [visualSearching, setVisualSearching] = useState(false);

  // Custom Stone Upload state
  const [customPreview, setCustomPreview] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [customWidthIn, setCustomWidthIn] = useState("120");
  const [customHeightIn, setCustomHeightIn] = useState("74");
  const [customThicknessMm, setCustomThicknessMm] = useState("20");
  const [customFinish, setCustomFinish] = useState<StoneFinishOption>("Polished");
  const [customBookmatch, setCustomBookmatch] = useState(false);

  // Zoom preview modal
  const [zoomStone, setZoomStone] = useState<CatalogStoneExtended | null>(null);

  const toggleArr = (arr: string[], setFn: (v: string[]) => void, val: string) => {
    setFn(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
    void trackVisualizerEvent("stone_filter_applied", { application: val });
  };

  const uniqueOrigins = useMemo(
    () => Array.from(new Set(stones.map((s) => s.origin).filter(Boolean))),
    [stones]
  );
  const uniqueCollections = useMemo(
    () => Array.from(new Set(stones.map((s) => s.subCategory || s.category).filter(Boolean))),
    [stones]
  );
  const uniqueVeining = useMemo(
    () => Array.from(new Set(stones.map((s) => s.veining).filter(Boolean))),
    [stones]
  );
  const uniqueApps = useMemo(
    () => Array.from(new Set(stones.flatMap((s) => s.applications || []))),
    [stones]
  );
  const uniqueFinishes = useMemo(
    () => Array.from(new Set(stones.flatMap((s) => s.finishes || []))),
    [stones]
  );

  const filteredStones = useMemo(() => {
    let base = stones;
    if (tab === "favorites") {
      base = stones.filter((s) => favoriteSlugs.includes(s.slug));
    } else if (tab === "recent") {
      base = recentSlugs
        .map((slug) => stones.find((s) => s.slug === slug))
        .filter((x): x is CatalogStoneExtended => Boolean(x));
    }

    const q = query.trim().toLowerCase();
    const res = base.filter((s) => {
      if (q && !`${s.name} ${s.subCategory || ""} ${s.origin} ${s.colorFamily}`.toLowerCase().includes(q)) {
        return false;
      }
      if (selectedCollections.length > 0 && !selectedCollections.includes(s.subCategory || s.category)) {
        return false;
      }
      if (selectedColors.length > 0 && !selectedColors.includes(s.colorFamily)) return false;
      if (selectedShades.length > 0 && !selectedShades.includes(s.shade)) return false;
      if (selectedVeining.length > 0 && !selectedVeining.includes(s.veining)) return false;
      if (selectedOrigins.length > 0 && !selectedOrigins.includes(s.origin)) return false;
      if (selectedApps.length > 0 && !selectedApps.some((a) => s.applications.includes(a as never))) {
        return false;
      }
      if (selectedFinishes.length > 0 && !selectedFinishes.some((f) => s.finishes.includes(f as never))) {
        return false;
      }
      if (bookmatchOnly && !s.bookmatchAvailable) return false;
      return true;
    });

    if (sortBy === "name-asc") return [...res].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === "recent") return [...res].reverse();
    if (q) {
      const rankStone = (s: CatalogStoneExtended): number => {
        const nameLower = s.name.toLowerCase();
        const slugLower = s.slug.toLowerCase();
        if (nameLower === q || slugLower === q) return 0;
        if (nameLower.startsWith(q) || slugLower.startsWith(q)) return 1;
        if (nameLower.includes(q) || slugLower.includes(q)) return 2;
        return 3;
      };
      return [...res].sort((a, b) => rankStone(a) - rankStone(b));
    }
    return res;
  }, [
    stones,
    tab,
    favoriteSlugs,
    recentSlugs,
    query,
    selectedCollections,
    selectedColors,
    selectedShades,
    selectedVeining,
    selectedOrigins,
    selectedApps,
    selectedFinishes,
    bookmatchOnly,
    sortBy,
  ]);

  const activeFilterCount =
    selectedCollections.length +
    selectedColors.length +
    selectedShades.length +
    selectedVeining.length +
    selectedOrigins.length +
    selectedApps.length +
    selectedFinishes.length +
    (bookmatchOnly ? 1 : 0);

  const clearAllFilters = () => {
    setQuery("");
    setSelectedCollections([]);
    setSelectedColors([]);
    setSelectedShades([]);
    setSelectedVeining([]);
    setSelectedOrigins([]);
    setSelectedApps([]);
    setSelectedFinishes([]);
    setBookmatchOnly(false);
  };

  const handleVisualSearchFile = async (file: File) => {
    setVisualSearching(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setVisualPhotoUrl(dataUrl);
      const matches = await searchCatalogByVisualPhoto(dataUrl, stones);
      setVisualMatches(matches.slice(0, 8));
      setVisualSearching(false);
      void trackVisualizerEvent("visual_search_completed");
    };
    reader.readAsDataURL(file);
  };

  const handleCustomFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setCustomPreview(reader.result as string);
      if (!customName) setCustomName(file.name.replace(/\.[^.]+$/, ""));
    };
    reader.readAsDataURL(file);
  };

  const submitCustomStone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPreview || !customName.trim()) return;
    const asset: CustomStoneAsset = {
      id: `custom-${Date.now()}`,
      name: `${customName.trim()} (Customer-Provided)`,
      imageDataUrl: customPreview,
      widthMm: toMillimeters(Number(customWidthIn) || 120, "in"),
      heightMm: toMillimeters(Number(customHeightIn) || 74, "in"),
      thicknessMm: Number(customThicknessMm) || 20,
      finish: customFinish,
      bookmatchPreferred: customBookmatch,
      isCustomerProvided: true,
      createdAt: new Date().toISOString(),
    };
    onSaveCustomStone(asset);
    onSelectStone(`custom:${asset.id}`, asset.id);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/65 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="INTIOSS Stone Material Catalog"
    >
      <div className="bg-[#F8F5F0] w-full max-w-4xl h-full flex flex-col border-l border-[#DEB92D]/50 shadow-2xl overflow-hidden">
        {/* Top Bar */}
        <div className="bg-[#35121E] text-white px-5 py-4 flex items-center justify-between border-b border-[#DEB92D]/40 shrink-0">
          <div>
            <span className="text-[10px] font-montserrat uppercase tracking-[0.22em] text-[#DEB92D] block">
              INTIOSS Verified Material Library ({stones.length} Stones)
            </span>
            <h2 className="font-marcellus text-lg sm:text-xl">
              Select Stone Slab Texture
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close catalog"
            className="p-1.5 text-white/80 hover:text-[#DEB92D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto bg-white border-b border-[#E3DED7] shrink-0 scrollbar-hide">
          {(
            [
              ["collection", "INTIOSS Collection"],
              ["favorites", `Favorites (${favoriteSlugs.length})`],
              ["recent", `Recently Viewed (${recentSlugs.length})`],
              ["visual-search", "AI Visual Search"],
              ["custom-upload", "Upload Your Own Stone"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-3 text-[11px] font-montserrat uppercase tracking-wider font-semibold whitespace-nowrap border-b-2 cursor-pointer ${
                tab === id
                  ? "border-[#5A1D2F] text-[#5A1D2F] bg-[#F8F5F0]/60"
                  : "border-transparent text-[#585858] hover:text-[#252525]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div data-lenis-prevent className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5">
          {(tab === "collection" || tab === "favorites" || tab === "recent") && (
            <>
              {/* Search, Filter Toggle, Sort & Unit Switcher */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-[#585858] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search stone name, color, quarry, collection..."
                    className="w-full bg-white border border-[#E3DED7] pl-9 pr-3 py-2 text-xs font-poppins text-[#252525] focus:outline-none focus:border-[#5A1D2F]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowFilters((p) => !p)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-montserrat uppercase tracking-wider border cursor-pointer ${
                    showFilters || activeFilterCount > 0
                      ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                      : "bg-white text-[#252525] border-[#E3DED7]"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}</span>
                </button>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "relevance" | "name-asc" | "recent")}
                  aria-label="Sort stones"
                  className="bg-white border border-[#E3DED7] px-3 py-2 text-xs font-montserrat text-[#252525]"
                >
                  <option value="relevance">Sort: Curated</option>
                  <option value="name-asc">Sort: Name (A–Z)</option>
                  <option value="recent">Sort: Recently Added</option>
                </select>

                <div className="flex border border-[#E3DED7] bg-white">
                  {(["mm", "cm", "in", "ft"] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnit(u)}
                      className={`px-2 py-1.5 text-[10px] font-montserrat uppercase cursor-pointer ${
                        unit === u ? "bg-[#35121E] text-[#DEB92D] font-bold" : "text-[#585858]"
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              {/* Advanced Multi-Select Filters Panel */}
              {showFilters && (
                <div className="bg-white border border-[#DEB92D]/50 p-4 space-y-4 text-xs">
                  <div className="flex items-center justify-between border-b border-[#E3DED7] pb-2">
                    <span className="font-montserrat text-[11px] uppercase tracking-wider font-semibold text-[#5A1D2F]">
                      Advanced Stone Filters · {filteredStones.length} Matching Slabs
                    </span>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-xs font-montserrat text-[#5A1D2F] underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block mb-1.5">
                        Collection
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {uniqueCollections.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => toggleArr(selectedCollections, setSelectedCollections, c)}
                            className={`px-2 py-1 text-[11px] border cursor-pointer ${
                              selectedCollections.includes(c)
                                ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                                : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block mb-1.5">
                        Color Family
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => toggleArr(selectedColors, setSelectedColors, c)}
                            className={`px-2 py-1 text-[11px] border cursor-pointer ${
                              selectedColors.includes(c)
                                ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                                : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block mb-1.5">
                        Shade &amp; Bookmatch
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(["Light", "Medium", "Dark"] as const).map((sh) => (
                          <button
                            key={sh}
                            type="button"
                            onClick={() => toggleArr(selectedShades, setSelectedShades, sh)}
                            className={`px-2 py-1 text-[11px] border cursor-pointer ${
                              selectedShades.includes(sh)
                                ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                                : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                            }`}
                          >
                            {sh}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setBookmatchOnly((b) => !b)}
                          className={`px-2 py-1 text-[11px] border cursor-pointer ${
                            bookmatchOnly
                              ? "bg-[#DEB92D] text-[#35121E] font-semibold border-[#35121E]"
                              : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                          }`}
                        >
                          Bookmatch Ready
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block mb-1.5">
                        Origin
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {uniqueOrigins.map((o) => (
                          <button
                            key={o}
                            type="button"
                            onClick={() => toggleArr(selectedOrigins, setSelectedOrigins, o)}
                            className={`px-2 py-1 text-[11px] border cursor-pointer ${
                              selectedOrigins.includes(o)
                                ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                                : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                            }`}
                          >
                            {o}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block mb-1.5">
                        Veining &amp; Pattern
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {uniqueVeining.map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => toggleArr(selectedVeining, setSelectedVeining, v)}
                            className={`px-2 py-1 text-[11px] border cursor-pointer ${
                              selectedVeining.includes(v)
                                ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                                : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block mb-1.5">
                        Application &amp; Finish
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {uniqueApps.slice(0, 5).map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => toggleArr(selectedApps, setSelectedApps, a)}
                            className={`px-2 py-1 text-[11px] border cursor-pointer ${
                              selectedApps.includes(a)
                                ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                                : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                            }`}
                          >
                            {a}
                          </button>
                        ))}
                        {uniqueFinishes.slice(0, 4).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => toggleArr(selectedFinishes, setSelectedFinishes, f)}
                            className={`px-2 py-1 text-[11px] border cursor-pointer ${
                              selectedFinishes.includes(f)
                                ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                                : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Results Grid */}
              {filteredStones.length === 0 ? (
                <div className="bg-white border border-[#E3DED7] p-10 text-center space-y-3">
                  <p className="font-marcellus text-lg text-[#252525]">
                    {tab === "favorites"
                      ? "No favorited stones yet."
                      : "No stones match the selected parameters."}
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-4 py-2 text-xs font-montserrat uppercase tracking-wider bg-[#5A1D2F] text-white border border-[#DEB92D] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredStones.map((stone) => {
                    const isSelected = selectedStoneSlug === stone.slug;
                    const isFav = favoriteSlugs.includes(stone.slug);
                    return (
                      <div
                        key={stone.id}
                        className={`bg-white border transition-all flex flex-col ${
                          isSelected
                            ? "border-[#DEB92D] ring-1 ring-[#DEB92D]"
                            : "border-[#E3DED7] hover:border-[#DEB92D]/80"
                        }`}
                      >
                        <div className="relative aspect-[16/10] bg-[#140A0E] overflow-hidden group">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={stone.primaryImage}
                            alt={`${stone.name} monolithic slab`}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 right-2 flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleFavorite(stone.slug)}
                              aria-label={`Favorite ${stone.name}`}
                              className="p-1.5 bg-white/90 text-[#5A1D2F] border border-[#E3DED7] hover:border-[#DEB92D] cursor-pointer"
                            >
                              <Heart
                                className={`w-3.5 h-3.5 ${isFav ? "fill-[#5A1D2F]" : ""}`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => setZoomStone(stone)}
                              aria-label={`Inspect ${stone.name} slab`}
                              className="p-1.5 bg-white/90 text-[#252525] border border-[#E3DED7] hover:border-[#DEB92D] cursor-pointer"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {stone.bookmatchAvailable && (
                            <span className="absolute bottom-2 left-2 bg-[#35121E]/90 text-[#DEB92D] px-2 py-0.5 text-[9px] font-montserrat uppercase tracking-wider border border-[#DEB92D]/40 inline-flex items-center gap-1">
                              <Layers className="w-2.5 h-2.5" />
                              Bookmatch
                            </span>
                          )}
                        </div>

                        <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                          <div>
                            <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block">
                              {stone.subCategory || stone.category} · {stone.origin}
                            </span>
                            <h3 className="font-marcellus text-base text-[#252525] leading-snug">
                              {stone.name}
                            </h3>
                            <p className="text-[11px] font-poppins text-[#585858] mt-1">
                              {formatDimensionPair(stone.widthMm, stone.heightMm, unit)} ·{" "}
                              {stone.thicknesses.join("/")} · {stone.colorFamily}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectStone(stone.slug);
                                onClose();
                              }}
                              className={`flex-1 py-2 text-[11px] font-montserrat uppercase tracking-wider font-semibold border cursor-pointer ${
                                isSelected
                                  ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D]"
                                  : "bg-[#5A1D2F] hover:bg-[#35121E] text-white border-[#DEB92D]"
                              }`}
                            >
                              {isSelected ? (
                                <>
                                  <Check className="w-3 h-3 inline mr-1" />
                                  Applied
                                </>
                              ) : (
                                "Apply Stone"
                              )}
                            </button>
                            <Link
                              href={`/products/${stone.slug}`}
                              target="_blank"
                              aria-label={`View ${stone.name} details`}
                              className="p-2 border border-[#E3DED7] hover:border-[#DEB92D] text-[#252525]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === "visual-search" && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E3DED7] p-6 text-center space-y-3">
                <Sparkles className="w-8 h-8 text-[#5A1D2F] mx-auto" />
                <h3 className="font-marcellus text-xl text-[#252525]">
                  AI Visual Stone Similarity Search
                </h3>
                <p className="font-poppins text-xs text-[#585858] max-w-lg mx-auto">
                  Upload a close-up stone photograph. Our perceptual color &amp; Sobel vein descriptor engine compares undertone, contrast, and veining density against real INTIOSS slabs.
                </p>
                <label className="inline-block bg-[#5A1D2F] hover:bg-[#35121E] text-white px-5 py-2.5 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer">
                  <span>{visualSearching ? "Analyzing Slab Texture..." : "Upload Stone Sample Photo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleVisualSearchFile(f);
                    }}
                  />
                </label>
                <p className="text-[11px] font-poppins text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 inline-block">
                  Advisory: Visual similarity ranks photographic appearance only and does not constitute certified geological identification.
                </p>
              </div>

              {visualPhotoUrl && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white border border-[#E3DED7] p-3">
                    <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block mb-2">
                      Uploaded Reference
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={visualPhotoUrl}
                      alt="Uploaded stone query"
                      className="w-full h-44 object-cover"
                    />
                  </div>
                  <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {visualMatches.map((m) => (
                      <div key={m.stone.id} className="bg-white border border-[#E3DED7] p-3 flex gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={m.stone.primaryImage}
                          alt={m.stone.name}
                          className="w-20 h-20 object-cover shrink-0 border border-[#E3DED7]"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-montserrat font-bold text-[#5A1D2F] block">
                            {m.similarityScore}% Visual Match
                          </span>
                          <h4 className="font-marcellus text-sm text-[#252525] truncate">
                            {m.stone.name}
                          </h4>
                          <p className="text-[10px] text-[#585858] mb-2">{m.matchLabel}</p>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectStone(m.stone.slug);
                              onClose();
                            }}
                            className="px-2.5 py-1 text-[10px] font-montserrat uppercase bg-[#5A1D2F] text-white border border-[#DEB92D] cursor-pointer"
                          >
                            Apply to Space
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "custom-upload" && (
            <form onSubmit={submitCustomStone} className="bg-white border border-[#E3DED7] p-5 space-y-4">
              <div>
                <span className="text-[10px] font-montserrat uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 inline-block mb-2">
                  Customer-Provided Texture (Non-INTIOSS Inventory)
                </span>
                <h3 className="font-marcellus text-lg text-[#252525]">
                  Upload Your Own Slab Photograph
                </h3>
                <p className="text-xs font-poppins text-[#585858]">
                  Original natural veining and color are preserved strictly without synthetic alteration.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border-2 border-dashed border-[#DEB92D]/60 p-4 text-center flex flex-col items-center justify-center min-h-[200px] bg-[#F8F5F0]">
                  {customPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={customPreview}
                      alt="Custom stone slab"
                      className="max-h-48 w-auto object-contain"
                    />
                  ) : (
                    <Upload className="w-8 h-8 text-[#5A1D2F] mb-2" />
                  )}
                  <label className="mt-3 px-4 py-2 text-xs font-montserrat uppercase tracking-wider bg-[#35121E] text-[#DEB92D] cursor-pointer">
                    <span>{customPreview ? "Replace Slab Photo" : "Select Slab Photo"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleCustomFile(f);
                      }}
                    />
                  </label>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="font-montserrat uppercase text-[10px] text-[#585858] block mb-1">
                      Material Label *
                    </label>
                    <input
                      type="text"
                      required
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g. Client Site Quarry Lot 04"
                      className="w-full border border-[#E3DED7] px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="font-montserrat uppercase text-[10px] text-[#585858] block mb-1">
                        Width (in)
                      </label>
                      <input
                        type="number"
                        value={customWidthIn}
                        onChange={(e) => setCustomWidthIn(e.target.value)}
                        className="w-full border border-[#E3DED7] px-2.5 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-montserrat uppercase text-[10px] text-[#585858] block mb-1">
                        Height (in)
                      </label>
                      <input
                        type="number"
                        value={customHeightIn}
                        onChange={(e) => setCustomHeightIn(e.target.value)}
                        className="w-full border border-[#E3DED7] px-2.5 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-montserrat uppercase text-[10px] text-[#585858] block mb-1">
                        Thick (mm)
                      </label>
                      <input
                        type="number"
                        value={customThicknessMm}
                        onChange={(e) => setCustomThicknessMm(e.target.value)}
                        className="w-full border border-[#E3DED7] px-2.5 py-2"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-montserrat uppercase text-[10px] text-[#585858] block mb-1">
                        Finish
                      </label>
                      <select
                        value={customFinish}
                        onChange={(e) => setCustomFinish(e.target.value as StoneFinishOption)}
                        className="w-full border border-[#E3DED7] px-2.5 py-2"
                      >
                        <option value="Polished">Polished</option>
                        <option value="Honed">Honed</option>
                        <option value="Leathered">Leathered</option>
                        <option value="Matte">Matte</option>
                        <option value="Brushed">Brushed</option>
                      </select>
                    </div>
                    <div className="flex items-end pb-1.5">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={customBookmatch}
                          onChange={(e) => setCustomBookmatch(e.target.checked)}
                        />
                        <span className="font-montserrat text-[11px]">Enable Bookmatch</span>
                      </label>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={!customPreview || !customName.trim()}
                    className="w-full bg-[#5A1D2F] hover:bg-[#35121E] disabled:opacity-50 text-white py-2.5 font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer"
                  >
                    Save &amp; Apply Customer Stone
                  </button>
                </div>
              </div>

              {customStones.length > 0 && (
                <div className="pt-4 border-t border-[#E3DED7]">
                  <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block mb-2">
                    Saved Customer Materials
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {customStones.map((cs) => (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() => {
                          onSelectStone(`custom:${cs.id}`, cs.id);
                          onClose();
                        }}
                        className="border border-[#E3DED7] hover:border-[#DEB92D] p-2 text-left bg-[#F8F5F0] cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={cs.imageDataUrl}
                          alt={cs.name}
                          className="w-full h-20 object-cover mb-1.5"
                        />
                        <span className="text-[11px] font-montserrat font-semibold block truncate text-[#252525]">
                          {cs.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          )}
        </div>
      </div>

      {/* High-Res Slab Zoom Modal */}
      {zoomStone && (
        <div
          className="fixed inset-0 z-[96] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setZoomStone(null)}
        >
          <div
            className="bg-[#35121E] border border-[#DEB92D] max-w-4xl w-full p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white mb-3">
              <div>
                <h3 className="font-marcellus text-lg">{zoomStone.name}</h3>
                <p className="text-xs text-[#DEB92D]">
                  {zoomStone.specs.dimensions} · {zoomStone.origin}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomStone(null)}
                className="text-white hover:text-[#DEB92D] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={zoomStone.primaryImage}
              alt={zoomStone.name}
              className="w-full max-h-[70vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
