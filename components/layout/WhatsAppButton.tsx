"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { getWhatsAppUrl } from "@/lib/config";

export function WhatsAppButton() {
  const pathname = usePathname();
  const [hideOnMobileScroll, setHideOnMobileScroll] = useState(false);

  // Hide completely on PDP and AI Studio workspace (both desktop & mobile)
  const isProductDetailPage = pathname.startsWith("/products/") && pathname !== "/products";
  const isVisualizerStudio = pathname.startsWith("/ai-visualizer/studio");

  // On mobile (< 768px), suppress generic floating WhatsApp on routes that already expose
  // contextual WhatsApp enquiries, interactive canvas controls, or dense forms
  const suppressMobileFloating =
    pathname === "/products" ||
    pathname.startsWith("/book-match") ||
    pathname.startsWith("/contact") ||
    pathname.startsWith("/gallery") ||
    pathname.startsWith("/ai-visualizer");

  // On remaining mobile pages (Home, About, Services, Blogs), hide once scrolled past top hero/intro
  // so the floating icon never covers cards, accordions, CTAs, or footer links
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setHideOnMobileScroll(y > 220);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  if (isProductDetailPage || isVisualizerStudio) {
    return null;
  }

  const targetUrl = getWhatsAppUrl();

  return (
    <aside
      aria-label="Direct WhatsApp Concierge"
      className={`whatsapp-btn fixed bottom-[calc(var(--mobile-dock-height,62px)+var(--mobile-safe-bottom,0px)+14px)] right-3.5 md:bottom-6 md:right-6 z-[87] flex-col items-end select-none transition-all duration-200 ${
        suppressMobileFloating ? "hidden md:flex" : "flex"
      } ${
        hideOnMobileScroll
          ? "opacity-0 pointer-events-none translate-y-4 md:opacity-100 md:pointer-events-auto md:translate-y-0"
          : "opacity-100 pointer-events-auto translate-y-0"
      }`}
    >
      {/* Pure Floating WhatsApp Concierge Button */}
      <div className="flex items-center gap-2.5 group relative">
        {/* Floating Tooltip Label on Hover (Desktop only) */}
        <span className="hidden md:block opacity-0 group-hover:opacity-100 transition-opacity duration-200 px-3 py-1 rounded-full bg-[#300C16]/95 text-ivory text-[11px] font-montserrat font-semibold tracking-wider border border-[#DDB62B]/45 shadow-xl backdrop-blur-md pointer-events-none whitespace-nowrap">
          WhatsApp Concierge
        </span>

        <div className="relative">
          {/* Soft Pulsing Green Ring */}
          <motion.div
            animate={{ scale: [1, 1.45], opacity: [0.55, 0] }}
            transition={{
              duration: 2.4,
              repeat: Infinity,
              ease: "easeOut",
            }}
            className="absolute inset-0 rounded-full border border-[#25D366] pointer-events-none"
          />

          {/* Big WhatsApp Button */}
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Direct WhatsApp Concierge"
            className="relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white border border-white/35 shadow-[0_4px_24px_rgba(37,211,102,0.55)] transition-all duration-300 hover:scale-110 active:scale-95 cursor-pointer"
          >
            {/* White WhatsApp SVG Glyph */}
            <svg
              viewBox="0 0 24 24"
              width="24"
              height="24"
              fill="currentColor"
              className="text-white drop-shadow-sm sm:w-[28px] sm:h-[28px]"
            >
              <path d="M12.031 2C6.495 2 2 6.495 2 12.031c0 1.954.563 3.784 1.536 5.334L2 22l4.809-1.503c1.488.895 3.228 1.411 5.222 1.411 5.536 0 10.031-4.495 10.031-10.031C22.062 6.495 17.567 2 12.031 2zm0 18.283c-1.748 0-3.37-.532-4.717-1.442l-.338-.228-2.852.891.907-2.776-.251-.37c-1.026-1.512-1.569-3.284-1.569-5.127 0-4.57 3.717-8.287 8.287-8.287 4.57 0 8.287 3.717 8.287 8.287 0 4.57-3.717 8.287-8.287 8.287zm4.542-6.208c-.249-.125-1.472-.727-1.7-.81-.228-.083-.395-.125-.561.125-.166.25-.644.81-.789.977-.146.166-.291.187-.54.062-.249-.125-1.052-.388-2.003-1.236-.74-.66-1.24-1.476-1.385-1.725-.146-.249-.016-.384.108-.508.112-.112.249-.291.374-.437.125-.145.166-.25.25-.415.083-.166.042-.312-.021-.437-.062-.125-.561-1.352-.769-1.852-.202-.486-.407-.42-.561-.428-.145-.008-.312-.008-.478-.008-.166 0-.437.062-.665.312-.228.25-.873.853-.873 2.079 0 1.227.894 2.412 1.019 2.578.125.166 1.758 2.685 4.26 3.766.595.257 1.06.41 1.423.525.599.19 1.144.163 1.575.099.48-.072 1.472-.602 1.68-1.184.208-.582.208-1.081.145-1.185-.062-.104-.228-.166-.477-.291z" />
            </svg>
          </a>
        </div>
      </div>
    </aside>
  );
}
