"use client";

import React, { useEffect, useMemo, useRef, useState, Suspense } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { PRODUCTS } from "@/data/products";
import { getProductWhatsAppUrl } from "@/lib/config";
import { BookmatchConfig, BookmatchMode } from "@/lib/visualizer/types";
import { BOOKMATCH_VARIANTS, createBookmatchTileCanvas } from "@/lib/visualizer/cv/bookmatch";
import {
  MessageSquare,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  Download,
  Search,
  X,
  Check,
} from "lucide-react";

const BOOKMATCH_STONES = PRODUCTS;

const MATERIAL_FILTERS = ["All", "Marble", "Quartzite", "Travertine"] as const;
type MaterialFilter = (typeof MATERIAL_FILTERS)[number];

const FOUR_SLAB_MODES: { id: BookmatchMode; label: string }[] = [
  { id: "4-slab-butterfly", label: "Butterfly 4-Way" },
  { id: "4-slab-reverse-butterfly", label: "Reverse Butterfly" },
  { id: "4-slab-diamond", label: "Diamond Quad" },
  { id: "4-slab-cross-book", label: "Cross-Book" },
  { id: "4-slab-open-book", label: "Open-Book 4-Way" },
];

const DEFAULT_BOOKMATCH_CONFIG: BookmatchConfig = {
  enabled: true,
  mode: "4-slab-butterfly",
  variantId: "standard-lr",
  flipHorizontal: false,
  flipVertical: false,
  rotationDeg: 0,
  slabOrder: [0, 1, 2, 3],
  seamAlignment: 0,
};

function matchesMaterial(subCategory: string | undefined, filter: MaterialFilter): boolean {
  if (filter === "All") return true;
  const sub = (subCategory || "").toLowerCase();
  if (filter === "Quartzite") return sub.includes("quartz");
  return sub === filter.toLowerCase();
}

