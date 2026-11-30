"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, Upload, Layers, Columns } from "lucide-react";
import { BeforeAfterSlider } from "@/components/visualizer/BeforeAfterSlider";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";

export function VisualizerPromoSection() {
  const showcaseSpace = VISUALIZER_SPACES[0];

  return (
    <section
      id="ai-visualizer-showcase"
      className="relative bg-[#300C16] text-ivory py-20 lg:py-28 border-t border-b border-gold/25 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Narrative */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 border border-gold/40 bg-maroon-deep/80 px-3.5 py-1.5">
              <Sparkles className="w-3.5 h-3.5 text-gold" />
              <span className="font-montserrat text-[10px] uppercase tracking-[0.26em] text-gold font-semibold">
                INTIOSS AI Visualizer Studio
              </span>
            </div>

            <h2 className="font-marcellus text-3xl sm:text-4xl lg:text-5xl leading-[1.12] text-ivory">
              Imagine your space.{" "}
              <span className="text-gold">Experience your stone.</span>
            </h2>

            <p className="font-poppins text-sm sm:text-base text-ivory/80 leading-relaxed">
              Upload a photograph of your room, villa facade, kitchen, or bathroom—or choose from{" "}
              {VISUALIZER_SPACES.length} architectural environments—to preview genuine INTIOSS marble,
              quartzite, and semi-precious slabs with perspective alignment, finish simulation, and 16
              bookmatch layouts.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="border border-gold/20 bg-white/5 p-3.5">
                <Upload className="w-4 h-4 text-gold mb-1.5" />
                <p className="font-montserrat text-[11px] uppercase tracking-wider text-ivory font-semibold">
                  Upload or QR Scan
                </p>
                <p className="text-[11px] text-ivory/70 mt-0.5">Desktop, camera, or phone QR upload</p>
              </div>
              <div className="border border-gold/20 bg-white/5 p-3.5">
                <Layers className="w-4 h-4 text-gold mb-1.5" />
                <p className="font-montserrat text-[11px] uppercase tracking-wider text-ivory font-semibold">
                  16 Bookmatch Modes
                </p>
                <p className="text-[11px] text-ivory/70 mt-0.5">Live vein continuity &amp; finish</p>
              </div>
              <div className="border border-gold/20 bg-white/5 p-3.5">
                <Columns className="w-4 h-4 text-gold mb-1.5" />
                <p className="font-montserrat text-[11px] uppercase tracking-wider text-ivory font-semibold">
                  Before &amp; After
                </p>
                <p className="text-[11px] text-ivory/70 mt-0.5">Side-by-side &amp; branded PDF export</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/ai-visualizer/studio/new"
                className="inline-flex items-center gap-2.5 bg-gold hover:bg-white text-maroon-deep font-montserrat text-xs uppercase tracking-[0.2em] font-semibold px-6 py-3.5 transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                <span>Launch AI Studio</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/ai-visualizer"
                className="inline-flex items-center gap-2 border border-gold/50 hover:border-gold text-ivory hover:text-gold font-montserrat text-xs uppercase tracking-[0.2em] px-5 py-3.5 transition-colors"
              >
                <span>Explore Visualizer</span>
              </Link>
            </div>
          </div>

          {/* Right Interactive Preview */}
          <div className="lg:col-span-7 bg-[#FAF7F2] text-[#252525] p-3 sm:p-4 border border-gold/40 shadow-2xl">
            <BeforeAfterSlider
              originalUrl={showcaseSpace?.imageUrl || "/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp"}
              modifiedUrl="/images/stones/patagonia/patagonia-bathroom.png"
              originalLabel="Architectural Canvas"
              modifiedLabel="INTIOSS Stone Preview"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
