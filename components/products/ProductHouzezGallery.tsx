"use client";

import React, { useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { StoneProduct } from "@/lib/types";
import {
  Grid,
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  ArrowLeft,
  Pipette,
  Lightbulb,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SlabInspectorModal } from "./SlabInspectorModal";

interface ProductHouzezGalleryProps {
  product: StoneProduct;
}

interface GalleryTile {
  src: string;
  title: string;
  category: string;
  badge: string;
  isSlab?: boolean;
}

function formatSlabPill(dimensions?: string, thickness?: string): string {
  const baseSize = dimensions ? dimensions.split("·")[0].trim() : "";
  const rawThickness =
    thickness ||
    (dimensions && dimensions.includes("·") ? dimensions.split("·")[1] : "");
  const normalizedThickness = rawThickness
    .replace(/thickness/gi, "")
    .replace(/(\d+)\s*mm/gi, "$1 mm")
    .trim();

  if (baseSize && normalizedThickness) {
    return `${baseSize} · ${normalizedThickness}`;
  }
  if (baseSize) return baseSize;
  if (normalizedThickness) return normalizedThickness;
  return "Full Slab";
}

export function ProductHouzezGallery({ product }: ProductHouzezGalleryProps) {
  const slabPillText = formatSlabPill(
    product.specs?.dimensions,
    product.thicknesses?.[0]
  );

  // Build 5 high-resolution tiles
  const tiles: GalleryTile[] = React.useMemo(() => {
    const list: GalleryTile[] = [];
    const added = new Set<string>();

    const resolveTile = (src: string, index: number): GalleryTile => {
      const suppliedTitle = product.galleryTitles?.[src];
      if (suppliedTitle) {
        return {
          src,
          title: suppliedTitle,
          category: suppliedTitle,
          badge: index === 0 ? slabPillText : suppliedTitle.toUpperCase(),
          isSlab: index === 0,
        };
      }
      const lower = src.toLowerCase();
      if (index === 0 || lower.includes("slab")) {
        return {
          src,
          title: `${product.name} Slab`,
          category: "Slab",
          badge: slabPillText,
          isSlab: true,
        };
      }
      if (lower.includes("exterior-floor")) {
        return {
          src,
          title: "Exterior Flooring",
          category: "Exterior Flooring",
          badge: "EXTERIOR FLOORING",
        };
      }
      if (lower.includes("exterior-cladding")) {
        return {
          src,
          title: "Exterior Wall Cladding",
          category: "Exterior Wall Cladding",
          badge: "EXTERIOR WALL CLADDING",
        };
      }
      if (lower.includes("interior-floor")) {
        return {
          src,
          title: "Interior Flooring",
          category: "Interior Flooring",
          badge: "INTERIOR FLOORING",
        };
      }
      if (lower.includes("interior-cladding")) {
        return {
          src,
          title: "Interior Wall Cladding",
          category: "Interior Wall Cladding",
          badge: "INTERIOR WALL CLADDING",
        };
      }
      if (
        lower.includes("kitchen") ||
        lower.includes("island") ||
        lower.includes("countertop")
      ) {
        return {
          src,
          title: "Kitchen Countertop",
          category: "Kitchen Countertop",
          badge: "KITCHEN COUNTERTOP",
        };
      }
      if (
        lower.includes("bath") ||
        lower.includes("vanity") ||
        lower.includes("spa")
      ) {
        return {
          src,
          title: "Bathroom",
          category: "Bathroom",
          badge: "BATHROOM",
        };
      }
      if (lower.includes("table") || lower.includes("dining")) {
        return {
          src,
          title: "Table Top",
          category: "Table Top",
          badge: "TABLE TOP",
        };
      }
      if (lower.includes("floor") || lower.includes("flooring")) {
        return {
          src,
          title: "Flooring",
          category: "Flooring",
          badge: "FLOORING",
        };
      }
      if (
        lower.includes("feature-wall") ||
        lower.includes("living") ||
        lower.includes("cladding") ||
        lower.includes("wall")
      ) {
        return {
          src,
          title: "Feature Wall",
          category: "Feature Wall",
          badge: "FEATURE WALL",
        };
      }
      return {
        src,
        title: "Interior Space",
        category: "Interior Space",
        badge: "INTERIOR SPACE",
      };
    };

    // Primary slab first
    if (product.primaryImage) {
      list.push(resolveTile(product.primaryImage, 0));
      added.add(product.primaryImage);
    }

    // Gallery images
    if (product.galleryImages && Array.isArray(product.galleryImages)) {
      product.galleryImages.forEach((img) => {
        if (img && !added.has(img)) {
          list.push(resolveTile(img, list.length));
          added.add(img);
        }
      });
    }

    // Vein close up
    if (product.veinCloseUpImage && !added.has(product.veinCloseUpImage)) {
      list.push(resolveTile(product.veinCloseUpImage, list.length));
      added.add(product.veinCloseUpImage);
    }

    return list;
  }, [product, slabPillText]);

  // Lightbox & Backlight State
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxMode, setLightboxMode] = useState<"single" | "all">("single");
  const [zoomLevel, setZoomLevel] = useState(1);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [backlightOn, setBacklightOn] = useState(false);
  const [mobileSlide, setMobileSlide] = useState(0);
  const [mounted, setMounted] = useState(false);

  const hasBacklight = Boolean(
    product.backlight?.enabled &&
      Object.keys(product.backlight.onImages || {}).length > 0
  );
  const resolveDisplaySrc = useCallback(
    (baseSrc: string): string => {
      if (hasBacklight && backlightOn && product.backlight?.onImages[baseSrc]) {
        return product.backlight.onImages[baseSrc];
      }
      return baseSrc;
    },
    [hasBacklight, backlightOn, product.backlight]
  );
  const displayedTiles: GalleryTile[] = React.useMemo(
    () => tiles.map((t) => ({ ...t, src: resolveDisplaySrc(t.src) })),
    [tiles, resolveDisplaySrc]
  );
  const mobileTrackRef = React.useRef<HTMLDivElement>(null);
  const lightboxTouchStartXRef = React.useRef<number | null>(null);
  const lastWheelNavRef = React.useRef<number>(0);
  const savedScrollYRef = React.useRef<number>(0);
  const lightboxDialogRef = React.useRef<HTMLDivElement>(null);
  const lightboxCloseBtnRef = React.useRef<HTMLButtonElement>(null);
  const prevFocusedRef = React.useRef<HTMLElement | null>(null);
  const thumbRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const openLightbox = (index: number, mode: "single" | "all" = "single") => {
    prevFocusedRef.current = document.activeElement as HTMLElement | null;
    savedScrollYRef.current = window.scrollY || document.documentElement.scrollTop || 0;
    setLightboxMode(mode);
    setLightboxIndex(index);
    setZoomLevel(1);
  };

  const closeLightbox = () => {
    const restoreY = savedScrollYRef.current;
    const prevEl = prevFocusedRef.current;
    setLightboxIndex(null);
    setLightboxMode("single");
    setZoomLevel(1);
    window.requestAnimationFrame(() => {
      const lenis = (window as unknown as { __lenis?: { scrollTo: (v: number, o: { immediate: boolean }) => void } }).__lenis;
      if (lenis) lenis.scrollTo(restoreY, { immediate: true });
      window.scrollTo(0, restoreY);
      prevEl?.focus?.();
    });
  };

  const nextLightbox = useCallback(() => {
    setLightboxIndex((prev) =>
      prev !== null ? (prev + 1) % tiles.length : null
    );
    setZoomLevel(1);
  }, [tiles.length]);

  const prevLightbox = useCallback(() => {
    setLightboxIndex((prev) =>
      prev !== null ? (prev - 1 + tiles.length) % tiles.length : null
    );
    setZoomLevel(1);
  }, [tiles.length]);

  // Auto-scroll active thumbnail into view when stepping through images in single view
  useEffect(() => {
    if (lightboxIndex === null || lightboxMode !== "single") return;
    thumbRefs.current[lightboxIndex]?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    });
  }, [lightboxIndex, lightboxMode]);

  // Keyboard navigation + focus trap for lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const focusTimer = window.setTimeout(() => {
      lightboxCloseBtnRef.current?.focus();
    }, 50);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxMode === "single" && e.key === "ArrowLeft") prevLightbox();
      if (lightboxMode === "single" && e.key === "ArrowRight") nextLightbox();
      if (e.key === "Escape") closeLightbox();
      if (e.key === "Tab" && lightboxDialogRef.current) {
        const focusables = Array.from(
          lightboxDialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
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
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lightboxIndex, lightboxMode, prevLightbox, nextLightbox]);

  // Lock body scroll (and Lenis smooth scroll) while lightbox is open
  useEffect(() => {
    if (lightboxIndex !== null) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      document.body.classList.add("lightbox-active");
      document.body.classList.add("mobile-sheet-open");
      const lenis = (window as unknown as { __lenis?: { stop?: () => void; start?: () => void } }).__lenis;
      lenis?.stop?.();
      return () => {
        document.body.style.overflow = originalOverflow;
        document.body.classList.remove("lightbox-active");
        document.body.classList.remove("mobile-sheet-open");
        lenis?.start?.();
      };
    }
  }, [lightboxIndex]);

  // Fallbacks if fewer than 5 images
  const mainHero = displayedTiles[0];
  const roomTiles = [
    displayedTiles[1] || displayedTiles[0],
    displayedTiles[2] || displayedTiles[0],
    displayedTiles[3] || displayedTiles[1] || displayedTiles[0],
    displayedTiles[4] || displayedTiles[2] || displayedTiles[0],
  ];

  const activeMobileTile = displayedTiles[mobileSlide];
  const galleryCounterText = `${mobileSlide + 1} / ${displayedTiles.length}`;

  const scrollToMobileSlide = (idx: number) => {
    const wrapped = (idx + displayedTiles.length) % displayedTiles.length;
    setMobileSlide(wrapped);
    const el = mobileTrackRef.current;
    if (el) {
      el.scrollTo({ left: wrapped * el.clientWidth, behavior: "smooth" });
    }
  };

  return (
    <div className="w-full mb-12 lg:mb-16 select-none">
      {/* BACKLIGHT ON / OFF TOGGLE BAR (only for translucent backlit semi-precious stones) */}
      {hasBacklight && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 bg-white border border-gold/40 rounded-xs shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                backlightOn
                  ? "bg-gold text-maroon-deep"
                  : "bg-stone-100 text-stone-600"
              }`}
            >
              <Lightbulb className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="block font-montserrat text-[11px] uppercase tracking-[0.14em] font-semibold text-maroon-deep leading-tight">
                {backlightOn ? "Backlight: ON" : "Backlight: OFF"}
              </span>
              <span className="block font-jost text-xs text-stone-600 leading-snug">
                {backlightOn
                  ? "Viewing illuminated translucent backlighting."
                  : product.backlight?.note || "Viewing in natural ambient light."}
              </span>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={backlightOn}
            data-backlight-toggle
            onClick={() => setBacklightOn((prev) => !prev)}
            className={`min-h-[44px] inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full border text-[11px] font-montserrat uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer shrink-0 ${
              backlightOn
                ? "bg-maroon-deep text-ivory border-gold"
                : "bg-[#FAF7F2] text-maroon-deep border-stone-300 hover:border-maroon"
            }`}
          >
            <span
              aria-hidden="true"
              className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors ${
                backlightOn ? "bg-gold" : "bg-stone-400"
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  backlightOn ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </span>
            <span>{backlightOn ? "Light ON" : "Light OFF"}</span>
          </button>
        </div>
      )}

      {/* DESKTOP & TABLET BENTO GRID */}
      {displayedTiles.length === 4 ? (
        <div className="hidden md:grid grid-cols-4 grid-rows-2 gap-3 sm:gap-3.5 lg:gap-4 h-[450px] lg:h-[510px] xl:h-[550px] rounded-xs bg-transparent">
          {displayedTiles.map((tile, idx) => {
            const isMain = idx === 0;
            const isWide = idx === 1;
            const isLast = idx === 3;
            return (
              <div
                key={`4tile-${idx}`}
                className={`${
                  isMain
                    ? "col-span-2 row-span-2"
                    : isWide
                    ? "col-span-2 row-span-1"
                    : "col-span-1 row-span-1"
                } relative overflow-hidden group bg-stone-100 rounded-xs border border-stone-200/80 shadow-sm transition-all duration-500 hover:ring-2 hover:ring-gold/80`}
              >
                <button
                  type="button"
                  onClick={() => openLightbox(idx)}
                  aria-label={`Open full screen gallery: ${product.name} - ${tile.title}`}
                  className="absolute inset-0 w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold z-0"
                >
                  <Image
                    src={tile.src}
                    alt={product.galleryAlts?.[tile.src] || `${product.name} - ${tile.title}`}
                    fill
                    priority={isMain}
                    sizes={isMain || isWide ? "50vw" : "25vw"}
                    className={
                      isMain
                        ? "object-contain p-2 bg-[#F3EDE4] group-hover:scale-105 transition-transform duration-700 ease-[0.16,1,0.3,1]"
                        : "object-cover group-hover:scale-105 transition-transform duration-700 ease-[0.16,1,0.3,1]"
                    }
                  />
                </button>
                <div className={`absolute ${isMain ? "bottom-3.5 left-3.5" : "top-2.5 left-2.5"} z-10 pointer-events-none`}>
                  <span
                    className={`inline-block bg-white/95 border border-stone-200/80 font-montserrat font-medium shadow-sm rounded ${
                      isMain
                        ? "text-stone-800 px-3 py-1.5 text-xs tracking-wide"
                        : "text-stone-700 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] font-semibold"
                    }`}
                  >
                    {isMain ? slabPillText : tile.badge}
                  </span>
                </div>
                {isMain && (
                  <button
                    type="button"
                    data-open-slab-inspector
                    onClick={() => setInspectorOpen(true)}
                    className="absolute bottom-3.5 right-3.5 z-20 inline-flex items-center gap-1.5 bg-maroon-deep hover:bg-maroon text-ivory border border-gold/50 px-3 py-1.5 rounded text-[11px] font-montserrat uppercase tracking-[0.14em] font-semibold shadow-sm transition-colors cursor-pointer"
                  >
                    <Pipette className="w-3.5 h-3.5 text-gold shrink-0" aria-hidden="true" />
                    <span>Inspect Slab &amp; Color</span>
                  </button>
                )}
                {isLast && (
                  <button
                    type="button"
                    onClick={() => openLightbox(0, "all")}
                    className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 bg-maroon-deep hover:bg-maroon text-ivory px-3.5 py-1.5 rounded text-[10px] font-montserrat uppercase tracking-[0.16em] font-semibold shadow-sm transition-colors cursor-pointer"
                  >
                    <span>View All ({displayedTiles.length})</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : displayedTiles.length === 2 ? (
        <div className="hidden md:grid grid-cols-2 grid-rows-1 gap-3 sm:gap-3.5 lg:gap-4 h-[450px] lg:h-[510px] xl:h-[550px] rounded-xs bg-transparent">
          {displayedTiles.map((tile, idx) => (
            <div
              key={`${tile.src}-${idx}`}
              className="col-span-1 row-span-1 relative overflow-hidden group bg-stone-100 rounded-xs border border-stone-200/80 shadow-sm transition-all duration-500 hover:ring-2 hover:ring-gold/80"
            >
              <button
                type="button"
                onClick={() => openLightbox(idx)}
                aria-label={`Open full screen gallery: ${product.name} - ${tile.title}`}
                className="absolute inset-0 w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold z-0"
              >
                <Image
                  src={tile.src}
                  alt={product.galleryAlts?.[tile.src] || `${product.name} - ${tile.title}`}
                  fill
                  priority={idx === 0}
                  sizes="50vw"
                  className={idx === 0 ? "object-contain p-2 bg-[#F3EDE4] group-hover:scale-105 transition-transform duration-700 ease-[0.16,1,0.3,1]" : "object-cover group-hover:scale-105 transition-transform duration-700 ease-[0.16,1,0.3,1]"}
                />
              </button>
              <div className={`absolute ${idx === 0 ? "bottom-3.5 left-3.5" : "top-2.5 left-2.5"} z-10 pointer-events-none`}>
                <span className={`inline-block bg-white/95 border border-stone-200/80 font-montserrat font-medium shadow-sm rounded ${idx === 0 ? "text-stone-800 px-3 py-1.5 text-xs tracking-wide" : "text-stone-700 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] font-semibold"}`}>
                  {idx === 0 ? slabPillText : tile.badge}
                </span>
              </div>
              {idx === 0 && (
                <button
                  type="button"
                  data-open-slab-inspector
                  onClick={() => setInspectorOpen(true)}
                  className="absolute bottom-3.5 right-3.5 z-20 inline-flex items-center gap-1.5 bg-maroon-deep hover:bg-maroon text-ivory border border-gold/50 px-3 py-1.5 rounded text-[11px] font-montserrat uppercase tracking-[0.14em] font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  <Pipette className="w-3.5 h-3.5 text-gold shrink-0" aria-hidden="true" />
                  <span>Inspect Slab &amp; Color</span>
                </button>
              )}
              {idx === 1 && (
                <button
                  type="button"
                  onClick={() => openLightbox(0, "all")}
                  className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 bg-maroon-deep hover:bg-maroon text-ivory px-3.5 py-1.5 rounded text-[10px] font-montserrat uppercase tracking-[0.16em] font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  <span>View All ({tiles.length})</span>
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
      <div className="hidden md:grid grid-cols-4 grid-rows-2 gap-3 sm:gap-3.5 lg:gap-4 h-[450px] lg:h-[510px] xl:h-[550px] rounded-xs bg-transparent">
        {/* 1. Large Main Slab Photo (Left Side: Col 1-2, Row 1-2) */}
        {mainHero && (
          <div className="col-span-2 row-span-2 relative overflow-hidden group bg-stone-100 rounded-xs border border-stone-200/80 shadow-sm transition-all duration-500 hover:ring-2 hover:ring-gold/80">
            <button
              type="button"
              onClick={() => openLightbox(0)}
              aria-label={`Open full screen gallery: ${product.name} - ${mainHero.title}`}
              className="absolute inset-0 w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold z-0"
            >
              <Image
                src={mainHero.src}
                alt={product.galleryAlts?.[mainHero.src] || `${product.name} - ${mainHero.title}`}
                fill
                priority
                sizes="(max-width: 1024px) 50vw, 600px"
                className="object-cover group-hover:scale-105 transition-transform duration-700 ease-[0.16,1,0.3,1]"
              />
            </button>

            {/* Bottom-Left White Slab Size + Thickness Pill */}
            <div className="absolute bottom-3.5 left-3.5 z-10 pointer-events-none">
              <span className="inline-block bg-white/95 text-stone-800 border border-stone-200/80 px-3 py-1.5 rounded text-xs font-montserrat font-medium tracking-wide shadow-sm">
                {slabPillText}
              </span>
            </div>

            {/* Bottom-Right Inspect Slab & Color Button (sibling button, never nested) */}
            <button
              type="button"
              data-open-slab-inspector
              onClick={() => setInspectorOpen(true)}
              className="absolute bottom-3.5 right-3.5 z-20 inline-flex items-center gap-1.5 bg-maroon-deep hover:bg-maroon text-ivory border border-gold/50 px-3 py-1.5 rounded text-[11px] font-montserrat uppercase tracking-[0.14em] font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Pipette className="w-3.5 h-3.5 text-gold shrink-0" aria-hidden="true" />
              <span>Inspect Slab &amp; Color</span>
            </button>
          </div>
        )}

        {/* 2–5. Four Room Photos (Right 2x2 Grid) */}
        {roomTiles.map((tile, idx) => {
          if (!tile) return null;
          const tileIndex = idx + 1;
          const isFourthRoom = idx === 3;
          const targetIdx = tileIndex < tiles.length ? tileIndex : 0;

          return (
            <div
              key={`${tile.src}-${idx}`}
              className="col-span-1 row-span-1 relative overflow-hidden group bg-stone-100 rounded-xs border border-stone-200/80 shadow-sm transition-all duration-500 hover:ring-2 hover:ring-gold/80"
            >
              <button
                type="button"
                onClick={() => openLightbox(targetIdx)}
                aria-label={`Open full screen gallery: ${product.name} - ${tile.title}`}
                className="absolute inset-0 w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold z-0"
              >
                <Image
                  src={tile.src}
                  alt={product.galleryAlts?.[tile.src] || `${product.name} - ${tile.title}`}
                  fill
                  sizes="(max-width: 1024px) 25vw, 300px"
                  className="object-cover group-hover:scale-105 transition-transform duration-700 ease-[0.16,1,0.3,1]"
                />
              </button>

              {/* Top-Left White Space Pill */}
              <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
                <span className="inline-block bg-white/95 text-stone-700 border border-stone-200/80 px-2.5 py-1 rounded text-[10px] font-montserrat uppercase tracking-[0.14em] font-semibold shadow-sm">
                  {tile.badge}
                </span>
              </div>

              {/* Bottom-Right VIEW ALL (N) Badge on 4th Room Photo (sibling button, never nested) */}
              {isFourthRoom && (
                <button
                  type="button"
                  onClick={() => openLightbox(0, "all")}
                  className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 bg-maroon-deep hover:bg-maroon text-ivory px-3.5 py-1.5 rounded text-[10px] font-montserrat uppercase tracking-[0.16em] font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  <span>View All ({tiles.length})</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
      )}

      {/* MOBILE NATIVE SCROLL-SNAP CAROUSEL (screens < 768px) */}
      <div className="block md:hidden relative w-full bg-[#F3EDE4] border border-stone-200/80 rounded-xs overflow-hidden shadow-sm">
        <div className="relative w-full h-[300px]">
        <div
          ref={mobileTrackRef}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={`${product.name} photographs`}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              scrollToMobileSlide(mobileSlide + 1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              scrollToMobileSlide(mobileSlide - 1);
            }
          }}
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.clientWidth <= 0) return;
            const idx = Math.round(el.scrollLeft / el.clientWidth);
            if (idx !== mobileSlide && idx >= 0 && idx < tiles.length) {
              setMobileSlide(idx);
            }
          }}
          className="flex w-full h-full overflow-x-auto snap-x snap-mandatory scrollbar-hide"
        >
          {displayedTiles.map((tile, idx) => {
            const isPrimarySlab = Boolean(tile.isSlab || idx === 0);
            return (
              <div
                key={`mob-${idx}`}
                onClick={() => openLightbox(idx)}
                className={`relative w-full h-full shrink-0 snap-center cursor-pointer ${
                  isPrimarySlab ? "bg-[#F3EDE4]" : "bg-stone-100"
                }`}
              >
                <Image
                  src={tile.src}
                  alt={product.galleryAlts?.[tile.src] || `${product.name} - ${tile.title}`}
                  fill
                  priority={idx === 0}
                  sizes="100vw"
                  className={isPrimarySlab ? "object-contain p-1" : "object-cover"}
                />
              </div>
            );
          })}
        </div>

        {/* Mobile Next / Prev Arrows (44×44 touch targets) */}
        <button
          type="button"
          onClick={() => scrollToMobileSlide(mobileSlide - 1)}
          aria-label="Previous photo"
          className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/90 text-stone-800 flex items-center justify-center border border-stone-200 shadow-sm active:scale-95 transition-transform"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => scrollToMobileSlide(mobileSlide + 1)}
          aria-label="Next photo"
          className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/90 text-stone-800 flex items-center justify-center border border-stone-200 shadow-sm active:scale-95 transition-transform"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
        </div>

        {/* Gallery information bar: reserves its own space so specifications, inspect action, and counter never overlap */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-2 bg-white border-t border-stone-200/80">
          <span
            data-gallery-measure
            className="min-w-0 flex-1 basis-[10rem] text-[12px] leading-snug font-montserrat font-medium tracking-wide text-stone-800"
          >
            {activeMobileTile && (activeMobileTile.isSlab || mobileSlide === 0)
              ? slabPillText
              : activeMobileTile?.badge}
          </span>
          <div className="shrink-0 flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              data-open-slab-inspector-mobile
              onClick={() => setInspectorOpen(true)}
              aria-label={`Inspect ${product.name} slab texture and color codes`}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-white hover:bg-stone-50 text-maroon-deep border border-maroon-deep/40 px-2.5 py-2 rounded text-[11px] font-montserrat uppercase tracking-[0.12em] font-semibold shadow-sm active:scale-95 transition-transform"
            >
              <Pipette className="w-3.5 h-3.5 text-maroon-deep shrink-0" aria-hidden="true" />
              <span>Inspect</span>
            </button>
            <button
              type="button"
              data-gallery-counter
              onClick={() => openLightbox(mobileSlide, "all")}
              aria-label={`${galleryCounterText} — Open all photos`}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-maroon-deep hover:bg-maroon text-ivory px-3 py-2 rounded text-[11px] font-montserrat uppercase tracking-[0.14em] font-semibold shadow-sm active:scale-95 transition-transform"
            >
              <Grid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{galleryCounterText}</span>
            </button>
          </div>
        </div>
      </div>

      {/* FULL-SCREEN ARCHITECTURAL LIGHTBOX MODAL (PORTAL TO BODY) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {lightboxIndex !== null && (
              <motion.div
                ref={lightboxDialogRef}
                role="dialog"
                aria-modal="true"
                aria-label={`${product.name} Image Gallery`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed inset-0 h-screen-dvh z-[99999] bg-black/95 backdrop-blur-md flex flex-col justify-between p-3 sm:p-6"
                style={{
                  zIndex: 999999,
                  paddingTop: "calc(0.75rem + env(safe-area-inset-top, 0px))",
                  paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
                }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeLightbox();
                }}
              >
                {/* Top Toolbar with High-Affordance Back & Close Buttons */}
                <div className="flex items-center justify-between z-20 border-b border-[#DDB62B]/30 pb-3 gap-2">
                  <button
                    ref={lightboxCloseBtnRef}
                    type="button"
                    onClick={closeLightbox}
                    className="min-h-[44px] inline-flex items-center gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-maroon-deep hover:bg-maroon text-ivory border border-[#DDB62B]/70 shadow-2xl text-[11px] sm:text-xs font-montserrat uppercase tracking-wider font-semibold backdrop-blur-md transition-all hover:scale-105 active:scale-95 shrink-0 rounded-xs ring-1 ring-[#DDB62B]/40 hover:ring-gold"
                    title="Return to Product Details"
                  >
                    <ArrowLeft className="w-4 h-4 text-gold shrink-0" />
                    <span>
                      Back<span className="hidden sm:inline"> to Product Page</span>
                    </span>
                  </button>

                  {/* Center Title & Counter */}
                  <div className="hidden sm:block text-center flex-1 px-4 truncate">
                    <span className="text-[10px] font-montserrat uppercase tracking-[0.2em] text-gold block">
                      {lightboxMode === "all"
                        ? `All Photos · ${product.name}`
                        : `${displayedTiles[lightboxIndex].category} · ${product.name}`}
                    </span>
                    <h3 className="font-marcellus text-base sm:text-lg text-white truncate max-w-md mx-auto">
                      {lightboxMode === "all"
                        ? `${displayedTiles.length} Photos & Applications`
                        : `${displayedTiles[lightboxIndex].title} (${lightboxIndex + 1}/${displayedTiles.length})`}
                    </h3>
                  </div>

                  {/* Right Controls: Backlight toggle, Inspect Slab, All Photos toggle, Zoom & Close Button */}
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    {hasBacklight && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={backlightOn}
                        data-lightbox-backlight-toggle
                        onClick={() => setBacklightOn((prev) => !prev)}
                        className={`min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded border text-[11px] sm:text-xs font-montserrat uppercase tracking-wider font-semibold transition-colors cursor-pointer shrink-0 ${
                          backlightOn
                            ? "bg-gold text-maroon-deep border-gold"
                            : "bg-stone-900 hover:bg-stone-800 text-white border-[#DDB62B]/40"
                        }`}
                        title={backlightOn ? "Switch to Natural Light (OFF)" : "Switch to Backlight (ON)"}
                      >
                        <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="hidden sm:inline">
                          {backlightOn ? "Light ON" : "Light OFF"}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      data-lightbox-open-inspector
                      onClick={() => {
                        setLightboxIndex(null);
                        setLightboxMode("single");
                        setZoomLevel(1);
                        setInspectorOpen(true);
                      }}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 bg-maroon-deep hover:bg-maroon text-ivory rounded border border-[#DDB62B]/60 text-[11px] sm:text-xs font-montserrat uppercase tracking-wider font-semibold transition-colors cursor-pointer shrink-0"
                      title="Open Full-Screen Slab Inspector & Color Picker"
                    >
                      <Pipette className="w-4 h-4 text-gold shrink-0" />
                      <span className="hidden sm:inline">Inspect Slab</span>
                    </button>

                    <button
                      type="button"
                      data-lightbox-mode-toggle
                      onClick={() => {
                        setZoomLevel(1);
                        setLightboxMode((m) => (m === "all" ? "single" : "all"));
                      }}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 bg-stone-900 hover:bg-stone-800 text-white hover:text-gold rounded border border-[#DDB62B]/40 text-[11px] sm:text-xs font-montserrat uppercase tracking-wider font-semibold transition-colors cursor-pointer shrink-0"
                      title={lightboxMode === "all" ? "View Single Image" : `View All ${tiles.length} Photos`}
                    >
                      <Grid className="w-4 h-4 text-gold shrink-0" />
                      <span className="hidden sm:inline">
                        {lightboxMode === "all" ? "Single View" : `All Photos (${tiles.length})`}
                      </span>
                    </button>

                    {lightboxMode === "single" && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setZoomLevel((z) => Math.max(1, z - 0.25))
                          }
                          disabled={zoomLevel <= 1}
                          aria-label="Zoom out"
                          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-white rounded border border-white/20 transition-colors"
                          title="Zoom Out"
                        >
                          <ZoomOut className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setZoomLevel((z) => Math.min(2.5, z + 0.25))
                          }
                          disabled={zoomLevel >= 2.5}
                          aria-label="Zoom in"
                          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-white rounded border border-white/20 transition-colors"
                          title="Zoom In"
                        >
                          <ZoomIn className="w-4 h-4 text-gold" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={closeLightbox}
                      aria-label="Close lightbox"
                      className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-stone-900 hover:bg-stone-800 text-white hover:text-gold rounded border border-[#DDB62B]/40 text-[11px] sm:text-xs font-montserrat uppercase tracking-wider font-semibold transition-all ml-0.5 shrink-0 active:scale-95"
                      title="Close (Esc)"
                    >
                      <X className="w-4 h-4 text-gold" />
                      <span className="hidden sm:inline">Close</span>
                    </button>
                  </div>
                </div>

                {lightboxMode === "all" ? (
                  /* ALL PHOTOS VERTICALLY SCROLLABLE VIEW (shows every slab + use-case image!) */
                  <div
                    data-lightbox-all-grid
                    data-lenis-prevent="true"
                    onWheel={(e) => e.stopPropagation()}
                    className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-4 px-1 sm:px-4 luxury-scrollbar"
                  >
                    <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 pb-6">
                      {displayedTiles.map((tile, idx) => {
                        const isSlab = Boolean(tile.isSlab || idx === 0);
                        return (
                          <button
                            key={`all-${idx}`}
                            type="button"
                            data-lightbox-all-item
                            onClick={() => {
                              setLightboxIndex(idx);
                              setLightboxMode("single");
                              setZoomLevel(1);
                            }}
                            className={`group text-left bg-stone-900 border border-[#DDB62B]/35 hover:border-gold rounded-xs overflow-hidden transition-all cursor-pointer flex flex-col ${
                              isSlab ? "md:col-span-2" : ""
                            }`}
                          >
                            <div
                              className={`relative w-full overflow-hidden ${
                                isSlab
                                  ? "aspect-[16/10] max-h-[60vh] bg-[#F3EDE4]"
                                  : "aspect-[16/10] bg-stone-950"
                              }`}
                            >
                              <Image
                                src={tile.src}
                                alt={
                                  product.galleryAlts?.[tile.src] ||
                                  `${product.name} - ${tile.title}`
                                }
                                fill
                                sizes={isSlab ? "(max-width: 1024px) 100vw, 1024px" : "(max-width: 768px) 100vw, 512px"}
                                className={
                                  isSlab
                                    ? "object-contain p-2 group-hover:scale-[1.02] transition-transform duration-300"
                                    : "object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                }
                              />
                              <span className="absolute top-2.5 left-2.5 bg-black/75 text-gold border border-[#DDB62B]/50 px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-[0.14em] font-semibold">
                                {idx + 1} / {tiles.length} · {tile.badge}
                              </span>
                            </div>
                            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-stone-950/90 border-t border-white/10">
                              <span className="font-marcellus text-sm text-ivory">
                                {tile.title}
                              </span>
                              <span className="font-montserrat text-[10px] uppercase tracking-wider text-gold shrink-0">
                                Inspect →
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Main Stage Image (Swipe left/right on touch OR scroll wheel/trackpad to step through all images) */}
                    <div
                      className="relative flex-1 flex items-center justify-center my-3 sm:my-4 overflow-hidden cursor-zoom-out"
                      data-lenis-prevent="true"
                      onWheel={(e) => {
                        e.stopPropagation();
                        if (zoomLevel > 1) return;
                        const now = Date.now();
                        if (now - lastWheelNavRef.current < 280) return;
                        const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
                        if (Math.abs(delta) < 12) return;
                        lastWheelNavRef.current = now;
                        if (delta > 0) nextLightbox();
                        else prevLightbox();
                      }}
                      onTouchStart={(e) => {
                        if (zoomLevel <= 1) lightboxTouchStartXRef.current = e.touches[0]?.clientX ?? null;
                      }}
                      onTouchEnd={(e) => {
                        if (lightboxTouchStartXRef.current === null || zoomLevel > 1) return;
                        const dx = (e.changedTouches[0]?.clientX ?? 0) - lightboxTouchStartXRef.current;
                        lightboxTouchStartXRef.current = null;
                        if (dx < -45) nextLightbox();
                        else if (dx > 45) prevLightbox();
                      }}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) closeLightbox();
                      }}
                    >
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={displayedTiles[lightboxIndex].src}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: zoomLevel }}
                          exit={{ opacity: 0, scale: 1.05 }}
                          transition={{ duration: 0.3 }}
                          className="relative w-full h-full max-w-6xl max-h-[75vh] cursor-default"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Image
                            src={displayedTiles[lightboxIndex].src}
                            alt={product.galleryAlts?.[displayedTiles[lightboxIndex].src] || `${product.name} - ${displayedTiles[lightboxIndex].title}`}
                            fill
                            sizes="100vw"
                            className="object-contain drop-shadow-2xl"
                            priority
                          />
                        </motion.div>
                      </AnimatePresence>

                      <button
                        type="button"
                        aria-label="Previous Image"
                        onClick={(e) => {
                          e.stopPropagation();
                          prevLightbox();
                        }}
                        className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-black/90 text-white hover:text-gold border border-white/20 hover:border-gold flex items-center justify-center backdrop-blur-sm transition-all"
                        title="Previous Image"
                      >
                        <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                      </button>

                      <button
                        type="button"
                        aria-label="Next Image"
                        onClick={(e) => {
                          e.stopPropagation();
                          nextLightbox();
                        }}
                        className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-black/90 text-white hover:text-gold border border-white/20 hover:border-gold flex items-center justify-center backdrop-blur-sm transition-all"
                        title="Next Image"
                      >
                        <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                      </button>
                    </div>

                    {/* Bottom Thumbnails Strip (all tiles.length images) */}
                    <div className="z-20 border-t border-gold/25 pt-2.5 sm:pt-3 flex items-center justify-between gap-3 overflow-x-auto pb-1">
                      <button
                        type="button"
                        onClick={closeLightbox}
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white border border-white/25 text-[11px] font-montserrat uppercase tracking-wider rounded-xs shrink-0 transition-colors"
                      >
                        <ArrowLeft className="w-3 h-3 text-gold" />
                        <span>Return to Page</span>
                      </button>

                      <div className="flex items-center justify-center gap-2 mx-auto overflow-x-auto py-1">
                        {displayedTiles.map((tile, idx) => {
                          const isActive = idx === lightboxIndex;
                          return (
                            <button
                              key={`thumb-${idx}`}
                              ref={(el) => {
                                thumbRefs.current[idx] = el;
                              }}
                              type="button"
                              onClick={() => {
                                setLightboxIndex(idx);
                                setZoomLevel(1);
                              }}
                              className={`relative w-14 h-10 sm:w-20 sm:h-14 rounded-xs overflow-hidden shrink-0 border transition-all ${
                                isActive
                                  ? "border-gold ring-2 ring-gold/50 scale-105"
                                  : "border-white/20 opacity-60 hover:opacity-100"
                              }`}
                            >
                              <Image
                                src={tile.src}
                                alt={tile.title}
                                fill
                                sizes="80px"
                                className="object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>

                      <span className="hidden sm:block text-[10px] font-montserrat uppercase text-stone-400 tracking-wider shrink-0">
                        Scroll or Esc
                      </span>
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* FULL-SCREEN ARCHITECTURAL SLAB INSPECTOR & COLOR PICKER */}
      <SlabInspectorModal
        product={product}
        isOpen={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        initialBacklightOn={backlightOn}
      />
    </div>
  );
}
