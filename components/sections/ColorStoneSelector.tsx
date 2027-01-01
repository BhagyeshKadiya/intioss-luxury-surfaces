"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { IntiossHexagon } from "@/components/brand/IntiossHexagon";
import { HexagonBackground } from "@/components/brand/HexagonBackground";

export interface ColorPaletteItem {
  id: string;
  name: string;
  stoneName: string;
  query: string;
  solidColor: string;
  image: string;
  imagePosition: string;
  imageScale: string;
}

export const COLOR_PALETTES: ColorPaletteItem[] = [
  {
    id: "white",
    name: "White",
    stoneName: "Statuario Marble",
    query: "White",
    solidColor: "#FFFFFF",
    image: "/images/stones/statuario/statuario-slab.png",
    imagePosition: "object-[50%_48%]",
    imageScale: "scale-[1.9]",
  },
  {
    id: "beige",
    name: "Beige",
    stoneName: "Burberry Ultima (KS-86)",
    query: "Beige",
    solidColor: "#E5D3B8",
    image: "/images/stones/burberry-ultima-ks-86/burberry-ultima-ks-86-slab.webp",
    imagePosition: "object-[50%_48%]",
    imageScale: "scale-[2.0]",
  },
  {
    id: "grey",
    name: "Grey",
    stoneName: "Opera Grey (KR-99)",
    query: "Grey",
    solidColor: "#7E848E",
    image: "/images/stones/opera-grey-kr-99/opera-grey-kr-99-slab.webp",
    imagePosition: "object-[50%_48%]",
    imageScale: "scale-[2.4]",
  },
  {
    id: "black",
    name: "Black",
    stoneName: "Black Obsidian with Golden",
    query: "Black",
    solidColor: "#141418",
    image: "/images/stones/semi-precious/black-obsidian-with-golden/black-obsidian-with-golden-01-slab.webp",
    imagePosition: "object-[50%_42%]",
    imageScale: "scale-[2.6]",
  },
  {
    id: "gold",
    name: "Gold",
    stoneName: "Golden Sky",
    query: "Gold",
    solidColor: "#D4AF37",
    image: "/images/stones/golden-sky/golden-sky-slab.png",
    imagePosition: "object-[50%_48%]",
    imageScale: "scale-[2.0]",
  },
  {
    id: "blue",
    name: "Blue",
    stoneName: "Lapis Lazuli",
    query: "Blue",
    solidColor: "#1E4FA3",
    image: "/images/stones/semi-precious/lapis-lazuli/lapis-lazuli-01-slab.webp",
    imagePosition: "object-[50%_46%]",
    imageScale: "scale-[3.4]",
  },
  {
    id: "green",
    name: "Green",
    stoneName: "Malachite Flower",
    query: "Green",
    solidColor: "#0B6644",
    image: "/images/stones/semi-precious/malachite-flower/malachite-flower-01-slab.webp",
    imagePosition: "object-[50%_44%]",
    imageScale: "scale-[3.0]",
  },
  {
    id: "pink",
    name: "Pink",
    stoneName: "African Rose Quartz",
    query: "Pink",
    solidColor: "#D96B84",
    image: "/images/stones/semi-precious/african-rose-quartz/african-rose-quartz-01-slab-on.webp",
    imagePosition: "object-[50%_46%]",
    imageScale: "scale-[3.4]",
  },
  {
    id: "brown",
    name: "Brown",
    stoneName: "Brown Petrified Wood Round",
    query: "Brown",
    solidColor: "#6B4423",
    image: "/images/stones/semi-precious/brown-petrified-wood-round/brown-petrified-wood-round-01-slab.webp",
    imagePosition: "object-[50%_46%]",
    imageScale: "scale-[3.3]",
  },
  {
    id: "red",
    name: "Red",
    stoneName: "Red Jasper",
    query: "Red",
    solidColor: "#8E2430",
    image: "/images/stones/semi-precious/red-jasper/red-jasper-01-slab.webp",
    imagePosition: "object-[50%_45%]",
    imageScale: "scale-[3.1]",
  },
  {
    id: "orange",
    name: "Orange",
    stoneName: "Mookaite Jasper",
    query: "Orange",
    solidColor: "#C96A28",
    image: "/images/stones/semi-precious/mookaite-jasper/mookaite-jasper-01-slab.webp",
    imagePosition: "object-[50%_44%]",
    imageScale: "scale-[3.0]",
  },
  {
    id: "multi",
    name: "Multi",
    stoneName: "Tiffany Green",
    query: "Multi",
    solidColor: "#5C5B52",
    image: "/images/stones/tiffany-green/tiffany-green-slab.png",
    imagePosition: "object-[50%_48%]",
    imageScale: "scale-[2.0]",
  },
];

