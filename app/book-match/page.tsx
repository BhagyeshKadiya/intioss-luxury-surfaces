"use client";

import React, { useEffect, useMemo, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PRODUCTS } from "@/data/products";
import { getProductWhatsAppUrl } from "@/lib/config";
import { BookmatchConfig, BookmatchMode } from "@/lib/visualizer/types";
import { BOOKMATCH_VARIANTS, createBookmatchTileCanvas } from "@/lib/visualizer/cv/bookmatch";
import {
  MessageSquare,
  Layers,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  Download,
  Search,
} from "lucide-react";

const BOOKMATCH_STONES =
  PRODUCTS.filter(
    (p) =>
      p.veining === "Bookmatch-ready" ||
      p.category === "Marble" ||
      p.category === "Quartzite" ||
      p.subCategory === "Quartzite" ||
      p.subCategory === "Marble"
  ).length > 0
    ? PRODUCTS.filter(
        (p) =>
          p.veining === "Bookmatch-ready" ||
          p.category === "Marble" ||
          p.category === "Quartzite" ||
          p.subCategory === "Quartzite" ||
          p.subCategory === "Marble"
      )
    : PRODUCTS;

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

function BookMatchContent() {
  const searchParams = useSearchParams();
  const stoneSlug = searchParams.get("stone");

  const initialStone =
    BOOKMATCH_STONES.find((s) => s.slug === stoneSlug) ||
    PRODUCTS.find((s) => s.slug === stoneSlug) ||
    BOOKMATCH_STONES[0];

  const [selectedStone, setSelectedStone] = useState(initialStone);
  const [stoneQuery, setStoneQuery] = useState("");
  const [config, setConfig] = useState<BookmatchConfig>(DEFAULT_BOOKMATCH_CONFIG);
  const [isRendering, setIsRendering] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (stoneSlug) {
      const stoneFromUrl =
        BOOKMATCH_STONES.find((s) => s.slug === stoneSlug) ||
        PRODUCTS.find((s) => s.slug === stoneSlug);
      if (stoneFromUrl && stoneFromUrl.id !== selectedStone?.id) {
        setSelectedStone(stoneFromUrl);
      }
    }
  }, [stoneSlug, selectedStone?.id]);

  const filteredStones = useMemo(() => {
    const q = stoneQuery.trim().toLowerCase();
    if (!q) return BOOKMATCH_STONES;
    return BOOKMATCH_STONES.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.colorFamily.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
    );
  }, [stoneQuery]);

  // Render pure-slab bookmatch preview using the AI Visualizer CV bookmatch engine
  useEffect(() => {
    if (!selectedStone?.primaryImage) return;
    let cancelled = false;
    setIsRendering(true);

    const img = new Image();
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

  if (!selectedStone) {
    return (
      <div className="min-h-screen bg-ivory text-maroon pt-24 sm:pt-28 pb-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="font-raleway font-semibold text-xs sm:text-sm uppercase tracking-[0.3em] text-maroon mb-3 block">
              Digital Dry-Lay Studio
            </span>
            <h1 className="font-marcellus text-3xl sm:text-5xl text-maroon">
              Interactive Book Match Simulator
            </h1>
          </div>
          <div className="bg-white border border-gold/30 p-10 sm:p-14 text-center shadow-sm max-w-2xl mx-auto">
            <Layers className="w-10 h-10 text-gold mx-auto mb-4" />
            <h3 className="font-marcellus text-2xl text-maroon">
              Collections Arriving Soon
            </h3>
            <p className="font-poppins text-xs sm:text-sm text-stone-600 mt-3 leading-relaxed">
              Our bookmatch-ready marble and quartzite collections are currently being updated. Connect with our concierge to preview exclusive dry-lays and quarry blocks directly.
            </p>
            <div className="mt-8">
              <a
                href={getProductWhatsAppUrl("bookmatched stones")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-maroon hover:bg-maroon-deep text-white px-6 py-3.5 font-montserrat text-xs uppercase tracking-[0.2em] font-semibold border border-gold shadow transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-gold" />
                <span>Inquire via WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="font-raleway font-semibold text-xs sm:text-sm uppercase tracking-[0.3em] text-maroon mb-3 block">
            Digital Dry-Lay Studio
          </span>
          <h1 className="font-marcellus text-3xl sm:text-5xl text-maroon">
            Interactive Book Match Simulator
          </h1>
          <p className="font-poppins text-xs sm:text-sm text-stone-700 mt-4 leading-relaxed max-w-2xl mx-auto">
            Powered by the INTIOSS AI Visualizer precision slab-cropping and symmetry engine. Automatically isolates pure natural stone from stockyard framing to preview accurate 2-slab and 4-slab bookmatch veins.
          </p>
        </div>

        {/* Stone Picker Bar */}
        <div className="bg-white border border-gold/30 p-4 sm:p-5 mb-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <span className="font-montserrat text-xs uppercase tracking-wider text-stone-800 font-semibold">
              Select Stone ({filteredStones.length} Available):
            </span>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                enterKeyHint="search"
                value={stoneQuery}
                onChange={(e) => setStoneQuery(e.target.value)}
                placeholder="Search marble or quartzite..."
                className="w-full min-h-[44px] sm:min-h-0 pl-8 pr-3 py-2 sm:py-1.5 text-base sm:text-xs font-poppins bg-ivory border border-[#DDB62B]/35 focus:outline-none focus:border-gold text-maroon"
              />
            </div>
          </div>

          <div className="flex overflow-x-auto scrollbar-hide snap-x gap-2 pb-1">
            {filteredStones.map((stone) => (
              <button
                key={stone.id}
                type="button"
                onClick={() => setSelectedStone(stone)}
                className={`snap-start shrink-0 min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-xs font-montserrat border transition-all active:scale-95 cursor-pointer ${
                  selectedStone.id === stone.id
                    ? "bg-maroon text-white border-gold font-semibold shadow-sm"
                    : "bg-ivory border-[#DDB62B]/35 text-stone-700 hover:border-gold hover:text-maroon font-medium"
                }`}
              >
                {stone.name}
              </button>
            ))}
          </div>
        </div>

        {/* Main Studio Grid (Matches AI Visualizer Bookmatch Studio) */}
        <div className="bg-white border border-gold/40 shadow-xl grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Controls Panel (below live canvas preview on mobile) */}
          <div className="order-2 lg:order-1 lg:col-span-4 bg-white border-t lg:border-t-0 lg:border-r border-[#E3DED7] p-4 sm:p-5 space-y-5">
            <div>
              <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-2">
                Slab Arrangement Mode
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setConfig({
                      ...config,
                      enabled: true,
                      mode: config.mode === "2-slab-v" ? "2-slab-v" : "2-slab-h",
                    })
                  }
                  className={`min-h-[44px] py-2 px-3 text-xs font-montserrat uppercase font-semibold border cursor-pointer transition-colors ${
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
                  className={`min-h-[44px] py-2 px-3 text-xs font-montserrat uppercase font-semibold border cursor-pointer transition-colors ${
                    isFourSlab
                      ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                      : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7] hover:border-[#DEB92D]"
                  }`}
                >
                  Four Slabs
                </button>
              </div>
            </div>

            {!isFourSlab ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, enabled: true, mode: "2-slab-h" })}
                  className={`min-h-[44px] py-2 text-[11px] font-montserrat border cursor-pointer ${
                    config.mode === "2-slab-h"
                      ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D] font-semibold"
                      : "border-[#E3DED7] text-[#252525]"
                  }`}
                >
                  Horizontal L | R
                </button>
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, enabled: true, mode: "2-slab-v" })}
                  className={`min-h-[44px] py-2 text-[11px] font-montserrat border cursor-pointer ${
                    config.mode === "2-slab-v"
                      ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D] font-semibold"
                      : "border-[#E3DED7] text-[#252525]"
                  }`}
                >
                  Vertical T / B
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                {FOUR_SLAB_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setConfig({ ...config, enabled: true, mode: m.id })}
                    className={`w-full min-h-[44px] text-left px-3 py-2 text-xs font-montserrat border cursor-pointer transition-colors ${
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

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#E3DED7]">
              <button
                type="button"
                onClick={() =>
                  setConfig({ ...config, enabled: true, flipHorizontal: !config.flipHorizontal })
                }
                className={`min-h-[44px] flex items-center justify-center gap-1.5 py-2 border text-xs font-montserrat cursor-pointer ${
                  config.flipHorizontal
                    ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D]"
                    : "border-[#E3DED7] hover:border-[#DEB92D] text-[#252525]"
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
                className={`min-h-[44px] flex items-center justify-center gap-1.5 py-2 border text-xs font-montserrat cursor-pointer ${
                  config.flipVertical
                    ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D]"
                    : "border-[#E3DED7] hover:border-[#DEB92D] text-[#252525]"
                }`}
              >
                <FlipVertical className="w-3.5 h-3.5" />
                <span>Flip V</span>
              </button>
            </div>

            <div className="pt-3 border-t border-[#E3DED7] space-y-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="w-full min-h-[44px] py-2.5 text-xs font-montserrat uppercase font-semibold border border-[#DEB92D] bg-[#35121E] text-white hover:bg-[#5A1D2F] cursor-pointer flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#DEB92D]" />
                <span>Download Dry-Lay PNG</span>
              </button>

              <button
                type="button"
                onClick={() => setConfig(DEFAULT_BOOKMATCH_CONFIG)}
                className="w-full min-h-[44px] py-2 text-xs font-montserrat border border-[#E3DED7] text-[#585858] hover:text-[#252525] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 inline mr-1.5" />
                Reset Arrangement
              </button>
            </div>

            <p className="text-[10px] font-poppins text-amber-800 bg-amber-50 border border-amber-200 p-2.5 leading-relaxed">
              Simulated Bookmatch Notice: Mirrors the selected primary slab mathematically after removing stockyard framing. Actual consecutive quarry slabs should be verified via live dry-lay inspection at INTIOSS stockyards.
            </p>
          </div>

          {/* Right Canvas Preview + 16 Geometric Presets (shown FIRST & sticky in portrait on mobile) */}
          <div className="order-1 lg:order-2 lg:col-span-8 p-3.5 sm:p-6 bg-[#F8F5F0] flex flex-col justify-between gap-3.5 sm:gap-4">
            <div className="relative bg-[#140A0E] border-2 border-[#DEB92D] p-1 shadow-xl max-md:portrait:sticky max-md:portrait:top-[60px] max-md:portrait:z-20">
              <canvas ref={canvasRef} className="w-full h-auto block" />
              <div className="hidden sm:block absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate bg-[#300C16]/90 text-ivory text-[10px] font-montserrat uppercase tracking-widest px-3 py-1.5 border border-[#DDB62B]/50 backdrop-blur-sm">
                {selectedStone.name} · {activeModeLabel}
                {isRendering ? " · Rendering..." : ""}
              </div>
              <div className="sm:hidden bg-[#300C16] text-ivory text-[10px] font-montserrat uppercase tracking-[0.12em] px-2.5 py-1.5 border-t border-[#DDB62B]/40 leading-snug">
                {selectedStone.name} · {activeModeLabel}
                {isRendering ? " · Rendering..." : ""}
              </div>
            </div>

            {/* Bottom Scrollable 16 Two-Slab Geometric Presets */}
            <div>
              <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-2">
                {BOOKMATCH_VARIANTS.length} Geometrically Distinct 2-Slab Presets
              </span>
              <div className="flex overflow-x-auto scrollbar-hide snap-x gap-2 pb-2">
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
          </div>
        </div>

        {/* CTA Bar */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 p-6 bg-white border border-gold/30 shadow-md">
          <div>
            <span className="font-raleway text-[11px] uppercase tracking-wider text-maroon font-semibold block">
              Bespoke Quarry Block Hold
            </span>
            <h3 className="font-marcellus text-xl text-maroon mt-0.5">
              Request consecutive slabs of {selectedStone.name}
            </h3>
            <p className="font-poppins text-xs text-grey mt-1">
              We arrange a live dry-lay at our Silvassa works so you inspect the actual mirror seams before delivery.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={getProductWhatsAppUrl(`bookmatched ${selectedStone.name} (${activeModeLabel})`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-maroon hover:bg-maroon-deep text-white px-6 py-3.5 font-montserrat text-xs uppercase tracking-[0.2em] font-semibold border border-gold shadow transition-colors"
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