function BookMatchContent() {
  const searchParams = useSearchParams();
  const stoneSlug = searchParams.get("stone");

  const initialStone =
    BOOKMATCH_STONES.find((s) => s.slug === stoneSlug) || BOOKMATCH_STONES[0];

  const [selectedStone, setSelectedStone] = useState(initialStone);
  const [stoneQuery, setStoneQuery] = useState("");
  const [materialFilter, setMaterialFilter] = useState<MaterialFilter>("All");
  const [config, setConfig] = useState<BookmatchConfig>(DEFAULT_BOOKMATCH_CONFIG);
  const [isRendering, setIsRendering] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (stoneSlug) {
      const stoneFromUrl = BOOKMATCH_STONES.find((s) => s.slug === stoneSlug);
      if (stoneFromUrl && stoneFromUrl.id !== selectedStone?.id) {
        setSelectedStone(stoneFromUrl);
      }
    }
  }, [stoneSlug, selectedStone?.id]);

  const filteredStones = useMemo(() => {
    const q = stoneQuery.trim().toLowerCase();
    return BOOKMATCH_STONES.filter((s) => {
      if (!matchesMaterial(s.subCategory, materialFilter)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.colorFamily.toLowerCase().includes(q) ||
        (s.colorDisplay || "").toLowerCase().includes(q) ||
        (s.subCategory || "").toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [stoneQuery, materialFilter]);

  // Render pure-slab bookmatch preview using the AI Visualizer CV bookmatch engine
  useEffect(() => {
    if (!selectedStone?.primaryImage) return;
    let cancelled = false;
    setIsRendering(true);

    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      const preview = createBookmatchTileCanvas(img, config, 1280);
      const dst = canvasRef.current;
      if (dst) {
        dst.width = 1280;
        dst.height = 800;
        dst.getContext("2d")?.drawImage(preview, 0, 0, 1280, 800);
      }
      setIsRendering(false);
    };
    img.onerror = () => {
      if (!cancelled) setIsRendering(false);
    };
    img.src = selectedStone.primaryImage;

    return () => {
      cancelled = true;
    };
  }, [selectedStone?.primaryImage, config]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedStone) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `intioss-bookmatch-${selectedStone.slug}-${config.mode}.png`;
    a.click();
  };

  if (!selectedStone) return null;

  const isFourSlab = config.mode.startsWith("4-slab");
  const activeVariantMeta = BOOKMATCH_VARIANTS.find((v) => v.id === config.variantId);
  const activeModeLabel = isFourSlab
    ? FOUR_SLAB_MODES.find((m) => m.id === config.mode)?.label || config.mode
    : `${config.mode === "2-slab-v" ? "2-Slab Vertical" : "2-Slab Horizontal"} · ${
        activeVariantMeta?.label || "Classic Open Book"
      }`;

  return (
    <div className="min-h-screen bg-ivory text-maroon pt-20 md:pt-28 pb-28 md:pb-32 relative overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10">
          <span className="font-raleway font-semibold text-xs sm:text-sm uppercase tracking-[0.3em] text-maroon mb-3 block">
            Digital Dry-Lay Studio
          </span>
          <h1 className="font-marcellus text-3xl sm:text-5xl text-maroon">
            Interactive Book Match Simulator
          </h1>
          <p className="font-poppins text-xs sm:text-sm text-stone-700 mt-4 leading-relaxed max-w-2xl mx-auto">
            Select any surface from the side grid to preview 2-slab and 4-slab mirrored veining layouts, including Butterfly, Reverse Butterfly, Diamond Quad, Cross-Book, and Open-Book 4-Way.
          </p>
        </div>

        {/* Main Studio Shell: no overflow-hidden so position:sticky works cleanly on both desktop and mobile */}
        <div className="bg-white border border-gold/40 shadow-xl flex flex-col lg:grid lg:grid-cols-12 lg:items-start">
          {/* Pinned Book Match Controls + Live Preview (stays fixed while scrolling marble selection on BOTH mobile & desktop) */}
          <div className="order-1 max-lg:portrait:sticky max-lg:portrait:top-[60px] max-lg:portrait:z-30 lg:order-2 lg:col-span-8 lg:sticky lg:top-[84px] lg:self-start bg-[#F8F5F0] shadow-sm lg:shadow-none">
            {/* Compact Book Match Controls Bar */}
            <div
              data-bookmatch-controls
              className="bg-white border-b border-[#E3DED7] p-3 sm:p-4 space-y-2.5"
            >
              <div className="flex flex-col md:flex-row md:items-end gap-2.5 md:gap-4">
                {/* 2-Slab vs 4-Slab Mode Switch */}
                <div className="shrink-0">
                  <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-1.5">
                    Arrangement
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 w-full md:w-[196px]">
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          enabled: true,
                          mode: config.mode === "2-slab-v" ? "2-slab-v" : "2-slab-h",
                        })
                      }
                      className={`min-h-[40px] lg:min-h-[38px] py-1.5 px-2.5 text-[11px] font-montserrat uppercase font-semibold border cursor-pointer transition-colors whitespace-nowrap ${
                        !isFourSlab
                          ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                          : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7] hover:border-[#DEB92D]"
                      }`}
                    >
                      Two Slabs
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          enabled: true,
                          mode: isFourSlab ? config.mode : "4-slab-butterfly",
                        })
                      }
                      className={`min-h-[40px] lg:min-h-[38px] py-1.5 px-2.5 text-[11px] font-montserrat uppercase font-semibold border cursor-pointer transition-colors whitespace-nowrap ${
                        isFourSlab
                          ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                          : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7] hover:border-[#DEB92D]"
                      }`}
                    >
                      Four Slabs
                    </button>
                  </div>
                </div>

                {/* Orientation / 4-Slab Modes */}
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-1.5">
                    {isFourSlab ? "Four-Slab Symmetry Pattern" : "Two-Slab Orientation"}
                  </span>
                  {!isFourSlab ? (
                    <div className="grid grid-cols-2 gap-1.5 md:max-w-xs">
                      <button
                        type="button"
                        onClick={() => setConfig({ ...config, enabled: true, mode: "2-slab-h" })}
                        className={`min-h-[40px] lg:min-h-[38px] py-1.5 px-2.5 text-[11px] font-montserrat border cursor-pointer transition-colors ${
                          config.mode === "2-slab-h"
                            ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D] font-semibold"
                            : "bg-[#F8F5F0] border-[#E3DED7] text-[#252525] hover:border-[#DEB92D]"
                        }`}
                      >
                        Horizontal L | R
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfig({ ...config, enabled: true, mode: "2-slab-v" })}
                        className={`min-h-[40px] lg:min-h-[38px] py-1.5 px-2.5 text-[11px] font-montserrat border cursor-pointer transition-colors ${
                          config.mode === "2-slab-v"
                            ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D] font-semibold"
                            : "bg-[#F8F5F0] border-[#E3DED7] text-[#252525] hover:border-[#DEB92D]"
                        }`}
                      >
                        Vertical T / B
                      </button>
                    </div>
                  ) : (
                    <div className="flex overflow-x-auto scrollbar-hide gap-1.5 sm:grid sm:grid-cols-3 xl:grid-cols-5 sm:overflow-visible">
                      {FOUR_SLAB_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          data-four-slab-mode={m.id}
                          aria-pressed={config.mode === m.id}
                          onClick={() => setConfig({ ...config, enabled: true, mode: m.id })}
                          className={`shrink-0 sm:shrink min-h-[40px] lg:min-h-[38px] px-2.5 py-1.5 text-[11px] font-montserrat border cursor-pointer transition-colors whitespace-nowrap ${
                            config.mode === m.id
                              ? "bg-[#5A1D2F] text-white border-[#DEB92D] font-semibold"
                              : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7] hover:border-[#DEB92D]"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Row */}
              <div className="pt-2 border-t border-[#E3DED7] flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setConfig({ ...config, enabled: true, flipHorizontal: !config.flipHorizontal })
                  }
                  aria-pressed={config.flipHorizontal}
                  className={`min-h-[38px] px-3 py-1.5 inline-flex items-center justify-center gap-1.5 border text-[11px] font-montserrat cursor-pointer transition-colors ${
                    config.flipHorizontal
                      ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D]"
                      : "bg-white border-[#E3DED7] hover:border-[#DEB92D] text-[#252525]"
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Flip H</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfig({ ...config, enabled: true, flipVertical: !config.flipVertical })
                  }
                  aria-pressed={config.flipVertical}
                  className={`min-h-[38px] px-3 py-1.5 inline-flex items-center justify-center gap-1.5 border text-[11px] font-montserrat cursor-pointer transition-colors ${
                    config.flipVertical
                      ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D]"
                      : "bg-white border-[#E3DED7] hover:border-[#DEB92D] text-[#252525]"
                  }`}
                >
                  <FlipVertical className="w-3.5 h-3.5" />
                  <span>Flip V</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfig(DEFAULT_BOOKMATCH_CONFIG)}
                  className="min-h-[38px] px-3 py-1.5 inline-flex items-center justify-center gap-1.5 text-[11px] font-montserrat border border-[#E3DED7] bg-white text-stone-700 hover:text-maroon hover:border-maroon cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="min-h-[38px] ml-auto px-3.5 sm:px-4 py-1.5 text-[11px] font-montserrat uppercase font-semibold border border-[#DEB92D] bg-[#35121E] text-white hover:bg-[#5A1D2F] cursor-pointer flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[#DEB92D] shrink-0" />
                  <span className="hidden sm:inline">Download Dry-Lay PNG</span>
                  <span className="sm:hidden">PNG</span>
                </button>
              </div>
            </div>

            {/* Live Canvas Preview */}
            <div className="p-2.5 sm:p-4">
              <div className="relative bg-[#140A0E] border-2 border-[#DEB92D] p-1 shadow-xl">
                <canvas
                  ref={canvasRef}
                  className="w-full h-auto max-h-[26vh] sm:max-h-[34vh] lg:max-h-[calc(100dvh-345px)] object-contain block mx-auto"
                />
                <div className="hidden sm:block absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate bg-[#300C16]/90 text-ivory text-[10px] font-montserrat uppercase tracking-widest px-3 py-1.5 border border-[#DDB62B]/50 backdrop-blur-sm">
                  {selectedStone.name} · {activeModeLabel}
                  {isRendering ? " · Rendering..." : ""}
                </div>
                <div className="sm:hidden bg-[#300C16] text-ivory text-[10px] font-montserrat uppercase tracking-[0.12em] px-2.5 py-1 border-t border-[#DDB62B]/40 leading-snug truncate">
                  {selectedStone.name} · {activeModeLabel}
                  {isRendering ? " · Rendering..." : ""}
                </div>
              </div>
            </div>

            {/* Desktop 16 Presets Strip + Notice (kept inside sticky right panel) */}
            <div className="hidden lg:block px-4 pb-4 space-y-2.5">
              <div>
                <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-1.5">
                  {BOOKMATCH_VARIANTS.length} Geometrically Distinct 2-Slab Presets
                </span>
                <div className="flex overflow-x-auto scrollbar-hide snap-x gap-2 pb-1">
                  {BOOKMATCH_VARIANTS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          enabled: true,
                          mode: "2-slab-h",
                          variantId: v.id,
                        })
                      }
                      className={`snap-start shrink-0 min-h-[42px] px-3 py-1.5 text-left border text-[11px] font-montserrat cursor-pointer transition-colors ${
                        config.variantId === v.id && !isFourSlab
                          ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D] font-semibold"
                          : "bg-white text-[#252525] border-[#E3DED7] hover:border-[#DEB92D]"
                      }`}
                    >
                      <div className="whitespace-nowrap">{v.label}</div>
                      <div className="text-[9px] opacity-75 whitespace-nowrap">{v.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[10px] font-poppins text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-2 leading-relaxed">
                Simulated Bookmatch Notice: Mirrors the selected primary slab mathematically after removing stockyard framing. Actual consecutive quarry slabs should be verified via live dry-lay inspection at our studio before confirming.
              </p>
            </div>
          </div>

          {/* Left Marble / Stone Selection Sidebar (scrolls independently on desktop; naturally flows under pinned preview on mobile) */}
          <aside
            aria-label="Product selection grid"
            className="order-2 lg:order-1 lg:col-span-4 bg-white border-t lg:border-t-0 lg:border-r border-[#E3DED7] lg:sticky lg:top-[84px] lg:h-[calc(100dvh-100px)] lg:flex lg:flex-col"
          >
            {/* Fixed Filter Header inside Sidebar */}
            <div className="shrink-0 p-4 border-b border-[#E3DED7] space-y-3 bg-white">
              <div className="flex items-center justify-between gap-2">
                <span className="font-montserrat text-xs uppercase tracking-wider text-maroon font-semibold">
                  Select Stone ({filteredStones.length} / {BOOKMATCH_STONES.length})
                </span>
                {(stoneQuery || materialFilter !== "All") && (
                  <button
                    type="button"
                    onClick={() => {
                      setStoneQuery("");
                      setMaterialFilter("All");
                    }}
                    className="text-[10px] font-montserrat uppercase tracking-wider text-stone-600 hover:text-maroon underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={stoneQuery}
                  onChange={(e) => setStoneQuery(e.target.value)}
                  placeholder="Search stone, colour, or type..."
                  aria-label="Search stones for book match"
                  className="w-full min-h-[44px] pl-9 pr-10 py-2 text-base sm:text-xs font-poppins bg-ivory border border-[#DDB62B]/40 focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/25 text-maroon"
                />
                {stoneQuery && (
                  <button
                    type="button"
                    onClick={() => setStoneQuery("")}
                    aria-label="Clear stone search"
                    className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-stone-500 hover:text-maroon cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Material Filter Pills */}
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter stones by type">
                {MATERIAL_FILTERS.map((filter) => {
                  const active = materialFilter === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setMaterialFilter(filter)}
                      aria-pressed={active}
                      className={`min-h-[44px] sm:min-h-[34px] px-3 py-1 text-[11px] font-montserrat uppercase tracking-wider border transition-colors cursor-pointer ${
                        active
                          ? "bg-maroon-deep text-ivory border-maroon-deep font-semibold"
                          : "bg-ivory text-stone-700 border-[#DDB62B]/35 hover:border-maroon hover:text-maroon"
                      }`}
                    >
                      {filter}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Independently Scrollable Marble Photo Grid */}
            <div
              data-stone-grid-scroll
              data-lenis-prevent="true"
              onWheel={(e) => e.stopPropagation()}
              className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 auto-rows-max items-start content-start gap-2.5 lg:flex-1 lg:min-h-0 lg:overflow-y-auto overscroll-contain luxury-scrollbar"
            >
              {filteredStones.length === 0 ? (
                <div className="col-span-full py-10 px-4 text-center bg-ivory border border-[#E3DED7]">
                  <p className="font-poppins text-xs text-stone-600">
                    No stones match &ldquo;{stoneQuery}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStoneQuery("");
                      setMaterialFilter("All");
                    }}
                    className="mt-3 min-h-[44px] px-4 py-2 text-[11px] font-montserrat uppercase tracking-wider bg-white border border-[#DDB62B]/50 text-maroon hover:border-maroon cursor-pointer"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                filteredStones.map((stone) => {
                  const isSelected = selectedStone.id === stone.id;
                  return (
                    <button
                      key={stone.id}
                      type="button"
                      data-bookmatch-stone={stone.slug}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedStone(stone)}
                      className={`group text-left border transition-all overflow-hidden flex flex-col w-full h-full cursor-pointer active:scale-[0.98] ${
                        isSelected
                          ? "border-maroon-deep ring-1 ring-gold bg-gold/10 shadow-sm"
                          : "border-[#E3DED7] bg-ivory/60 hover:border-gold hover:bg-white"
                      }`}
                    >
                      <div className="relative w-full h-24 sm:h-28 shrink-0 bg-stone-100 overflow-hidden">
                        <Image
                          src={stone.primaryImage}
                          alt={stone.name}
                          width={320}
                          height={200}
                          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 28vw, 180px"
                          className="w-full h-full object-cover block group-hover:scale-105 transition-transform duration-300"
                        />
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1.5 right-1.5 w-5 h-5 bg-maroon-deep text-gold border border-gold flex items-center justify-center shadow-sm"
                          >
                            <Check className="w-3 h-3 stroke-[2.5]" />
                          </span>
                        )}
                      </div>
                      <div className="p-2 flex flex-col gap-0.5 flex-1">
                        <span className="font-marcellus text-xs text-maroon leading-snug line-clamp-2">
                          {stone.name}
                        </span>
                        <span className="font-montserrat text-[9px] uppercase tracking-wider text-stone-600">
                          {stone.subCategory || stone.category} · {stone.colorDisplay || stone.colorFamily}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Mobile/Tablet 16 Presets Strip + Notice (below stone grid so sticky controls + preview stay compact) */}
          <div className="order-3 lg:hidden p-4 bg-[#F8F5F0] border-t border-[#E3DED7] space-y-3">
            <div>
              <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-2">
                {BOOKMATCH_VARIANTS.length} Geometrically Distinct 2-Slab Presets
              </span>
              <div className="flex overflow-x-auto scrollbar-hide snap-x gap-2 pb-1">
                {BOOKMATCH_VARIANTS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        enabled: true,
                        mode: "2-slab-h",
                        variantId: v.id,
                      })
                    }
                    className={`snap-start shrink-0 min-h-[44px] px-3 py-2 text-left border text-[11px] font-montserrat cursor-pointer transition-colors ${
                      config.variantId === v.id && !isFourSlab
                        ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D] font-semibold"
                        : "bg-white text-[#252525] border-[#E3DED7] hover:border-[#DEB92D]"
                    }`}
                  >
                    <div className="whitespace-nowrap">{v.label}</div>
                    <div className="text-[9px] opacity-75 whitespace-nowrap">{v.description}</div>
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[10px] font-poppins text-amber-800 bg-amber-50 border border-amber-200 p-2.5 leading-relaxed">
              Simulated Bookmatch Notice: Mirrors the selected primary slab mathematically after removing stockyard framing. Actual consecutive quarry slabs should be verified via live dry-lay inspection at our studio before confirming.
            </p>
          </div>
        </div>

        {/* CTA Bar */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 p-6 bg-white border border-gold/30 shadow-md">
          <div>
            <span className="font-raleway text-[11px] uppercase tracking-wider text-maroon font-semibold block">
              Bookmatch Slab Request
            </span>
            <h3 className="font-marcellus text-xl text-maroon mt-0.5">
              Request consecutive slabs of {selectedStone.name}
            </h3>
            <p className="font-poppins text-xs text-stone-600 mt-1">
              Book a private viewing at our studio so you can inspect the actual slabs and mirror seams before confirming.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={getProductWhatsAppUrl(`bookmatched ${selectedStone.name} (${activeModeLabel})`)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center gap-2 bg-maroon hover:bg-maroon-deep text-white px-6 py-3.5 font-montserrat text-xs uppercase tracking-[0.2em] font-semibold border border-gold shadow transition-colors"
            >
              <MessageSquare className="w-4 h-4 text-gold" />
              <span>Enquire About This Match</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BookMatchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ivory pt-24 pb-32" />}>
      <BookMatchContent />
    </Suspense>
  );
}
