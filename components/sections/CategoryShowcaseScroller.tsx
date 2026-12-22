"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowUpRight,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Layers,
  Compass,
  Wrench,
  ShieldCheck,
  Check,
} from "lucide-react";
import { IntiossHexagon } from "@/components/brand/IntiossHexagon";
import { getTypesForCategory } from "@/data/categoryTypes";

export type ShowcaseTab = "surfaces" | "services";

export interface ShowcaseItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  tag: string;
  href: string;
  stats: string;
  accent: string;
  highlights: string[];
  ctaText: string;
  ctaSecondaryText?: string;
  ctaSecondaryHref?: string;
}

export const SURFACE_CATEGORIES: ShowcaseItem[] = [
  {
    id: "natural-stone",
    title: "Natural Stones",
    subtitle: "Italian Marbles, Quartzites & Onyx",
    description:
      "Hand-selected slabs from Carrara, Greece & Brazil, crafted for timeless architectural expressions.",
    image: "/images/categories/natural-stone.webp",
    tag: "Architectural Slabs",
    href: "/products?category=Natural+Stones",
    stats: "Over 80+ Exotics",
    accent: "from-amber-500/20 via-gold/10 to-transparent",
    highlights: ["Statuario", "Paunazo Quartzite", "Thassos White", "Michael Angelo"],
    ctaText: "Explore Slabs",
    ctaSecondaryText: "Hold Slabs",
    ctaSecondaryHref: "/contact?interest=natural-stone",
  },
  {
    id: "semi-precious",
    title: "Semi-Precious Stones",
    subtitle: "Translucent Gems & Rare Minerals",
    description:
      "Jewels of the earth crafted into backlit monolithic statement surfaces that radiate luminescence.",
    image: "/images/categories/semi-precious-stone.jpg",
    tag: "Jewel Surfaces",
    href: "/products?category=Semi-Precious+Stones",
    stats: "Backlit Radiance",
    accent: "from-purple-500/20 via-pink-500/10 to-transparent",
    highlights: ["Amethyst", "Lapis Lazuli", "Tiger Eye", "Malachite Inlay"],
    ctaText: "Explore Gemstones",
    ctaSecondaryText: "Request Sample",
    ctaSecondaryHref: "/contact?interest=semi-precious",
  },
  {
    id: "table-tops",
    title: "Table Tops",
    subtitle: "Bespoke Monoliths & Statement Dining",
    description:
      "Sculpted stone surfaces and bookmatched slabs engineered into heirloom focal dining centerpieces.",
    image: "/images/categories/table-tops.webp",
    tag: "Custom Furniture",
    href: "/products?category=Exclusive+Table+Tops+%E2%80%94+Stone",
    stats: "Custom Profiles",
    accent: "from-emerald-500/20 via-gold/10 to-transparent",
    highlights: ["Petrified Wood", "Travertine Monoliths", "Bookmatch Tops", "Sculpted Edges"],
    ctaText: "View Table Tops",
    ctaSecondaryText: "Custom Size Order",
    ctaSecondaryHref: "/contact?interest=table-tops",
  },
  {
    id: "stone-veneers",
    title: "Stone Veneers",
    subtitle: "Ultra-Lightweight Flexible Real Stone",
    description:
      "Natural 2mm stone split sheets for curved walls, high-rise facades, and luxury retail cladding.",
    image: "/images/categories/stone-veneers.jpg",
    tag: "Ultra-Thin Cladding",
    href: "/products?category=Stone+Veneers",
    stats: "2mm Flexible",
    accent: "from-blue-500/20 via-cyan-500/10 to-transparent",
    highlights: ["Slate Veneer", "Translucent Backlit", "Flexible 3D Mesh", "Curved Pillars"],
    ctaText: "View Veneers",
    ctaSecondaryText: "Order Swatches",
    ctaSecondaryHref: "/contact?interest=stone-veneers",
  },
  {
    id: "mosaics",
    title: "Mosaics",
    subtitle: "Waterjet Precision & Hand-Cut Intricacy",
    description:
      "Geometric floor medallions, floral wall inlays, and glass-gold bespoke mosaic tapestries.",
    image: "/images/categories/mosaics.jpg",
    tag: "Artisanal Geometry",
    href: "/products?category=Mosaics",
    stats: "CNC Waterjet",
    accent: "from-rose-500/20 via-amber-500/10 to-transparent",
    highlights: ["Glass-Gold Mosaic", "Floral Medallions", "Herringbone Mesh", "Brass Inlay"],
    ctaText: "Explore Mosaics",
    ctaSecondaryText: "Bespoke Pattern",
    ctaSecondaryHref: "/contact?interest=mosaics",
  },
  {
    id: "stone-art",
    title: "Stone Art",
    subtitle: "Hand-Carved Mandirs, Basins & Sculptures",
    description:
      "Museum-grade hand-carved stone basins, monolithic bathtubs, sacred mandirs, and bespoke statues.",
    image: "/images/categories/artefacts.jpg",
    tag: "Master Sculptures",
    href: "/products?category=Stone+Art",
    stats: "Hand-Crafted",
    accent: "from-amber-600/20 via-gold/15 to-transparent",
    highlights: ["Carved Mandirs", "Sculpted Basins", "Solid Bathtubs", "Artisan Columns"],
    ctaText: "Explore Stone Art",
    ctaSecondaryText: "Commission Piece",
    ctaSecondaryHref: "/contact?interest=stone-art",
  },
];

