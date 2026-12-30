"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { createPortal } from "react-dom";
import {
  X,
  ZoomIn,
  ZoomOut,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  PhoneCall,
  Lightbulb,
} from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { getWhatsAppUrl } from "@/lib/config";
import {
  buildGalleryItems,
  interleaveGalleryItems,
  GALLERY_CATEGORIES,
  GALLERY_MATERIAL_FILTERS,
  GalleryCategory,
  GalleryItem,
  GalleryMaterialFilter,
} from "@/lib/gallery/buildGalleryItems";

const ITEMS_PER_PAGE = 24;

function getPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export default function GalleryPage() {
  const [selectedMaterial, setSelectedMaterial] = useState<GalleryMaterialFilter>("All");
  const [selectedCategory, setSelectedCategory] = useState<GalleryCategory>("All");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [mounted, setMounted] = useState<boolean>(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState<boolean>(false);

  const lightboxTouchStartXRef = React.useRef<number | null>(null);
  const savedScrollYRef = React.useRef<number>(0);
  const lightboxRef = React.useRef<HTMLDivElement>(null);
  const mobileCloseBtnRef = React.useRef<HTMLButtonElement>(null);
  const desktopCloseBtnRef = React.useRef<HTMLButtonElement>(null);
  const prevFocusedRef = React.useRef<HTMLElement | null>(null);
  const gridTopRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Build complete gallery inventory from all 91 products (46 Natural + 45 Semi-Precious incl. backlit ON) + specialty
  const allItems = useMemo(() => buildGalleryItems(PRODUCTS), []);

  // Material-scoped list used for accurate category badge counts
  const materialItems = useMemo(() => {
    if (selectedMaterial === "All") return allItems;
    return allItems.filter((item) => item.materialGroup === selectedMaterial);
  }, [allItems, selectedMaterial]);

  // Deterministically interleave filtered list so similar stones/colors/use-cases never sit adjacent
  const filteredItems = useMemo(() => {
    const scoped =
      selectedCategory === "All"
        ? materialItems
        : materialItems.filter((item) => item.category === selectedCategory);
    return interleaveGalleryItems(scoped);
  }, [materialItems, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const pageItems = useMemo(
    () => filteredItems.slice(startIndex, startIndex + ITEMS_PER_PAGE),
    [filteredItems, startIndex]
  );

  const handleMaterialChange = (next: GalleryMaterialFilter) => {
    setSelectedMaterial(next);
    setCurrentPage(1);
  };

  const handleCategoryChange = (next: GalleryCategory) => {
    setSelectedCategory(next);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    const target = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(target);
    window.requestAnimationFrame(() => {
      if (gridTopRef.current) {
        const top = gridTopRef.current.getBoundingClientRect().top + window.scrollY - 96;
        if (typeof window !== "undefined" && (window as any).__lenis) {
          (window as any).__lenis.scrollTo(Math.max(0, top), { immediate: true });
        } else {
          window.scrollTo({ top: Math.max(0, top), behavior: "instant" as ScrollBehavior });
        }
      }
    });
  };

  const openGalleryLightbox = (item: GalleryItem) => {
    prevFocusedRef.current = document.activeElement as HTMLElement | null;
    savedScrollYRef.current = window.scrollY || document.documentElement.scrollTop || 0;
    if (typeof window !== "undefined" && (window as any).__lenis) {
      (window as any).__lenis.stop();
    }
    setActiveItem(item);
    setZoomLevel(1);
    setMobileDetailsOpen(false);
  };

  const closeGalleryLightbox = useCallback(() => {
    const restoreY = savedScrollYRef.current;
    const prevEl = prevFocusedRef.current;
    document.body.style.overflow = "";
    document.body.classList.remove("lightbox-active");
    document.body.classList.remove("mobile-sheet-open");
    setActiveItem(null);
    setZoomLevel(1);
    setMobileDetailsOpen(false);
    window.requestAnimationFrame(() => {
      if (typeof window !== "undefined" && (window as any).__lenis) {
        (window as any).__lenis.start();
        (window as any).__lenis.scrollTo(restoreY, { immediate: true });
      } else {
        window.scrollTo({ top: restoreY, behavior: "instant" as ScrollBehavior });
      }
      prevEl?.focus?.();
    });
  }, []);

  // Lightbox index tracking across the full filtered list
  const currentIndex = activeItem ? filteredItems.findIndex((it) => it.id === activeItem.id) : -1;

  const handlePrev = useCallback(() => {
    if (filteredItems.length === 0) return;
    if (currentIndex > 0) {
      setActiveItem(filteredItems[currentIndex - 1]);
    } else {
      setActiveItem(filteredItems[filteredItems.length - 1]);
    }
    setZoomLevel(1);
  }, [currentIndex, filteredItems]);

  const handleNext = useCallback(() => {
    if (filteredItems.length === 0) return;
    if (currentIndex < filteredItems.length - 1) {
      setActiveItem(filteredItems[currentIndex + 1]);
    } else {
      setActiveItem(filteredItems[0]);
    }
    setZoomLevel(1);
  }, [currentIndex, filteredItems]);

  // Keyboard navigation + focus trap + body scroll lock & chrome suppression while lightbox is open
  useEffect(() => {
    if (!activeItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("lightbox-active");
    document.body.classList.add("mobile-sheet-open");
    const focusTimer = window.setTimeout(() => {
      if (window.innerWidth >= 1024) {
        desktopCloseBtnRef.current?.focus();
      } else {
        mobileCloseBtnRef.current?.focus();
      }
    }, 50);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeGalleryLightbox();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      } else if (e.key === "ArrowRight") {
        handleNext();
      } else if (e.key === "Tab" && lightboxRef.current) {
        const focusables = Array.from(
          lightboxRef.current.querySelectorAll<HTMLElement>(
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
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove("lightbox-active");
      document.body.classList.remove("mobile-sheet-open");
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeItem, handlePrev, handleNext, closeGalleryLightbox]);

  const pageNumbers = useMemo(() => getPageNumbers(safePage, totalPages), [safePage, totalPages]);

  return (
    <div className="min-h-screen bg-ivory text-maroon pt-24 sm:pt-28 md:pt-32 pb-32 select-none relative overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
            <span className="font-montserrat font-semibold text-xs sm:text-sm uppercase tracking-[0.3em] text-maroon">
              Architectural Portfolio & Gallery
            </span>
          </div>
          <h1 className="font-marcellus text-3xl sm:text-5xl lg:text-6xl text-maroon">
            Curated Stone Installations
          </h1>
          <p className="font-poppins text-xs sm:text-sm text-stone-700 mt-4 leading-relaxed">
            Explore curated visualisations and slabs across marble, quartzite, travertine, and semi-precious gemstones — mixed across flooring, kitchens, bathrooms, table tops, wall cladding, and hospitality interiors.
          </p>
        </div>

        {/* Material Filter Row */}
        <div
          ref={gridTopRef}
          className="flex flex-wrap justify-center gap-2 mb-4"
          role="group"
          aria-label="Filter gallery by material collection"
        >
          {GALLERY_MATERIAL_FILTERS.map((mat) => {
            const count =
              mat.id === "All"
                ? allItems.length
                : allItems.filter((i) => i.materialGroup === mat.id).length;
            const isSelected = selectedMaterial === mat.id;
            return (
              <button
                key={mat.id}
                type="button"
                data-gallery-material-filter={mat.id}
                aria-pressed={isSelected}
                onClick={() => handleMaterialChange(mat.id)}
                className={`min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-montserrat uppercase tracking-[0.14em] border transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? "bg-maroon-deep text-ivory border-gold font-semibold shadow-xs"
                    : "bg-ivory text-maroon border-[#DDB62B]/40 hover:border-maroon"
                }`}
              >
                <span>{mat.label}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-xs font-semibold ${
                    isSelected ? "bg-gold/25 text-gold" : "bg-stone-200/70 text-stone-700"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Use-Case Category Pills */}
        <div
          className="flex flex-nowrap overflow-x-auto scrollbar-hide snap-x justify-start sm:flex-wrap sm:justify-center gap-2 pb-2 sm:pb-0 mb-8 sm:mb-10"
          role="group"
          aria-label="Filter gallery by use case"
        >
          {GALLERY_CATEGORIES.map((cat) => {
            const count =
              cat === "All"
                ? materialItems.length
                : materialItems.filter((i) => i.category === cat).length;

            const isSelected = selectedCategory === cat;

            return (
              <button
                key={cat}
                type="button"
                data-gallery-category-filter={cat}
                aria-pressed={isSelected}
                onClick={() => handleCategoryChange(cat)}
                className={`snap-start shrink-0 min-h-[44px] sm:min-h-0 px-3.5 sm:px-4 py-2 text-xs font-montserrat uppercase tracking-[0.14em] border transition-colors active:scale-95 rounded-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? "bg-maroon text-gold border-gold font-semibold shadow-xs"
                    : "bg-white text-stone-700 font-medium border-[#DDB62B]/35 hover:border-gold hover:text-maroon"
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-xs font-semibold ${
                    isSelected ? "bg-gold/25 text-gold" : "bg-stone-100 text-stone-700"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 text-xs font-montserrat text-stone-700">
          <span data-gallery-summary>
            Showing{" "}
            <strong className="text-maroon-deep">
              {filteredItems.length === 0 ? 0 : startIndex + 1}–
              {Math.min(startIndex + ITEMS_PER_PAGE, filteredItems.length)}
            </strong>{" "}
            of <strong className="text-maroon-deep">{filteredItems.length}</strong> curated views
          </span>
          {(selectedCategory !== "All" || selectedMaterial !== "All") && (
            <button
              type="button"
              onClick={() => {
                setSelectedMaterial("All");
                setSelectedCategory("All");
                setCurrentPage(1);
              }}
              className="text-[11px] uppercase tracking-wider text-maroon hover:text-maroon-deep underline underline-offset-4 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Clean Native CSS Grid (no layout animation orphans / zero blank holes) */}
        {pageItems.length === 0 ? (
          <div className="py-16 px-6 text-center bg-white border border-gold/30">
            <p className="font-poppins text-sm text-stone-700">
              No gallery views match the selected filter combination.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedMaterial("All");
                setSelectedCategory("All");
                setCurrentPage(1);
              }}
              className="mt-4 min-h-[44px] px-5 py-2.5 bg-maroon-deep text-ivory border border-gold text-xs font-montserrat uppercase tracking-[0.16em] font-semibold cursor-pointer"
            >
              Show All Surfaces
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {pageItems.map((item, idx) => (
              <article
                key={item.id}
                data-gallery-card
                data-gallery-category={item.category}
                data-gallery-material={item.materialGroup}
                data-gallery-slug={item.productSlug || ""}
                className="group relative bg-white border border-gold/30 rounded-xs overflow-hidden shadow-sm hover:border-gold hover:shadow-xl transition-all duration-300 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => openGalleryLightbox(item)}
                  aria-label={`Inspect ${item.title}`}
                  className="text-left flex flex-col flex-1 w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  {/* Image Container */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-900">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      priority={safePage === 1 && idx < 3}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 ease-[0.16,1,0.3,1] group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300" />

                    {/* Hover Zoom Badge */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                      <div className="w-11 h-11 rounded-full bg-black/80 text-gold border border-gold/60 backdrop-blur-md flex items-center justify-center shadow-xl">
                        <ZoomIn className="w-5 h-5 text-gold" />
                      </div>
                    </div>

                    {/* Top Category & Optional Backlit Badge */}
                    <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
                      <span className="bg-[#300C16]/90 text-gold text-[10px] font-montserrat uppercase tracking-wider px-2.5 py-1 border border-[#DDB62B]/40 backdrop-blur-xs font-semibold shadow-xs">
                        {item.category}
                      </span>
                      {item.isBacklit && (
                        <span className="inline-flex items-center gap-1 bg-gold text-maroon-deep text-[10px] font-montserrat uppercase tracking-wider px-2 py-1 border border-maroon-deep/30 font-semibold shadow-xs">
                          <Lightbulb className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Backlit</span>
                        </span>
                      )}
                    </div>

                    {/* Maximize Icon */}
                    {!item.isBacklit && (
                      <div className="absolute top-3 right-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        <div className="p-1.5 rounded-full bg-black/60 text-white border border-white/20 backdrop-blur-sm">
                          <Maximize2 className="w-3.5 h-3.5 text-gold" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Caption Bar */}
                  <div className="p-5 flex-1 flex flex-col justify-between w-full">
                    <div>
                      <span className="font-raleway text-[10px] uppercase tracking-[0.2em] text-maroon font-semibold block">
                        {item.stoneUsed}
                      </span>
                      <h2 className="font-marcellus text-lg text-maroon group-hover:text-maroon-deep transition-colors mt-0.5 leading-snug">
                        {item.title}
                      </h2>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gold/15 flex items-center justify-between gap-3 text-[11px] font-poppins text-stone-700 w-full">
                      <span className="truncate">{item.location}</span>
                      <span className="font-montserrat text-[10px] text-maroon font-semibold uppercase tracking-wider shrink-0 text-right max-w-[50%] truncate">
                        {item.projectType.split("&")[0].trim()}
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <nav
            aria-label="Gallery pages"
            className="mt-12 flex flex-wrap items-center justify-center gap-2"
          >
            <button
              type="button"
              onClick={() => handlePageChange(safePage - 1)}
              disabled={safePage === 1}
              aria-label="Previous gallery page"
              className="min-h-[44px] px-4 py-2 border border-[#DDB62B]/40 bg-white text-maroon font-montserrat text-xs uppercase tracking-wider font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:border-maroon cursor-pointer inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            {pageNumbers.map((p, idx) =>
              p === "ellipsis" ? (
                <span key={`e-${idx}`} className="px-2 text-stone-600 select-none">
                  …
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePageChange(p)}
                  aria-label={`Page ${p}`}
                  aria-current={safePage === p ? "page" : undefined}
                  className={`min-w-[44px] min-h-[44px] px-3 py-2 border font-montserrat text-xs font-semibold cursor-pointer transition-colors ${
                    safePage === p
                      ? "bg-maroon-deep text-gold border-gold"
                      : "bg-white text-maroon border-[#DDB62B]/35 hover:border-maroon"
                  }`}
                >
                  {p}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => handlePageChange(safePage + 1)}
              disabled={safePage === totalPages}
              aria-label="Next gallery page"
              className="min-h-[44px] px-4 py-2 border border-[#DDB62B]/40 bg-white text-maroon font-montserrat text-xs uppercase tracking-wider font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:border-maroon cursor-pointer inline-flex items-center gap-1"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </nav>
        )}

        {/* Full-Screen Lightbox Modal */}
        {mounted &&
          activeItem &&
          createPortal(
            <div
              ref={lightboxRef}
              id="gallery-lightbox-overlay"
              role="dialog"
              aria-modal="true"
              aria-label={activeItem.title}
              style={{
                zIndex: 999999,
                paddingTop: "calc(0.75rem + env(safe-area-inset-top, 0px))",
                paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
              }}
              className="fixed inset-0 flex items-center justify-center p-3 sm:p-6 lg:p-8 bg-black/92 backdrop-blur-md select-none"
            >
              {/* Backdrop click to close */}
              <div className="absolute inset-0 cursor-pointer" onClick={closeGalleryLightbox} />

              <div className="relative z-10 max-w-5xl w-full bg-maroon-deep text-ivory border-2 border-gold shadow-2xl overflow-hidden rounded-xs flex flex-col lg:flex-row max-h-[92dvh]">
                {/* Image Section (Left) — swipe left/right on touch devices */}
                <div
                  className="relative lg:w-7/12 bg-black flex items-center justify-center min-h-[48dvh] sm:min-h-[440px] lg:min-h-[560px] overflow-hidden"
                  onTouchStart={(e) => {
                    if (zoomLevel <= 1) lightboxTouchStartXRef.current = e.touches[0]?.clientX ?? null;
                  }}
                  onTouchEnd={(e) => {
                    if (lightboxTouchStartXRef.current === null || zoomLevel > 1) return;
                    const dx = (e.changedTouches[0]?.clientX ?? 0) - lightboxTouchStartXRef.current;
                    lightboxTouchStartXRef.current = null;
                    if (dx < -45) handleNext();
                    else if (dx > 45) handlePrev();
                  }}
                >
                  <div
                    className="relative w-full h-full min-h-[48dvh] sm:min-h-[440px] lg:min-h-[560px] transition-transform duration-300 flex items-center justify-center"
                    style={{ transform: `scale(${zoomLevel})` }}
                  >
                    <Image
                      src={activeItem.image}
                      alt={activeItem.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 60vw"
                      className="object-contain"
                      priority
                    />
                  </div>

                  {/* Mobile Top-Right Close Button */}
                  <button
                    ref={mobileCloseBtnRef}
                    type="button"
                    onClick={closeGalleryLightbox}
                    aria-label="Close Lightbox"
                    className="lg:hidden absolute top-3 right-3 z-20 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/70 text-ivory border border-[#DDB62B]/50"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {/* Zoom Controls */}
                  <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-20 flex items-center gap-1.5 sm:gap-2 bg-black/70 backdrop-blur-sm border border-[#DDB62B]/40 px-2 py-1 rounded-xs">
                    <button
                      type="button"
                      onClick={() => setZoomLevel((z) => Math.max(1, z - 0.25))}
                      disabled={zoomLevel <= 1}
                      aria-label="Zoom out"
                      className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1 text-ivory hover:text-gold disabled:opacity-30"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <span className="text-[10px] font-montserrat text-gold min-w-[35px] text-center">
                      {Math.round(zoomLevel * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.25))}
                      disabled={zoomLevel >= 2.5}
                      aria-label="Zoom in"
                      className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1 text-ivory hover:text-gold disabled:opacity-30"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Mobile Details Toggle Pill */}
                  <button
                    type="button"
                    onClick={() => setMobileDetailsOpen((prev) => !prev)}
                    aria-expanded={mobileDetailsOpen}
                    className="lg:hidden absolute bottom-3 right-3 z-20 min-h-[44px] px-3 py-2 bg-[#300C16]/90 border border-[#DDB62B]/50 text-gold text-[10px] font-montserrat uppercase tracking-wider font-semibold"
                  >
                    {mobileDetailsOpen ? "Hide Details" : "Details & Enquiry"}
                  </button>

                  {/* Left / Right Nav Arrows */}
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous image"
                    className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-black/85 text-ivory hover:text-gold border border-[#DDB62B]/40 flex items-center justify-center transition-all"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next image"
                    className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-black/85 text-ivory hover:text-gold border border-[#DDB62B]/40 flex items-center justify-center transition-all"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Metadata & Actions */}
                <div
                  className={`${
                    mobileDetailsOpen ? "flex" : "hidden lg:flex"
                  } relative lg:w-5/12 p-5 sm:p-8 flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#DDB62B]/30 bg-maroon-deep overflow-y-auto overscroll-contain max-h-[42dvh] lg:max-h-none`}
                >
                  {/* Desktop Close Button */}
                  <button
                    ref={desktopCloseBtnRef}
                    type="button"
                    onClick={closeGalleryLightbox}
                    aria-label="Close Lightbox"
                    className="hidden lg:flex absolute top-3 right-3 z-20 min-w-[44px] min-h-[44px] items-center justify-center p-2 rounded-full bg-black/50 text-ivory hover:text-gold border border-[#DDB62B]/40 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2 pr-12">
                      <span className="px-2.5 py-0.5 bg-gold/20 text-gold text-[10px] font-montserrat uppercase tracking-[0.16em] font-semibold border border-gold/40">
                        {activeItem.category}
                      </span>
                      {activeItem.isBacklit && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gold text-maroon-deep text-[10px] font-montserrat uppercase tracking-[0.14em] font-semibold">
                          <Lightbulb className="w-3 h-3" aria-hidden="true" />
                          Backlit
                        </span>
                      )}
                      <span className="text-[11px] font-montserrat text-stone-300">
                        {currentIndex + 1} of {filteredItems.length}
                      </span>
                    </div>

                    <h3 className="font-marcellus text-2xl sm:text-3xl text-ivory">
                      {activeItem.title}
                    </h3>

                    <div className="mt-6 space-y-3 font-poppins text-xs divide-y divide-gold/20">
                      <div className="pt-2">
                        <span className="font-raleway text-ivory/70 uppercase block text-[10px]">
                          Collection / Stone:
                        </span>
                        <span className="font-montserrat font-medium text-gold text-sm block">
                          {activeItem.stoneUsed}
                        </span>
                        <span className="text-ivory/80 text-[11px]">
                          {activeItem.materialGroup} · {activeItem.subCategory}
                        </span>
                      </div>
                      <div className="pt-2">
                        <span className="font-raleway text-ivory/70 uppercase block text-[10px]">
                          Location / Context:
                        </span>
                        <span className="text-ivory">{activeItem.location}</span>
                      </div>
                      <div className="pt-2">
                        <span className="font-raleway text-ivory/70 uppercase block text-[10px]">
                          Architectural Scope:
                        </span>
                        <span className="text-ivory">{activeItem.projectType}</span>
                      </div>
                      {activeItem.dimensions && (
                        <div className="pt-2">
                          <span className="font-raleway text-ivory/70 uppercase block text-[10px]">
                            Slab Dimensions & Profile:
                          </span>
                          <span className="text-gold font-medium">{activeItem.dimensions}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="pt-6 mt-6 border-t border-gold/30 space-y-2.5">
                    {activeItem.productSlug && (
                      <Link
                        href={`/products/${activeItem.productSlug}`}
                        onClick={() => setActiveItem(null)}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-gold hover:bg-gold-light text-maroon-deep font-montserrat uppercase tracking-[0.16em] text-xs font-semibold py-3 px-4 border border-gold transition-colors"
                      >
                        <span>Explore {activeItem.stoneUsed}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-maroon-deep" />
                      </Link>
                    )}

                    <a
                      href={getWhatsAppUrl(
                        `Hello INTIOSS, I saw the ${activeItem.title} in your gallery and would like to discuss a similar execution for my project.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-maroon-light/60 hover:bg-maroon-light text-ivory hover:text-gold font-montserrat uppercase tracking-[0.16em] text-xs font-semibold py-2.5 px-4 border border-gold/40 transition-colors"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-gold" />
                      <span>Inquire on WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={closeGalleryLightbox}
                      className="w-full min-h-[44px] text-center text-xs font-montserrat uppercase tracking-wider text-stone-300 hover:text-white py-1 transition-colors cursor-pointer"
                    >
                      &larr; Back to Gallery
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    </div>
  );
}
