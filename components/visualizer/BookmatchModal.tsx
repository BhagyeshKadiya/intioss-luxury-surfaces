"use client";

import React, { useEffect, useRef } from "react";
import { BookmatchConfig, BookmatchMode } from "@/lib/visualizer/types";
import { BOOKMATCH_VARIANTS, createBookmatchTileCanvas } from "@/lib/visualizer/cv/bookmatch";
import { FlipHorizontal, FlipVertical, RotateCcw, X, Layers, Check } from "lucide-react";

interface BookmatchModalProps {
  isOpen: boolean;
  stoneName: string;
  stoneImageUrl: string;
  slabDimensions?: string;
  config: BookmatchConfig;
  onChange: (next: BookmatchConfig) => void;
  onReset: () => void;
  onClose: () => void;
}

const FOUR_SLAB_MODES: { id: BookmatchMode; label: string }[] = [
  { id: "4-slab-butterfly", label: "Butterfly 4-Way" },
  { id: "4-slab-reverse-butterfly", label: "Reverse Butterfly" },
  { id: "4-slab-diamond", label: "Diamond Quad" },
  { id: "4-slab-cross-book", label: "Cross-Book" },
  { id: "4-slab-open-book", label: "Open-Book 4-Way" },
];

export function BookmatchModal({
  isOpen,
  stoneName,
  stoneImageUrl,
  slabDimensions,
  config,
  onChange,
  onReset,
  onClose,
}: BookmatchModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isOpen || !stoneImageUrl) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const preview = createBookmatchTileCanvas(img, config, 720);
      const dst = canvasRef.current;
      if (!dst) return;
      dst.width = 720;
      dst.height = 480;
      dst.getContext("2d")?.drawImage(preview, 0, 0, 720, 480);
    };
    img.src = stoneImageUrl;
  }, [isOpen, stoneImageUrl, config]);

  if (!isOpen) return null;

  const isFourSlab = config.mode.startsWith("4-slab");

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[92] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="INTIOSS Bookmatch Studio"
    >
      <div className="bg-[#F8F5F0] border border-[#DEB92D]/60 w-full max-w-5xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-[#35121E] text-white px-5 py-4 flex items-center justify-between border-b border-[#DEB92D]/40 shrink-0">
          <div>
            <span className="text-[10px] font-montserrat uppercase tracking-[0.22em] text-[#DEB92D] block">
              Bookmatch Studio · Simulated Symmetry Preview
            </span>
            <h2 className="font-marcellus text-lg sm:text-xl">
              {stoneName} {slabDimensions ? `· ${slabDimensions}` : ""}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Bookmatch Studio"
            className="p-1.5 text-white/80 hover:text-[#DEB92D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 min-h-0 overflow-y-auto overscroll-contain grid grid-cols-1 lg:grid-cols-12">
          {/* Left Panel: 2-Slab vs 4-Slab + Controls */}
          <div className="lg:col-span-4 bg-white border-r border-[#E3DED7] p-4 space-y-4">
            <div>
              <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-2">
                Slab Arrangement Mode
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...config,
                      enabled: true,
                      mode: config.mode === "2-slab-v" ? "2-slab-v" : "2-slab-h",
                    })
                  }
                  className={`py-2 px-3 text-xs font-montserrat uppercase font-semibold border cursor-pointer ${
                    !isFourSlab && config.enabled
                      ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                      : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                  }`}
                >
                  Two Slabs
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...config,
                      enabled: true,
                      mode: isFourSlab ? config.mode : "4-slab-butterfly",
                    })
                  }
                  className={`py-2 px-3 text-xs font-montserrat uppercase font-semibold border cursor-pointer ${
                    isFourSlab && config.enabled
                      ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                      : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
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
                  onClick={() => onChange({ ...config, enabled: true, mode: "2-slab-h" })}
                  className={`py-1.5 text-[11px] font-montserrat border cursor-pointer ${
                    config.mode === "2-slab-h"
                      ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D]"
                      : "border-[#E3DED7]"
                  }`}
                >
                  Horizontal L | R
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...config, enabled: true, mode: "2-slab-v" })}
                  className={`py-1.5 text-[11px] font-montserrat border cursor-pointer ${
                    config.mode === "2-slab-v"
                      ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D]"
                      : "border-[#E3DED7]"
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
                    onClick={() => onChange({ ...config, enabled: true, mode: m.id })}
                    className={`w-full text-left px-3 py-1.5 text-xs font-montserrat border cursor-pointer ${
                      config.mode === m.id
                        ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                        : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E3DED7]">
              <button
                type="button"
                onClick={() =>
                  onChange({ ...config, enabled: true, flipHorizontal: !config.flipHorizontal })
                }
                className="flex items-center justify-center gap-1.5 py-2 border border-[#E3DED7] hover:border-[#DEB92D] text-xs font-montserrat cursor-pointer"
              >
                <FlipHorizontal className="w-3.5 h-3.5 text-[#5A1D2F]" />
                <span>Flip H</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...config, enabled: true, flipVertical: !config.flipVertical })
                }
                className="flex items-center justify-center gap-1.5 py-2 border border-[#E3DED7] hover:border-[#DEB92D] text-xs font-montserrat cursor-pointer"
              >
                <FlipVertical className="w-3.5 h-3.5 text-[#5A1D2F]" />
                <span>Flip V</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[#E3DED7] space-y-2">
              <button
                type="button"
                onClick={() => onChange({ ...config, enabled: !config.enabled })}
                className={`w-full py-2 text-xs font-montserrat uppercase font-semibold border cursor-pointer ${
                  config.enabled
                    ? "bg-[#DEB92D]/20 border-[#DEB92D] text-[#35121E]"
                    : "border-[#E3DED7] text-[#585858]"
                }`}
              >
                <Layers className="w-3.5 h-3.5 inline mr-1.5" />
                {config.enabled ? "Bookmatch Active" : "Enable Bookmatch"}
              </button>

              <button
                type="button"
                onClick={onReset}
                className="w-full py-2 text-xs font-montserrat border border-[#E3DED7] text-[#585858] hover:text-[#252525] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 inline mr-1.5" />
                Reset Arrangement
              </button>
            </div>

            <p className="text-[10px] font-poppins text-amber-800 bg-amber-50 border border-amber-200 p-2.5 leading-relaxed">
              Simulated Bookmatch Notice: Mirrors the selected primary slab mathematically. Actual consecutive quarry slabs should be verified via live dry-lay inspection at INTIOSS stockyards.
            </p>
          </div>

          {/* Center Canvas Preview */}
          <div className="lg:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="bg-[#140A0E] border-2 border-[#DEB92D] p-1">
              <canvas ref={canvasRef} className="w-full h-auto block" />
            </div>

            {/* Bottom Scrollable 16 Two-Slab Geometric Presets */}
            <div>
              <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-2">
                {BOOKMATCH_VARIANTS.length} Geometrically Distinct 2-Slab Presets
              </span>
              <div className="flex overflow-x-auto gap-2 pb-2">
                {BOOKMATCH_VARIANTS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...config,
                        enabled: true,
                        mode: "2-slab-h",
                        variantId: v.id,
                      })
                    }
                    className={`shrink-0 px-3 py-2 text-left border text-[11px] font-montserrat cursor-pointer ${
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

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="bg-[#5A1D2F] hover:bg-[#35121E] text-white px-6 py-2.5 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] inline-flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4 text-[#DEB92D]" />
                <span>Apply Arrangement to Surface</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
