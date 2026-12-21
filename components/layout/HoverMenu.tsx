"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { IntiossHexagon } from "@/components/brand/IntiossHexagon";
import { IntiossPattern } from "@/components/brand/IntiossPattern";
import { X, ArrowRight } from "lucide-react";
import { SITE_CONFIG } from "@/lib/config";

interface HoverMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

const MOBILE_PRIMARY_ITEMS = [
  { title: "Home", href: "/" },
  { title: "Products", href: "/products" },
  { title: "Services", href: "/services" },
  { title: "Gallery", href: "/gallery" },
  { title: "About", href: "/about" },
];

const MENU_ITEMS = [
  {
    title: "Book Match Simulator",
    href: "/book-match",
    description: "Interactive real-time 4-way vein mirror simulation tool",
  },
  {
    title: "Architectural Journals",
    href: "/blogs",
    description: "Editorial stone curation, installation guides & material science",
  },
  {
    title: "Private Consultation",
    href: "/contact",
    description: "Private viewing studios in Mumbai, Silvassa & Kishangarh",
  },
];

export function HoverMenu({
  isOpen,
  onClose,
  onMouseEnter,
  onMouseLeave,
}: HoverMenuProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const touchStartXRef = React.useRef<number | null>(null);
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const prevFocusedRef = React.useRef<HTMLElement | null>(null);
  const pushedHistoryRef = React.useRef(false);
  const closingViaNavRef = React.useRef(false);
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  const handleNavClose = React.useCallback(() => {
    closingViaNavRef.current = true;
    onCloseRef.current();
  }, []);

  // Lock body scroll, coordinate mobile sheet class, focus trap, Escape & safe Back button
  React.useEffect(() => {
    if (!isOpen) {
      document.body.style.overflow = "";
      document.body.classList.remove("mobile-sheet-open");
      return;
    }

    closingViaNavRef.current = false;
    prevFocusedRef.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    document.body.classList.add("mobile-sheet-open");

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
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
    window.addEventListener("keydown", onKeyDown);

    const isMobileViewport = window.innerWidth < 768;
    if (isMobileViewport && !pushedHistoryRef.current) {
      try {
        window.history.pushState({ intiossDrawer: true }, "");
        pushedHistoryRef.current = true;
      } catch {}
    }

    const onPopState = () => {
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        onCloseRef.current();
      }
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = "";
      document.body.classList.remove("mobile-sheet-open");
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", onPopState);
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        if (!closingViaNavRef.current) {
          try {
            if (window.history.state?.intiossDrawer) {
              window.history.back();
            }
          } catch {}
        }
      }
      prevFocusedRef.current?.focus?.();
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop Dimmer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[98]"
          />

          {/* Expanded Menu Panel */}
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Menu"
            initial={{ x: "100%", opacity: 0.8 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0.8 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            onTouchStart={(e) => {
              touchStartXRef.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartXRef.current === null) return;
              const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
              touchStartXRef.current = null;
              if (dx > 70) onClose();
            }}
            className="fixed top-0 right-0 bottom-0 w-full sm:w-[480px] md:w-[560px] bg-[#300C16] text-ivory z-[99] shadow-2xl flex flex-col justify-between overflow-hidden border-l border-[#DDB62B]/35 overscroll-contain"
            style={{
              paddingTop: "env(safe-area-inset-top, 0px)",
              paddingBottom: "env(safe-area-inset-bottom, 0px)",
            }}
          >
            {/* Subtle Hexagon Pattern Background */}
            <IntiossPattern opacity={0.06} />

            {/* Mobile iOS-style Grab Handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-12 h-1 bg-[#DDB62B]/45 rounded-full" />
            </div>

            {/* Header with Close Icon */}
            <div className="relative z-10 flex items-center justify-between px-6 sm:px-8 pt-4 sm:pt-6 pb-4 border-b border-[#DDB62B]/25">
              <div className="flex items-center gap-2">
                <IntiossHexagon size={18} fillMaroon strokeColor="#DDB62B" />
                <span className="font-raleway text-xs uppercase tracking-[0.3em] text-gold font-medium">
                  Directory &amp; Concierge
                </span>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close Menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 text-ivory/80 hover:text-gold transition-colors focus-visible:outline-gold active:scale-90"
              >
                <X className="w-6 h-6 stroke-[1.5]" />
              </button>
            </div>

            {/* Navigation Links with 80ms Stagger */}
            <div
              data-lenis-prevent
              className="relative z-10 px-6 sm:px-8 py-5 sm:py-10 flex-1 overflow-y-auto overscroll-contain min-h-0 scrollbar-hide flex flex-col justify-start space-y-3 sm:space-y-4"
            >
              {/* Mobile-only Primary Destinations (Services, Gallery, About are hidden in compact mobile top bar) */}
              <div className="md:hidden pb-4 mb-2 border-b border-[#DDB62B]/20">
                <span className="font-raleway text-[10px] uppercase tracking-[0.25em] text-gold/80 block mb-2.5 px-3 font-semibold">
                  Explore INTIOSS
                </span>
                <div className="grid grid-cols-1 gap-1">
                  {MOBILE_PRIMARY_ITEMS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={handleNavClose}
                      className="min-h-[44px] flex items-center justify-between px-3 py-2 rounded-lg text-ivory hover:text-gold hover:bg-white/5 active:bg-white/10 active:scale-[0.98] transition-all"
                    >
                      <span className="font-marcellus text-lg">{item.title}</span>
                      <ArrowRight className="w-4 h-4 text-[#DDB62B]/65" />
                    </Link>
                  ))}
                </div>
              </div>
              {MENU_ITEMS.map((item, index) => {
                const isItemHovered = hoveredIndex === index;
                return (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.06 * index,
                      duration: 0.4,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    onMouseEnter={() => setHoveredIndex(index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className="relative group"
                  >
                    <Link
                      href={item.href}
                      onClick={handleNavClose}
                      className="block py-2.5 px-3 rounded-lg hover:bg-white/5 active:bg-white/10 active:scale-[0.98] transition-all focus-visible:outline-none"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {/* Gold hexagon indicator */}
                          <div
                            className={`transition-all duration-300 ${
                              isItemHovered
                                ? "opacity-100 scale-100 translate-x-0"
                                : "opacity-40 scale-75 -translate-x-1"
                            }`}
                          >
                            <IntiossHexagon
                              size={16}
                              fillMaroon
                              strokeColor="#DDB62B"
                            />
                          </div>

                          <span
                            className={`font-marcellus text-xl sm:text-2xl md:text-3xl transition-colors duration-300 ${
                              isItemHovered ? "text-gold" : "text-ivory"
                            }`}
                          >
                            {item.title}
                          </span>
                        </div>

                        <ArrowRight className="w-4 h-4 text-gold/60 group-hover:text-gold group-hover:translate-x-1 transition-all" />
                      </div>

                      {/* Item sub-description */}
                      <p className="font-raleway text-[11px] sm:text-xs text-ivory/50 pl-7 mt-0.5 tracking-wider uppercase">
                        {item.description}
                      </p>

                      {/* Hairline underline on hover */}
                      <div
                        className={`h-[1px] bg-gold mt-2 transition-all duration-300 origin-left ${
                          isItemHovered ? "w-full opacity-100" : "w-0 opacity-0"
                        }`}
                      />
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* Mobile App Quick Contact Bar */}
            <div className="relative z-10 p-6 sm:p-8 border-t border-[#DDB62B]/25 bg-[#300C16]/95">
              <span className="font-raleway text-[10px] uppercase tracking-[0.25em] text-gold block mb-3 font-semibold">
                Direct Concierge Access
              </span>
              
              <div className="grid grid-cols-2 gap-2 mb-3">
                <a
                  href={`tel:${SITE_CONFIG.phoneDisplay}`}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-3 bg-white/5 hover:bg-white/10 active:scale-95 border border-[#DDB62B]/35 text-ivory text-xs font-montserrat uppercase tracking-wider rounded-none transition-all"
                >
                  <span>Call Desk</span>
                  <ArrowRight className="w-3 h-3 text-gold" />
                </a>

                <a
                  href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent("Hello INTIOSS Concierge, I would like to schedule a private slab consultation.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-3 bg-maroon hover:bg-maroon/80 active:scale-95 border border-gold text-gold text-xs font-montserrat uppercase tracking-wider rounded-none transition-all font-semibold"
                >
                  <span>WhatsApp</span>
                  <ArrowRight className="w-3 h-3" />
                </a>
              </div>

              <div className="flex items-center justify-between text-[10px] text-ivory/50 tracking-wider">
                <span>Mumbai · Silvassa · Kishangarh</span>
                <span className="text-gold/80">Est. 1970</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