export const SERVICE_DISCIPLINES: ShowcaseItem[] = [
  {
    id: "luxury-civil-contracting",
    title: "Luxury Civil Contracting",
    subtitle: "Structural Subfloors & Acoustic Decoupling",
    description:
      "Turnkey structural retrofitting, moisture barrier subfloors, and monolithic screed casting engineered for heavy architectural stone.",
    image: "/images/services/luxury-civil-contracting.jpg",
    tag: "Turnkey Contracting",
    href: "/services#luxury-civil-contracting",
    stats: "ASTM & IS Tested",
    accent: "from-amber-500/20 via-gold/10 to-transparent",
    highlights: ["Acoustic Decoupling", "Moisture Barrier Screed", "Heavy Stone Subfloor", "Laser Planar Leveling"],
    ctaText: "Contracting Details",
    ctaSecondaryText: "Schedule Site Audit",
    ctaSecondaryHref: "/contact?service=luxury-civil-contracting",
  },
  {
    id: "marble-block-processing",
    title: "Marble Processing",
    subtitle: "Silvassa Factory & Diamond Gangsaw",
    description:
      "Monolithic block squaring, multi-blade gangsaw slicing, and automated vacuum-epoxy netting lines at our 50,000 sq.ft Silvassa Works.",
    image: "/images/services/marble-block-processing.jpg",
    tag: "Industrial Processing",
    href: "/services#marble-block-processing",
    stats: "50,000 Sq.Ft Factory",
    accent: "from-blue-500/20 via-indigo-500/10 to-transparent",
    highlights: ["Diamond Gangsaw Lines", "Vacuum Epoxy Netting", "Planar Calibration", "Resin Chamber Curing"],
    ctaText: "Explore Processing",
    ctaSecondaryText: "Factory Tour",
    ctaSecondaryHref: "/contact?service=marble-block-processing",
  },
  {
    id: "stone-facades",
    title: "Stone Facades & Cladding",
    subtitle: "Engineered Ventilated Facades & Anchor Systems",
    description:
      "Seismic-certified ventilated curtain walls, undercut SS316 anchor brackets, and dry-hung stone engineering for high-rises.",
    image: "/images/services/stone-facades.jpg",
    tag: "Architectural Facades",
    href: "/services#stone-facades",
    stats: "Seismic Certified",
    accent: "from-emerald-500/20 via-gold/10 to-transparent",
    highlights: ["SS316 Undercut Anchors", "Thermal Cavity Insulation", "Wind-Load Engineering", "Dry-Hung Honeycomb Panels"],
    ctaText: "Facade Engineering",
    ctaSecondaryText: "Technical Spec Sheet",
    ctaSecondaryHref: "/contact?service=stone-facades",
  },
  {
    id: "cnc-waterjet",
    title: "CNC & Waterjet Carving",
    subtitle: "5-Axis Robotic 3D Sculpting & Micro-Fluting",
    description:
      "Ultra-high precision robotic stone milling, intricate filigree inlays, waterjet medallion mosaics, and parametric fluted wall claddings.",
    image: "/images/services/cnc-waterjet.jpg",
    tag: "Robotic Precision",
    href: "/services#cnc-waterjet",
    stats: "Sub-Millimeter",
    accent: "from-purple-500/20 via-pink-500/10 to-transparent",
    highlights: ["5-Axis Robotic Milling", "Parametric 3D Fluting", "Bespoke Brass Inlays", "Floral Floor Medallions"],
    ctaText: "Carving Capabilities",
    ctaSecondaryText: "Send CAD / 3D File",
    ctaSecondaryHref: "/contact?service=cnc-waterjet",
  },
  {
    id: "international-stone-sourcing",
    title: "International Stone Sourcing",
    subtitle: "Direct Quarry Inspections across Carrara, Greece & Brazil",
    description:
      "Private client curation, ultrasonic slab integrity testing, and consecutive block reservation straight from mountain quarries.",
    image: "/images/services/international-stone-sourcing.jpg",
    tag: "Global Alliances",
    href: "/services#international-stone-sourcing",
    stats: "Direct Quarry Access",
    accent: "from-amber-600/20 via-gold/15 to-transparent",
    highlights: ["Carrara Calcite Quarries", "Thassos Island Crystals", "Brazilian Exotic Quartzites", "Ultrasonic Defect Testing"],
    ctaText: "Global Sourcing",
    ctaSecondaryText: "Book Quarry Curation",
    ctaSecondaryHref: "/contact?service=international-stone-sourcing",
  },
  {
    id: "stone-restoration-maintenance",
    title: "Restoration & Maintenance (AMC)",
    subtitle: "Italian Diamond Crystallization & Sealant Care",
    description:
      "Specialized lippage removal, diamond pad honing, Italian nano-penetrating sealants, and annual maintenance contracts (AMC).",
    image: "/images/services/amc-services.jpg",
    tag: "Lifetime Preservation",
    href: "/services#stone-restoration-maintenance",
    stats: "Lifetime AMC",
    accent: "from-rose-500/20 via-amber-500/10 to-transparent",
    highlights: ["Diamond Pad Resurfacing", "Italian Crystallization", "Nano Hydrophobic Sealants", "Historic Stone Restoration"],
    ctaText: "Maintenance Plans",
    ctaSecondaryText: "Book Stone Audit",
    ctaSecondaryHref: "/contact?service=stone-restoration-maintenance",
  },
];

