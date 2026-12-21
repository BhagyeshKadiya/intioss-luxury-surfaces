"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useScroll, useMotionValueEvent, AnimatePresence } from "motion/react";
import { Home, Layers, Calendar, Menu } from "lucide-react";
import { IntiossHexagon } from "@/components/brand/IntiossHexagon";

interface MobileAppDockProps {
  onOpenMenu?: () => void;
}

export function MobileAppDock({ onOpenMenu }: MobileAppDockProps) {
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);

  // Intent-based scroll awareness: hide on scroll down, reveal on scroll up
  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = lastScrollY.current;
    const diff = latest - previous;

    if (latest > 120 && diff > 8) {
      setIsVisible(false); // fast scroll down -> hide to maximize reading view
    } else if (diff < -8 || latest <= 80) {
      setIsVisible(true); // scroll up -> reveal
    }

    lastScrollY.current = latest;
  });

  // Hide global dock inside product detail pages (where ProductStickyBar takes the bottom slot)
  // and inside the interactive studio workspace so bottom controls remain unobstructed
  const isProductDetailPage = pathname.startsWith("/products/") && pathname !== "/products";
  if (isProductDetailPage || pathname.startsWith("/ai-visualizer/studio")) {
    return null;
  }

  const navTabs = [
    {
      id: "home",
      label: "Home",
      href: "/",
      icon: Home,
      isActive: pathname === "/",
    },
    {
      id: "products",
      label: "Products",
      href: "/products",
      icon: Layers,
      isActive: pathname.startsWith("/products"),
    },
    {
      id: "consult",
      label: "Consult",
      href: "/contact",
      icon: Calendar,
      isActive: pathname === "/contact",
    },
  ];

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.nav
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Mobile Navigation Bar"
          className="fixed-dock fixed left-0 right-0 bottom-0 z-[88] md:hidden select-none bg-[#300C16]/95 backdrop-blur-xl border-t border-[#DDB62B]/40 shadow-[0_-8px_28px_rgba(0,0,0,0.45)] transition-transform duration-200"
          style={{
            backgroundColor: "rgba(48, 12, 22, 0.96)",
            paddingBottom: "env(safe-area-inset-bottom, 0px)",
          }}
        >
          {/* Sleek Luxury Edge-Anchored App Navigation Bar */}
          <div className="relative flex items-stretch justify-around h-[60px] px-1">
            {/* Top Micro Gold Hairline Accent */}
            <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-[#DDB62B]/65 to-transparent pointer-events-none" />

            {/* Nav Tabs */}
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  aria-current={tab.isActive ? "page" : undefined}
                  onClick={(e) => {
                    if (tab.id === "home" && pathname === "/") {
                      e.preventDefault();
                      if (typeof window !== "undefined") {
                        const lenis = (window as any).__lenis;
                        if (lenis) lenis.scrollTo(0, { duration: 0.8 });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }
                    }
                  }}
                  className="relative flex-1 min-w-[44px] min-h-[48px] flex flex-col items-center justify-center gap-1 focus-visible:outline-none active:scale-95 transition-transform"
                >
                  {/* Crisp Active Top Gold Indicator */}
                  {tab.isActive && (
                    <motion.span
                      layoutId="mobileDockActiveBar"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute top-0 left-3 right-3 h-[2px] bg-gold shadow-[0_0_6px_rgba(221,182,43,0.65)]"
                    />
                  )}

                  {/* Icon or Brand Mark */}
                  {tab.id === "home" ? (
                    <IntiossHexagon
                      size={18}
                      fillMaroon={!tab.isActive}
                      strokeColor={tab.isActive ? "#DDB62B" : "#FAF7F2"}
                      className="transition-transform duration-200"
                    />
                  ) : (
                    <Icon
                      className={`w-[18px] h-[18px] transition-colors duration-200 ${
                        tab.isActive ? "text-gold stroke-[2.2]" : "text-ivory/85 stroke-[1.7]"
                      }`}
                    />
                  )}

                  {/* Readable 11px Label */}
                  <span
                    className={`text-[11px] leading-none font-montserrat tracking-[0.06em] transition-colors duration-200 ${
                      tab.isActive ? "text-gold font-semibold" : "text-ivory/85 font-medium"
                    }`}
                  >
                    {tab.label}
                  </span>
                </Link>
              );
            })}

            {/* Menu Trigger Tab */}
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open Navigation Menu"
              className="relative flex-1 min-w-[44px] min-h-[48px] flex flex-col items-center justify-center gap-1 focus-visible:outline-none active:scale-95 transition-transform cursor-pointer"
            >
              <Menu className="w-[18px] h-[18px] text-gold stroke-[2]" />
              <span className="text-[11px] leading-none font-montserrat tracking-[0.06em] text-gold font-medium">
                Menu
              </span>
            </button>
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}
