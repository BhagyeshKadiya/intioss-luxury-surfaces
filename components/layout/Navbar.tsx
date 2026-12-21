"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useScroll, useMotionValueEvent } from "motion/react";
import { Menu } from "lucide-react";
import { IntiossLogo } from "@/components/brand/IntiossLogo";

import { HoverMenu } from "./HoverMenu";
import { MobileAppDock } from "./MobileAppDock";

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const { scrollY } = useScroll();
  const [isScrolled, setIsScrolled] = useState(!isHome);
  const [isVisible, setIsVisible] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const lastScrollY = useRef(0);
  const leaveTimeout = useRef<NodeJS.Timeout | null>(null);
  const handleCloseMenu = useCallback(() => setIsMenuOpen(false), []);

  // Close menu on pathname change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  // Mobile keyboard visibility coordination (< 768px only)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isEditable = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === "TEXTAREA" || tag === "SELECT") return true;
      if (tag === "INPUT") {
        const type = (el as HTMLInputElement).type;
        return !["checkbox", "radio", "hidden", "button", "submit"].includes(type);
      }
      return el.isContentEditable;
    };
    const onFocusIn = (e: FocusEvent) => {
      if (window.innerWidth < 768 && isEditable(e.target)) {
        document.body.classList.add("mobile-keyboard-open");
      }
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!isEditable(document.activeElement)) {
          document.body.classList.remove("mobile-keyboard-open");
        }
      }, 120);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.body.classList.remove("mobile-keyboard-open");
    };
  }, []);

  // Multi-source bulletproof scroll detection (Native + Lenis + RAF)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkScroll = (y?: number) => {
      const scrollY =
        typeof y === "number"
          ? y
          : window.scrollY || document.documentElement.scrollTop || 0;
      if (scrollY > 60) {
        setIsScrolled(true);
      } else {
        setIsScrolled(!isHome);
      }
      setIsVisible(true);
      lastScrollY.current = scrollY;
    };

    // Initial check
    checkScroll();

    // 1. Native scroll listeners
    const onScroll = () => checkScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, { passive: true });

    // 2. Lenis hook (desktop smooth scroll)
    let lenisHooked = false;
    const tryHookLenis = () => {
      const lenis = (window as any).__lenis;
      if (lenis && typeof lenis.on === "function" && !lenisHooked) {
        lenisHooked = true;
        lenis.on("scroll", (e: any) => {
          checkScroll(typeof e?.scroll === "number" ? e.scroll : window.scrollY);
        });
        return true;
      }
      return false;
    };

    let pollInterval: ReturnType<typeof setInterval> | null = null;
    if (!tryHookLenis()) {
      pollInterval = setInterval(() => {
        if (tryHookLenis() && pollInterval) {
          clearInterval(pollInterval);
          pollInterval = null;
        }
      }, 150);
      setTimeout(() => {
        if (pollInterval) clearInterval(pollInterval);
      }, 2500);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("scroll", onScroll);
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [isHome]);

  // Hover triggers for menu with 200ms grace period — only on fine-pointer hover devices
  const isFineHoverDevice = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const handleTriggerMouseEnter = () => {
    if (!isFineHoverDevice()) return;
    if (leaveTimeout.current) clearTimeout(leaveTimeout.current);
    setIsMenuOpen(true);
  };

  const handleTriggerMouseLeave = () => {
    if (!isFineHoverDevice()) return;
    leaveTimeout.current = setTimeout(() => {
      setIsMenuOpen(false);
    }, 200);
  };

  const handleMenuMouseEnter = () => {
    if (!isFineHoverDevice()) return;
    if (leaveTimeout.current) clearTimeout(leaveTimeout.current);
  };

  const handleMenuMouseLeave = () => {
    if (!isFineHoverDevice()) return;
    leaveTimeout.current = setTimeout(() => {
      setIsMenuOpen(false);
    }, 200);
  };

  // Determine styling based on scroll state & current page
  const isOverHero = isHome && !isScrolled;

  return (
    <>
      <motion.header
        initial={{ y: 0 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isOverHero
            ? "bg-transparent text-ivory border-b border-transparent shadow-none"
            : "bg-[#FAF7F2] text-maroon shadow-[0_4px_20px_-2px_rgba(48,12,22,0.08)] border-b border-gold/40"
        }`}
        style={
          isOverHero
            ? { paddingTop: "env(safe-area-inset-top, 0px)" }
            : {
                backgroundColor: "#FAF7F2",
                borderBottomColor: "rgba(221, 182, 43, 0.35)",
                paddingTop: "env(safe-area-inset-top, 0px)",
              }
        }
      >
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-[60px] md:h-20 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Brand Logo (never squashed or overlapping) */}
          <div className="flex items-center min-w-[96px] sm:min-w-[140px] shrink-0">
            <motion.div
              initial={false}
              animate={{ opacity: isOverHero ? 0 : 1 }}
              transition={{ duration: 0.3 }}
              className={`flex items-center ${
                isOverHero ? "pointer-events-none" : "pointer-events-auto"
              }`}
            >
              <IntiossLogo
                theme="light"
                size="sm"
                showSubtitle={false}
              />
            </motion.div>
          </div>

          {/* Right: Responsive Navigation Links + Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-6 lg:gap-8">
            <nav className="flex items-center gap-2 sm:gap-5 lg:gap-7">
              <Link
                href="/products"
                className={`hidden md:inline-block font-montserrat text-xs sm:text-sm uppercase tracking-[0.14em] sm:tracking-[0.18em] font-medium nav-link-gold ${
                  isOverHero
                    ? "text-ivory drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] hover:text-gold"
                    : "text-maroon hover:text-gold"
                }`}
              >
                Products
              </Link>
              <Link
                href="/services"
                className={`hidden md:inline-block font-montserrat text-xs sm:text-sm uppercase tracking-[0.14em] sm:tracking-[0.18em] font-medium nav-link-gold ${
                  isOverHero
                    ? "text-ivory drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] hover:text-gold"
                    : "text-maroon hover:text-gold"
                }`}
              >
                Services
              </Link>
              <Link
                href="/about"
                className={`hidden md:inline-block font-montserrat text-xs sm:text-sm uppercase tracking-[0.18em] font-medium nav-link-gold ${
                  isOverHero
                    ? "text-ivory drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] hover:text-gold"
                    : "text-maroon hover:text-gold"
                }`}
              >
                About
              </Link>
              <Link
                href="/gallery"
                className={`hidden md:inline-block font-montserrat text-xs sm:text-sm uppercase tracking-[0.18em] font-medium nav-link-gold ${
                  isOverHero
                    ? "text-ivory drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] hover:text-gold"
                    : "text-maroon hover:text-gold"
                }`}
              >
                Gallery
              </Link>
            </nav>

            {/* Three-Line Mobile App Style Menu Trigger */}
            <div
              className="relative shrink-0"
              onMouseEnter={handleTriggerMouseEnter}
              onMouseLeave={handleTriggerMouseLeave}
            >
              <button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                aria-expanded={isMenuOpen}
                className={`min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 p-2 transition-colors flex items-center justify-center rounded-sm active:scale-90 ${
                  isOverHero
                    ? "text-ivory hover:text-gold drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]"
                    : "text-maroon hover:text-gold"
                }`}
              >
                <Menu className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2]" />
              </button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Mobile App Bottom Navigation Dock */}
      <MobileAppDock onOpenMenu={() => setIsMenuOpen(true)} />

      {/* Hover Expand Menu Drawer */}
      <HoverMenu
        isOpen={isMenuOpen}
        onClose={handleCloseMenu}
        onMouseEnter={handleMenuMouseEnter}
        onMouseLeave={handleMenuMouseLeave}
      />
    </>
  );
}