export function CategoryShowcaseScroller() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("surfaces");
  const [activeId, setActiveId] = useState<string>("natural-stone");
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [isInView, setIsInView] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const userPausedUntilRef = useRef<number>(0);

  // Active items list based on current tab
  const items = activeTab === "surfaces" ? SURFACE_CATEGORIES : SERVICE_DISCIPLINES;

  // Responsive check
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    handleResize();
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Track viewport visibility so auto-expand only runs while user is looking at this section
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Mobile auto-expand cycle (always keeps 1 card expanded & N-1 collapsed for CLS = 0)
  useEffect(() => {
    if (!isMobile || !isInView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      if (Date.now() < userPausedUntilRef.current) return;
      setActiveId((prev) => {
        const currentIdx = items.findIndex((c) => c.id === prev);
        const nextIdx = (currentIdx + 1) % items.length;
        return items[nextIdx].id;
      });
    }, 4200);

    return () => window.clearInterval(timer);
  }, [isMobile, isInView, items]);

  // When tab changes, reset activeId to the first item of that tab and pause auto-cycle briefly
  const handleTabChange = (newTab: ShowcaseTab) => {
    userPausedUntilRef.current = Date.now() + 10000;
    setActiveTab(newTab);
    const targetItems = newTab === "surfaces" ? SURFACE_CATEGORIES : SERVICE_DISCIPLINES;
    setActiveId(targetItems[0].id);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  };

  // Smooth wheel horizontal scroll on desktop
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (Math.abs(e.deltaY) > 2) {
        const canScrollLeft = track.scrollLeft > 0;
        const canScrollRight = track.scrollLeft < track.scrollWidth - track.clientWidth - 5;
        if ((e.deltaY > 0 && canScrollRight) || (e.deltaY < 0 && canScrollLeft)) {
          e.preventDefault();
          track.scrollBy({ left: e.deltaY * 1.5, behavior: "smooth" });
        }
      }
    };

    track.addEventListener("wheel", onWheel, { passive: false });
    return () => track.removeEventListener("wheel", onWheel);
  }, []);

  // Scroll active into view on mobile or tab switch
  const scrollToItem = useCallback((id: string) => {
    setActiveId(id);
    const track = trackRef.current;
    if (!track) return;
    const itemEl = track.querySelector<HTMLElement>(`[data-item-id="${id}"]`);
    if (itemEl) {
      const containerLeft = track.getBoundingClientRect().left;
      const itemLeft = itemEl.getBoundingClientRect().left;
      const offset = itemLeft - containerLeft - 24;
      track.scrollBy({ left: offset, behavior: "smooth" });
    }
  }, []);

  const nextItem = () => {
    const currentIdx = items.findIndex((c) => c.id === activeId);
    const nextIdx = (currentIdx + 1) % items.length;
    scrollToItem(items[nextIdx].id);
  };

  const prevItem = () => {
    const currentIdx = items.findIndex((c) => c.id === activeId);
    const prevIdx = (currentIdx - 1 + items.length) % items.length;
    scrollToItem(items[prevIdx].id);
  };

  return (
    <section
      ref={containerRef}
      className="relative w-full bg-gradient-to-b from-maroon-deep via-[#421422] to-maroon-deep text-ivory py-16 sm:py-24 overflow-hidden border-b border-gold/30"
      aria-label="Curated Surfaces and Solutions"
    >
      {/* Ambient background glows (desktop only for mobile GPU smoothness) */}
      <div className="hidden md:block absolute inset-0 pointer-events-none opacity-50">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-gold/15 rounded-full blur-[140px]" />
        <div className="absolute bottom-0 right-1/4 w-[700px] h-[700px] bg-[#6B2236]/60 rounded-full blur-[160px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#DDB62B_1px,transparent_1px)] [background-size:32px_32px] opacity-10" />
      </div>

      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        {/* Centered Header Block: Luxury Eyebrow, Marcellus Heading & Subtitle */}
        <div className="flex flex-col items-center text-center max-w-6xl mx-auto mb-10 sm:mb-14">
          {/* Tag / Eyebrow - Centered */}
          <div className="inline-flex items-center gap-1.5 sm:gap-2 mb-3 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-white/5 border border-gold/40 shadow-[0_2px_12px_rgba(221,182,43,0.15)] backdrop-blur-md max-w-full">
            <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse shrink-0" />
            <IntiossHexagon size={14} useVector={true} enablePrismaticGlint={true} />
            <span className="font-montserrat text-[9.5px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.25em] text-gold font-semibold text-center whitespace-normal sm:whitespace-nowrap">
              Curated Surfaces & Solutions
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse shrink-0" />
          </div>

          {/* Main Heading - Centered One-Liner on desktop, clean wrap on small mobile */}
          <h2 className="font-marcellus text-[1.6rem] leading-[1.2] tracking-[0.01em] sm:text-[clamp(1.2rem,3.5vw,3.35rem)] sm:tracking-wide sm:leading-tight sm:whitespace-nowrap text-balance text-ivory font-normal text-center">
            Gold Standard in Stone Selection.
          </h2>

          {/* Subtitle - Centered */}
          <p className="font-jost text-sm sm:text-lg lg:text-xl text-ivory/80 mt-2.5 sm:mt-3 max-w-2xl leading-relaxed text-center">
            Beyond the Slabs. Into the Details.
          </p>

          {/* Centered Interactive Controls Bar: Segmented Switcher & Navigation */}
          <div className="mt-8 flex items-center justify-center gap-2.5 sm:gap-4 max-w-full">
            {/* Prev Item Arrow (Desktop horizontal accordion only) */}
            <button
              type="button"
              onClick={prevItem}
              aria-label="Previous Item"
              className="hidden lg:flex w-10 h-10 rounded-full bg-white/5 hover:bg-[#DDB62B]/20 border border-[#DDB62B]/40 hover:border-gold items-center justify-center text-ivory transition-all duration-200 active:scale-90 cursor-pointer shadow-md shrink-0"
            >
              <ChevronLeft className="w-4 h-4 text-gold" />
            </button>

            {/* Segmented Switcher: Products vs Services */}
            <div
              role="tablist"
              aria-label="Select Products or Services"
              className="inline-flex p-1 sm:p-1.5 rounded-full bg-black/75 border border-[#DDB62B]/45 backdrop-blur-md shadow-2xl max-w-full"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "surfaces"}
                onClick={() => handleTabChange("surfaces")}
                className={`relative min-h-[44px] flex items-center gap-2 px-4 sm:px-7 py-2.5 rounded-full font-montserrat text-xs sm:text-[13px] uppercase tracking-[0.14em] sm:tracking-[0.16em] font-bold transition-all duration-300 cursor-pointer ${
                  activeTab === "surfaces"
                    ? "bg-gold text-maroon-deep shadow-[0_2px_14px_rgba(221,182,43,0.45)]"
                    : "text-ivory/70 hover:text-ivory hover:bg-white/5"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Products</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                    activeTab === "surfaces"
                      ? "bg-[#300C16]/20 text-maroon-deep font-bold"
                      : "bg-white/10 text-gold"
                  }`}
                >
                  6
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "services"}
                onClick={() => handleTabChange("services")}
                className={`relative min-h-[44px] flex items-center gap-2 px-4 sm:px-7 py-2.5 rounded-full font-montserrat text-xs sm:text-[13px] uppercase tracking-[0.14em] sm:tracking-[0.16em] font-bold transition-all duration-300 cursor-pointer ${
                  activeTab === "services"
                    ? "bg-gold text-maroon-deep shadow-[0_2px_14px_rgba(221,182,43,0.45)]"
                    : "text-ivory/70 hover:text-ivory hover:bg-white/5"
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Services</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                    activeTab === "services"
                      ? "bg-[#300C16]/20 text-maroon-deep font-bold"
                      : "bg-white/10 text-gold"
                  }`}
                >
                  6
                </span>
              </button>
            </div>

            {/* Next Item Arrow (Desktop horizontal accordion only) */}
            <button
              type="button"
              onClick={nextItem}
              aria-label="Next Item"
              className="hidden lg:flex w-10 h-10 rounded-full bg-white/5 hover:bg-[#DDB62B]/20 border border-[#DDB62B]/40 hover:border-gold items-center justify-center text-ivory transition-all duration-200 active:scale-90 cursor-pointer shadow-md shrink-0"
            >
              <ChevronRight className="w-4 h-4 text-gold" />
            </button>
          </div>
        </div>

        {/* EXPANDABLE ACCORDION / HORIZONTAL SCROLLER CONTAINER */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
            ref={trackRef}
            className="relative w-full flex flex-col lg:flex-row gap-3.5 sm:gap-4 lg:h-[620px] overflow-x-auto lg:overflow-hidden pb-4 lg:pb-0 scrollbar-none select-none"
          >
            {items.map((item, idx) => {
              const isExpanded = activeId === item.id;

              return (
                <motion.div
                  key={item.id}
                  data-item-id={item.id}
                  onMouseEnter={() => !isMobile && setActiveId(item.id)}
                  onClick={() => {
                    if (isMobile) userPausedUntilRef.current = Date.now() + 10000;
                    if (isMobile && !isExpanded) {
                      setActiveId(item.id);
                    } else {
                      router.push(item.href);
                    }
                  }}
                  layout
                  transition={{
                    layout: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
                  }}
                  className={`group relative rounded-2xl sm:rounded-3xl overflow-hidden cursor-pointer border transition-all duration-500 shrink-0 ${
                    isExpanded
                      ? "lg:flex-[3.8] border-gold shadow-[0_16px_48px_rgba(221,182,43,0.22)] ring-1 ring-gold/40"
                      : "lg:flex-[1] border-white/15 hover:border-gold/60 shadow-lg"
                  } ${
                    /* On mobile, unexpanded is compact card, expanded shows full details */
                    isExpanded
                      ? "h-[340px] sm:h-[520px] lg:h-full"
                      : "h-[72px] sm:h-[110px] lg:h-full"
                  }`}
                >
                  {/* Background Image (Pure & Unfaded) */}
                  <div className="absolute inset-0 overflow-hidden">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className={`object-cover object-center transition-transform duration-1000 ease-out ${
                        isExpanded ? "scale-105" : "scale-100 group-hover:scale-110"
                      }`}
                      priority={idx < 2}
                    />
                  </div>

                  {/* COLLAPSED HORIZONTAL TOP TITLE (Desktop Only, when not expanded) */}
                  {!isExpanded && (
                    <button
                      type="button"
                      aria-expanded={false}
                      aria-controls={`showcase-panel-${item.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveId(item.id);
                      }}
                      className="hidden lg:flex absolute inset-0 w-full h-full p-3.5 xl:p-4 flex-col justify-between z-10 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      <span className="w-full bg-maroon border border-gold/60 rounded-xl sm:rounded-2xl px-3 py-2.5 text-center shadow-md font-marcellus text-sm xl:text-[15px] leading-snug tracking-wide text-ivory break-words block">
                        {item.title}
                      </span>

                      <span className="w-8 h-8 rounded-full bg-maroon-deep border border-gold/60 flex items-center justify-center text-gold group-hover:border-gold group-hover:bg-maroon transition-all self-end">
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  )}

                  {/* COLLAPSED MOBILE ROW (Mobile Only, when not expanded) */}
                  {!isExpanded && (
                    <button
                      type="button"
                      aria-expanded={false}
                      aria-controls={`showcase-panel-${item.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        userPausedUntilRef.current = Date.now() + 10000;
                        setActiveId(item.id);
                      }}
                      className="flex lg:hidden absolute inset-0 w-full h-full p-3.5 sm:p-5 items-center justify-between gap-3 z-10 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      <span className="bg-maroon border border-[#DDB62B]/60 rounded-xl px-3.5 py-2 shadow-md min-w-0 font-marcellus text-base sm:text-xl text-ivory leading-snug truncate">
                        {item.title}
                      </span>
                      <span className="w-9 h-9 rounded-full bg-maroon-deep border border-[#DDB62B]/60 flex items-center justify-center text-gold shrink-0">
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  )}

                  {/* FULL EXPANDED CONTENT: TOP MAGENTA BOX WITH HEADLINE + SUB-ITEMS */}
                  {isExpanded && (
                    <motion.div
                      id={`showcase-panel-${item.id}`}
                      role="region"
                      aria-label={item.title}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.35, delay: 0.08 }}
                      className="relative z-20 h-full p-4 sm:p-6 lg:p-8 flex flex-col justify-start"
                    >
                      {/* Top Area: Unified Brand Magenta Box with Title & Sub-Product / Highlight Pills */}
                      <div className="relative overflow-hidden inline-block max-w-xl bg-maroon border border-[#DDB62B]/60 rounded-2xl p-4 sm:p-6 shadow-lg space-y-3">
                        {/* Subtle mobile auto-expand gold progress indicator */}
                        {isMobile && isInView && (
                          <div className="lg:hidden absolute top-0 left-0 right-0 h-[2px] bg-white/10">
                            <motion.div
                              key={`showcase-prog-${activeTab}-${activeId}`}
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: 4.2, ease: "linear" }}
                              className="h-full w-full bg-gold origin-left"
                            />
                          </div>
                        )}

                        <h3 className="font-marcellus text-xl sm:text-4xl lg:text-5xl text-ivory font-normal leading-snug sm:leading-tight tracking-normal sm:tracking-wide">
                          <Link
                            href={item.href}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:text-gold transition-colors focus-visible:outline-none focus-visible:underline"
                          >
                            {item.title}
                          </Link>
                        </h3>

                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25, delay: 0.12 }}
                          className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-2.5 border-t border-[#DDB62B]/30"
                        >
                          {activeTab === "surfaces"
                            ? getTypesForCategory(item.title).map((subProduct) => (
                                <Link
                                  key={subProduct}
                                  href={`${item.href}&subCategory=${encodeURIComponent(subProduct)}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="px-2.5 py-1.5 sm:px-3 lg:py-1 rounded-full bg-maroon-deep hover:bg-gold text-ivory hover:text-maroon-deep border border-[#DDB62B]/50 hover:border-gold font-montserrat text-[10px] sm:text-[11px] uppercase tracking-[0.06em] sm:tracking-[0.12em] font-medium transition-all duration-200 shadow-xs hover:scale-105"
                                >
                                  {subProduct}
                                </Link>
                              ))
                            : item.highlights.map((highlight) => (
                                <Link
                                  key={highlight}
                                  href={item.href}
                                  onClick={(e) => e.stopPropagation()}
                                  className="px-2.5 py-1.5 sm:px-3 lg:py-1 rounded-full bg-maroon-deep hover:bg-gold text-ivory hover:text-maroon-deep border border-[#DDB62B]/50 hover:border-gold font-montserrat text-[10px] sm:text-[11px] uppercase tracking-[0.06em] sm:tracking-[0.12em] font-medium transition-all duration-200 shadow-xs hover:scale-105"
                                >
                                  {highlight}
                                </Link>
                              ))}
                        </motion.div>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Bottom Interactive Guidance Pill */}
        <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] sm:text-xs font-montserrat text-ivory/60">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gold shrink-0" />
            <span className="tracking-[0.06em] sm:tracking-wider uppercase text-center sm:text-left">
              <span className="md:hidden">Tap any {activeTab === "surfaces" ? "product" : "service"} to expand details &amp; curation</span>
              <span className="hidden md:inline">Hover over or click any {activeTab === "surfaces" ? "product" : "service"} to expand details &amp; curation</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="tracking-wider uppercase text-gold font-semibold">
              6 {activeTab === "surfaces" ? "Signature Categories" : "Specialized Services"}
            </span>
            <span className="text-white/20">|</span>
            <Link
              href={activeTab === "surfaces" ? "/products" : "/services"}
              className="text-ivory hover:text-gold transition-colors tracking-wider uppercase font-semibold underline underline-offset-4 decoration-gold/50"
            >
              Browse Complete {activeTab === "surfaces" ? "Products Catalogue" : "Services"} →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
