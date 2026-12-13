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
      className={`fixed bottom-[74px] sm:bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gold/30 shadow-lg py-3 px-4 sm:px-8 transition-transform duration-300 ease-in-out ${
        isVisible ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <span className="font-marcellus text-base sm:text-lg text-maroon-deep truncate">
          {product.name}
        </span>

        <a
          href={getProductWhatsAppUrl(product.name)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center bg-maroon-deep hover:bg-maroon text-ivory px-5 sm:px-6 py-2.5 font-montserrat text-[11px] uppercase tracking-[0.18em] font-semibold transition-colors shrink-0 whitespace-nowrap"
        >
          Enquire About This Stone
        </a>
      </div>
    </div>
  );
}
