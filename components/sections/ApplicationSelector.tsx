"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { APPLICATION_SPACES } from "@/data/applications";
import { ChevronRight } from "lucide-react";
import { HexagonBackground } from "@/components/brand/HexagonBackground";
import { IntiossHexagon } from "@/components/brand/IntiossHexagon";

export function ApplicationSelector() {
  const router = useRouter();
  const [activeId, setActiveId] = useState<string>(APPLICATION_SPACES[0].id);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [isInView, setIsInView] = useState<boolean>(false);
  const sectionRef = useRef<HTMLElement>(null);
  const userPausedUntilRef = useRef<number>(0);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    handleResize();
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => setIsInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Auto-expand spaces cyclically on mobile while in view (CLS = 0)
  useEffect(() => {
    if (!isMobile || !isInView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      if (Date.now() < userPausedUntilRef.current) return;
      setActiveId((prev) => {
        const currentIdx = APPLICATION_SPACES.findIndex((s) => s.id === prev);
        const nextIdx = (currentIdx + 1) % APPLICATION_SPACES.length;
        return APPLICATION_SPACES[nextIdx].id;
      });
    }, 4200);

    return () => window.clearInterval(timer);
  }, [isMobile, isInView]);

  return (
    <section
      ref={sectionRef}
      id="space-selector"
      className="relative w-full bg-gradient-to-b from-maroon-deep via-[#421422] to-maroon-deep text-ivory py-16 sm:py-20 lg:py-24 overflow-hidden border-b border-gold/30 select-none"
      aria-label="Find Your Stone by Architectural Space"
    >
      {/* Ambient background glows (desktop only for mobile GPU smoothness) */}
      <div className="hidden md:block absolute inset-0 pointer-events-none opacity-50">
        <div className="absolute top-1/4 right-1/4 w-[700px] h-[700px] bg-gold/15 rounded-full blur-[170px]" />
        <div className="absolute bottom-0 left-10 w-[600px] h-[600px] bg-[#6B2236]/60 rounded-full blur-[160px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#DDB62B_1px,transparent_1px)] [background-size:36px_36px] opacity-10" />
      </div>

      {/* Luxury Animated Hexagon Background */}
      <HexagonBackground
        theme="dark"
        intensity="subtle"
        showPattern={true}
        showFloating={true}
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Centered Header Block matching Unified Luxury Atelier Standard */}
        <div className="flex flex-col items-center text-center max-w-6xl mx-auto mb-10 sm:mb-14">
          {/* Eyebrow Pill */}
          <div className="inline-flex items-center gap-1.5 sm:gap-2 mb-3 sm:mb-3.5 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-white/5 border border-gold/40 shadow-[0_2px_12px_rgba(221,182,43,0.18)] backdrop-blur-md max-w-full">
            <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse shrink-0" />
            <IntiossHexagon size={14} useVector={true} enablePrismaticGlint={true} />
            <span className="font-montserrat text-[9.5px] sm:text-[11px] uppercase tracking-[0.1em] sm:tracking-[0.25em] text-gold font-semibold text-center whitespace-normal sm:whitespace-nowrap">
              Select by Interior &amp; Architectural Use
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse shrink-0" />
          </div>

          {/* Main Heading - One-Liner on desktop, clean balance on mobile */}
          <h2 className="font-marcellus text-[1.6rem] leading-[1.2] tracking-[0.01em] sm:text-[clamp(1.4rem,3.8vw,3.5rem)] sm:tracking-wide sm:leading-tight sm:whitespace-nowrap text-balance text-ivory font-normal text-center">
            Find Your Stone by Application
          </h2>
        </div>

        {/* ONE-FRAME INTERACTIVE EXPANDING ACCORDION (Fits in single frame, no arrows or scroll needed) */}
        <div className="relative w-full">
          {/* Desktop & Tablet Panoramic Layout (Row with Flex Expansion) */}
          <div className="hidden lg:flex w-full h-[540px] gap-3.5 items-stretch">
            {APPLICATION_SPACES.map((space, idx) => {
              const isExpanded = activeId === space.id;

              return (
                <motion.div
                  key={space.id}
                  onMouseEnter={() => setActiveId(space.id)}
                  onClick={() => router.push(`/products?application=${encodeURIComponent(space.title)}`)}
                  layout
                  transition={{
                    layout: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
                  }}
                  className={`group relative rounded-2xl sm:rounded-3xl overflow-hidden cursor-pointer border transition-all duration-500 shrink-0 select-none ${
                    isExpanded
                      ? "flex-[3.6] border-gold shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_35px_rgba(221,182,43,0.3)] ring-1 ring-gold/40"
                      : "flex-1 border-white/15 hover:border-gold/60 shadow-lg"
                  }`}
                >
                  {/* Background Space Image (Pure & Unfaded) */}
                  <div className="absolute inset-0 overflow-hidden">
                    <Image
                      src={space.image}
                      alt={space.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className={`object-cover object-center transition-transform duration-1000 ease-out ${
                        isExpanded ? "scale-105" : "scale-100 group-hover:scale-110"
                      }`}
                      priority={idx < 3}
                    />
                  </div>

                  {/* Corner Architectural Brackets */}
                  <div className="absolute top-3 left-3 w-3 h-3 border-t border-l border-gold/40 group-hover:w-4 group-hover:h-4 group-hover:border-gold transition-all duration-300 pointer-events-none z-20" />
                  <div className="absolute bottom-3 right-3 w-3 h-3 border-b border-r border-gold/40 group-hover:w-4 group-hover:h-4 group-hover:border-gold transition-all duration-300 pointer-events-none z-20" />

                  {/* COLLAPSED VERTICAL SLAT (When not expanded on Desktop) */}
                  {!isExpanded && (
                    <button
                      type="button"
                      aria-expanded={false}
                      aria-controls={`app-desktop-panel-${space.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveId(space.id);
                      }}
                      className="absolute inset-0 w-full h-full p-3 flex flex-col justify-between z-10 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      {/* Horizontal Top Brand Magenta Box (Headline Only) */}
                      <span className="w-full bg-maroon border border-gold/60 rounded-xl sm:rounded-2xl px-2.5 py-2.5 text-center shadow-md font-marcellus text-xs xl:text-sm leading-snug text-ivory group-hover:text-gold transition-colors block break-words">
                        {space.title}
                      </span>

                      <span className="w-8 h-8 rounded-full bg-maroon-deep border border-gold/60 flex items-center justify-center text-gold group-hover:bg-maroon group-hover:border-gold transition-all self-end shadow-md">
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  )}

                  {/* EXPANDED VIEW CONTENT: ONLY APPLICATION NAME + CURATED TAB */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        id={`app-desktop-panel-${space.id}`}
                        role="region"
                        aria-label={space.title}
                        initial={{ opacity: 0, y: -12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.35, delay: 0.1 }}
                        className="relative z-10 w-full h-full p-5 sm:p-6 flex flex-col justify-start"
                      >
                        {/* Unified Brand Magenta Box: Application Name + Curated Stones */}
                        <div className="inline-block max-w-xl bg-maroon border border-gold/60 rounded-2xl p-4 sm:p-5 shadow-[0_14px_36px_rgba(0,0,0,0.45)] space-y-3">
                          <h3 className="font-marcellus text-2xl sm:text-3xl lg:text-4xl text-ivory tracking-wide">
                            <Link
                              href={`/products?application=${encodeURIComponent(space.title)}`}
                              onClick={(e) => e.stopPropagation()}
                              className="hover:text-gold transition-colors focus-visible:outline-none focus-visible:underline"
                            >
                              {space.title}
                            </Link>
                          </h3>

                          {space.recommendedStones && space.recommendedStones.length > 0 && (
                            <motion.div
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.25, delay: 0.15 }}
                              className="pt-2.5 border-t border-gold/30 flex flex-wrap items-center gap-2"
                            >
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-montserrat uppercase tracking-[0.18em] text-gold font-bold shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-gold" />
                                <span>Curated</span>
                              </span>
                              <span className="hidden sm:block w-px h-4 bg-gold/35 shrink-0" />
                              <div className="flex flex-wrap items-center gap-1.5">
                                {space.recommendedStones.slice(0, 3).map((st) => (
                                  <Link
                                    key={st.slug}
                                    href={`/products/${st.slug}`}
                                    onClick={(e) => e.stopPropagation()}
                                    className="px-3 py-1 rounded-full bg-maroon-deep hover:bg-gold border border-gold/45 hover:border-gold text-[11px] font-montserrat font-medium text-ivory hover:text-maroon-deep transition-all duration-200 hover:scale-105"
                                  >
                                    {st.name}
                                  </Link>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>

          {/* Mobile & Small Tablet Vertical Accordion Layout */}
          <div className="flex lg:hidden flex-col gap-3 w-full">
            {APPLICATION_SPACES.map((space) => {
              const isExpanded = activeId === space.id;

              return (
                <motion.div
                  key={space.id}
                  onClick={() => {
                    userPausedUntilRef.current = Date.now() + 10000;
                    if (!isExpanded) {
                      setActiveId(space.id);
                    } else {
                      router.push(`/products?application=${encodeURIComponent(space.title)}`);
                    }
                  }}
                  layout
                  transition={{
                    layout: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                  }}
                  className={`group relative rounded-2xl overflow-hidden cursor-pointer border transition-all duration-300 ${
                    isExpanded
                      ? "border-gold shadow-[0_12px_32px_rgba(0,0,0,0.8)] ring-1 ring-gold/40"
                      : "border-white/15 hover:border-gold/50"
                  } ${isExpanded ? "h-[330px] sm:h-[420px]" : "h-[68px] sm:h-[84px]"}`}
                >
                  {/* Background Image (Pure & Unfaded) */}
                  <div className="absolute inset-0 overflow-hidden">
                    <Image
                      src={space.image}
                      alt={space.title}
                      fill
                      sizes="100vw"
                      className={`object-cover object-center transition-transform duration-700 ${
                        isExpanded ? "scale-105" : "scale-100"
                      }`}
                    />
                  </div>

                  {/* Collapsed Mobile Bar */}
                  {!isExpanded && (
                    <button
                      type="button"
                      aria-expanded={false}
                      aria-controls={`app-mobile-panel-${space.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        userPausedUntilRef.current = Date.now() + 10000;
                        setActiveId(space.id);
                      }}
                      className="absolute inset-0 w-full h-full p-3.5 sm:p-4 flex items-center justify-between gap-3 z-10 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      <span className="bg-maroon border border-[#DDB62B]/60 rounded-xl px-3.5 py-2 shadow-md font-marcellus text-[15px] sm:text-lg text-ivory group-hover:text-gold transition-colors leading-snug">
                        {space.title}
                      </span>
                      <span className="w-8 h-8 rounded-full bg-maroon-deep border border-[#DDB62B]/60 flex items-center justify-center text-gold shrink-0 shadow-md">
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  )}

                  {/* Expanded Mobile View: ONLY Application Name + Curated Tab */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        id={`app-mobile-panel-${space.id}`}
                        role="region"
                        aria-label={space.title}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="relative z-10 h-full p-4 sm:p-5 flex flex-col justify-start"
                      >
                        <div className="relative overflow-hidden bg-maroon border border-[#DDB62B]/60 rounded-2xl p-4 shadow-lg space-y-2.5">
                          {/* Subtle mobile auto-expand gold progress indicator */}
                          {isMobile && isInView && (
                            <div className="lg:hidden absolute top-0 left-0 right-0 h-[2px] bg-white/10">
                              <motion.div
                                key={`app-prog-${activeId}`}
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: 1 }}
                                transition={{ duration: 4.2, ease: "linear" }}
                                className="h-full w-full bg-gold origin-left"
                              />
                            </div>
                          )}

                          <h3 className="font-marcellus text-xl sm:text-3xl text-ivory leading-snug">
                            <Link
                              href={`/products?application=${encodeURIComponent(space.title)}`}
                              onClick={(e) => e.stopPropagation()}
                              className="hover:text-gold transition-colors focus-visible:outline-none focus-visible:underline"
                            >
                              {space.title}
                            </Link>
                          </h3>

                          {space.recommendedStones && space.recommendedStones.length > 0 && (
                            <motion.div
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.25, delay: 0.1 }}
                              className="pt-2 border-t border-[#DDB62B]/30 flex flex-wrap items-center gap-2"
                            >
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-montserrat uppercase tracking-[0.14em] text-gold font-bold shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-gold" />
                                <span>Curated</span>
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {space.recommendedStones.slice(0, 3).map((st) => (
                                  <Link
                                    key={st.slug}
                                    href={`/products/${st.slug}`}
                                    onClick={(e) => e.stopPropagation()}
                                    className="px-2.5 py-1.5 rounded-full bg-maroon-deep hover:bg-gold border border-[#DDB62B]/45 text-[10px] sm:text-[11px] font-montserrat font-medium tracking-[0.04em] text-ivory hover:text-maroon-deep transition-all"
                                  >
                                    {st.name}
                                  </Link>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Bottom Minimal Guidance */}
        <div className="mt-8 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] sm:text-xs font-montserrat text-ivory/60">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gold shrink-0" />
            <span className="tracking-[0.06em] sm:tracking-wider uppercase text-center sm:text-left">
              <span className="md:hidden">Tap any space to expand its architectural curation</span>
              <span className="hidden md:inline">Hover over any space to expand its architectural curation</span>
            </span>
          </div>

          <Link
            href="/products"
            className="text-ivory hover:text-gold transition-colors tracking-wider uppercase font-semibold underline underline-offset-4 decoration-gold/50"
          >
            Browse All Architectural Applications →
          </Link>
        </div>
      </div>
    </section>
  );
}