export function ColorStoneSelector() {
  return (
    <section
      id="color-selector"
      className="relative w-full bg-[#FAF7F2] text-maroon-deep py-16 sm:py-20 lg:py-24 overflow-hidden border-b border-gold/30"
      aria-label="Select Stones Color Wise"
    >
      {/* Luxury Animated Hexagon Background in Light Theme */}
      <HexagonBackground
        theme="light"
        intensity="subtle"
        showPattern={true}
        showFloating={true}
      />

      {/* Ambient background glows (desktop only for mobile GPU smoothness) */}
      <div className="hidden md:block absolute inset-0 pointer-events-none opacity-40">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[750px] h-[750px] bg-gold/15 rounded-full blur-[170px]" />
        <div className="absolute bottom-0 right-10 w-[500px] h-[500px] bg-maroon-deep/10 rounded-full blur-[160px]" />
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Centered Header Block */}
        <div className="flex flex-col items-center text-center max-w-6xl mx-auto mb-10 sm:mb-14">
          {/* Eyebrow Pill */}
          <div className="inline-flex items-center gap-1.5 sm:gap-2 mb-3 sm:mb-3.5 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-maroon-deep/5 border border-gold/40 shadow-xs backdrop-blur-md max-w-full">
            <span className="w-1.5 h-1.5 rounded-full bg-gold-dark animate-pulse shrink-0" />
            <IntiossHexagon size={14} useVector={true} enablePrismaticGlint={true} />
            <span className="font-montserrat text-[9.5px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.25em] text-maroon-deep font-semibold text-center whitespace-normal sm:whitespace-nowrap">
              SELECT BY COLOUR PALETTE
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-gold-dark animate-pulse shrink-0" />
          </div>

          {/* Main Heading - One-Liner on desktop, clean balance on mobile */}
          <h2 className="font-marcellus text-[1.6rem] leading-[1.2] tracking-[0.01em] sm:text-[clamp(1.35rem,3.8vw,3.5rem)] sm:tracking-wide sm:leading-tight sm:whitespace-nowrap text-balance text-maroon-deep font-normal text-center">
            Find Your Stone by Color
          </h2>
        </div>

        {/* ONE-FRAME BALANCED RECTANGULAR COLOR GRID */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
          {COLOR_PALETTES.map((palette, idx) => (
            <motion.div
              key={palette.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.04, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link
                href={`/products?color=${palette.query}`}
                aria-label={`Explore all ${palette.name} stones and marbles`}
                style={{ backgroundColor: palette.solidColor }}
                className="group relative flex flex-col justify-between p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl border-2 border-gold/45 hover:border-gold transition-all duration-300 shadow-[0_6px_22px_rgba(84,27,42,0.08)] hover:shadow-[0_18px_38px_rgba(84,27,42,0.18)] hover:-translate-y-1 cursor-pointer overflow-hidden h-[160px] sm:h-[240px] lg:h-[260px]"
              >
                {/* Zoomed Real Stone Texture */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                  <Image
                    src={palette.image}
                    alt={`${palette.stoneName} — ${palette.name} stone texture`}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                    quality={95}
                    className={`object-cover ${palette.imagePosition} ${palette.imageScale} transition-transform duration-500 ease-out`}
                  />
                </div>

                {/* Architectural Corner Brackets */}
                <div className="relative z-10 flex items-center justify-between w-full pointer-events-none">
                  <div className="w-3 h-3 border-t-2 border-l-2 border-gold/60 group-hover:w-4 group-hover:h-4 group-hover:border-gold transition-all duration-300" />
                  <div className="w-3 h-3 border-t-2 border-r-2 border-gold/60 group-hover:w-4 group-hover:h-4 group-hover:border-gold transition-all duration-300" />
                </div>

                {/* Floating Rounded Brand Magenta Box with Surrounding Space */}
                <div className="relative z-10 w-full bg-[#541B2A]/95 border border-[#DDB62B]/60 rounded-xl sm:rounded-2xl px-2.5 py-2 sm:px-4 sm:py-3 flex items-center justify-between gap-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.28)] backdrop-blur-md">
                  <span className="inline-flex items-center px-2.5 py-1 sm:px-3.5 rounded-full bg-[#2B0A13]/80 group-hover:bg-gold border border-[#DDB62B]/50 group-hover:border-gold font-montserrat text-[10.5px] sm:text-[13px] uppercase tracking-[0.1em] sm:tracking-[0.16em] font-semibold text-ivory group-hover:text-[#541B2A] transition-all duration-200 shadow-xs truncate">
                    {palette.name}
                  </span>
                  <div className="w-7 h-7 rounded-full bg-[#2B0A13]/70 border border-[#DDB62B]/45 flex items-center justify-center text-gold group-hover:bg-gold group-hover:text-[#541B2A] transition-all shrink-0">
                    <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Bottom Minimal Guidance */}
        <div className="mt-8 pt-5 border-t border-gold/30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-montserrat text-stone-600">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gold-dark" />
            <span className="tracking-wider uppercase">
              Click any color palette to view all matching slabs in catalog
            </span>
          </div>

          <Link
            href="/products"
            className="text-maroon-deep hover:text-gold-dark transition-colors tracking-wider uppercase font-semibold underline underline-offset-4 decoration-gold/50"
          >
            Browse All Stone Collections →
          </Link>
        </div>
      </div>
    </section>
  );
}
