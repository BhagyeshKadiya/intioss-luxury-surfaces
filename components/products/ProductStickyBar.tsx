"use client";

import React, { useState, useEffect } from "react";
import { getProductWhatsAppUrl } from "@/lib/config";

interface ProductStickyBarProps {
  product: {
    slug: string;
    name: string;
    origin?: string;
    applications?: string[];
  };
}

export function ProductStickyBar({ product }: ProductStickyBarProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
      const scrollPosition = Math.ceil(window.innerHeight + scrollY);
      const documentHeight = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
      );

      // Reveal sticky bar after scrolling past the hero gallery (~480px)
      // and hide it near footer to prevent blocking footer CTAs
      const pastGallery = scrollY > 480;
      const nearBottom = documentHeight - scrollPosition < 600;

      setIsVisible(pastGallery && !nearBottom);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DDB62B]/35 shadow-[0_-6px_24px_rgba(48,12,22,0.1)] pt-3 px-4 sm:px-8 transition-transform duration-300 ease-in-out ${
        isVisible ? "translate-y-0 pointer-events-auto" : "translate-y-[120%] pointer-events-none"
      }`}
      style={{
        paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2.5 sm:gap-4">
        <span className="font-marcellus text-sm sm:text-lg text-maroon-deep truncate min-w-0">
          {product.name}
        </span>

        <a
          href={getProductWhatsAppUrl(product.name)}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] inline-flex items-center justify-center bg-maroon-deep hover:bg-maroon text-ivory px-4 sm:px-6 py-2.5 font-montserrat text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.18em] font-semibold transition-colors shrink-0 whitespace-nowrap active:scale-[0.98]"
        >
          <span className="sm:hidden">Enquire Now</span>
          <span className="hidden sm:inline">Enquire About This Stone</span>
        </a>
      </div>
    </div>
  );
}
