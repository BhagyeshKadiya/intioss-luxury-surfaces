"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { StoneProduct } from "@/lib/types";
import { formatPriceTier } from "@/lib/utils";
import { getProductWhatsAppUrl } from "@/lib/config";
import { Scale, MessageSquare, Sparkles, ChevronLeft, ChevronRight, Layers, Lightbulb } from "lucide-react";

interface ProductCardProps {
  product: StoneProduct;
  isSavedToMoodboard: boolean;
  isSelectedForCompare: boolean;
  onToggleMoodboard: (product: StoneProduct) => void;
  onToggleCompare: (product: StoneProduct) => void;
  density?: "comfortable" | "compact";
  /** Called just before navigating to the product page (used to save catalogue return state). */
  onBeforeNavigate?: (slug: string) => void;
}

export function ProductCard({
  product,
  isSavedToMoodboard,
  isSelectedForCompare,
  onToggleMoodboard,
  onToggleCompare,
  density = "comfortable",
  onBeforeNavigate,
}: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [backlightOn, setBacklightOn] = useState(false);
  const touchStartXRef = React.useRef<number | null>(null);

  const hasBacklight = Boolean(
    product.backlight?.enabled &&
      Object.keys(product.backlight.onImages || {}).length > 0
  );

  const isOrderBasis = [
    "Exclusive Table Tops — Stone",
    "Mosaics",
    "Stone Veneers",
    "Stone Art",
    "Artefacts",
  ].includes(product.category);

  // Collect all unique available photos for the scrollable photo carousel
  const images = useMemo(() => {
    const list: string[] = [];
    if (product.primaryImage) list.push(product.primaryImage);
    if (product.veinCloseUpImage && product.veinCloseUpImage !== product.primaryImage) {
      list.push(product.veinCloseUpImage);
    }
    if (product.galleryImages && Array.isArray(product.galleryImages)) {
      product.galleryImages.forEach((img) => {
        if (img && !list.includes(img)) list.push(img);
      });
    }
    return list.length > 0 ? list : ["/images/stones/golden-statuario.jpg"];
  }, [product]);

  const handlePrevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImageIdx((prev) => (prev + 1) % images.length);
  };

  const whatsappUrl = isOrderBasis
    ? `https://wa.me/919930171094?text=${encodeURIComponent(
        `Hello INTIOSS Concierge, I would like to enquire about bespoke ${product.name} (Available on Request / Order Basis).`
      )}`
    : getProductWhatsAppUrl(product.name);

  return (
    <article
      data-product-slug={product.slug}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col bg-white border border-gold/25 hover:border-gold transition-all duration-500 shadow-sm hover:shadow-xl overflow-hidden"
    >
      {/* Image / Bespoke Canvas Container wrapped in semantic Link */}
      <div
        onTouchStart={(e) => {
          if (images.length > 1) touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null || images.length <= 1) return;
          const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
          touchStartXRef.current = null;
          if (Math.abs(dx) > 40) {
            e.preventDefault();
            e.stopPropagation();
            if (dx < 0) setActiveImageIdx((prev) => (prev + 1) % images.length);
            else setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length);
          }
        }}
        className={`relative w-full overflow-hidden bg-stone-100 ${density === "compact" ? "aspect-square" : "aspect-[4/3]"}`}
      >
        <Link
          href={`/products/${product.slug}`}
          aria-label={`View ${product.name}`}
          onClick={() => onBeforeNavigate?.(product.slug)}
          className="absolute inset-0 block cursor-pointer"
        >
          {isOrderBasis ? (
            <div className="absolute inset-0 bg-gradient-to-br from-maroon-deep via-maroon to-[#2b0f14] flex flex-col items-center justify-center p-6 text-center text-ivory">
              <div className="w-10 h-10 rounded-full bg-gold/15 border border-gold/40 flex items-center justify-center mb-2">
                <Sparkles className="w-5 h-5 text-gold" />
              </div>
              <span className="text-[10px] font-raleway uppercase tracking-[0.25em] text-gold font-medium mb-1">
                Available on Request
              </span>
              <span className="font-marcellus text-sm text-ivory/95">
                Bespoke Order Basis
              </span>
              <span className="text-[9px] font-montserrat text-ivory/60 mt-1 italic">
                Photos updating soon
              </span>
            </div>
          ) : (
            /* Active Slab Image with smooth transition */
            <Image
              key={
                hasBacklight && backlightOn && product.backlight?.onImages[images[activeImageIdx]]
                  ? product.backlight.onImages[images[activeImageIdx]]
                  : images[activeImageIdx]
              }
              src={
                hasBacklight && backlightOn && product.backlight?.onImages[images[activeImageIdx]]
                  ? product.backlight.onImages[images[activeImageIdx]]
                  : images[activeImageIdx]
              }
              alt={`${product.name} ${backlightOn && hasBacklight ? "Backlit " : ""}Stone Slab - View ${activeImageIdx + 1}`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-all duration-500 group-hover:scale-105"
            />
          )}
        </Link>

        {/* Backlight ON / OFF quick toggle (only for translucent backlit stones, sibling of Link) */}
        {!isOrderBasis && hasBacklight && (
          <button
            type="button"
            role="switch"
            aria-checked={backlightOn}
            data-card-backlight-toggle
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setBacklightOn((prev) => !prev);
            }}
            aria-label={`${backlightOn ? "Light ON" : "Light OFF"} — Toggle ${product.name} backlight`}
            className={`absolute top-2.5 right-2.5 z-30 min-h-[44px] md:min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 border text-[10px] font-montserrat uppercase tracking-wider font-semibold shadow-sm transition-colors cursor-pointer ${
              backlightOn
                ? "bg-gold text-maroon-deep border-maroon-deep/40"
                : "bg-maroon-deep/90 text-ivory border-gold/50 hover:bg-maroon"
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{backlightOn ? "Light ON" : "Light OFF"}</span>
          </button>
        )}

        {/* Scrollable Photo Arrows (siblings of Link, never nested) */}
        {!isOrderBasis && images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevImage}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 md:w-7 md:h-7 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md flex items-center justify-center border border-white/30 transition-all opacity-90 md:opacity-0 group-hover:opacity-100 z-30 shadow-md active:scale-90 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextImage}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 md:w-7 md:h-7 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md flex items-center justify-center border border-white/30 transition-all opacity-90 md:opacity-0 group-hover:opacity-100 z-30 shadow-md active:scale-90 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Photo Pagination Dot Indicators */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 z-20 pointer-events-none">
              {images.map((_, idx) => (
                <span
                  key={idx}
                  className={`transition-all duration-300 rounded-full ${
                    activeImageIdx === idx
                      ? "w-3 h-1 bg-gold shadow-sm"
                      : "w-1 h-1 bg-white/70"
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1 z-10 pointer-events-none">
          {product.origin && (
            <span className="bg-[#300C16]/90 text-ivory text-[9px] font-montserrat uppercase tracking-wider px-2 py-0.5 border border-[#DDB62B]/40 backdrop-blur-sm">
              {product.origin}
            </span>
          )}
          {product.specs?.dimensions && (
            <span className="bg-black/80 text-white text-[8px] font-mono tracking-wider px-1.5 py-0.5 border border-white/20 backdrop-blur-sm">
              {product.specs.dimensions.split("·")[0].trim()}
            </span>
          )}
          {product.veining === "Bookmatch-ready" && (
            <span className="bg-gold text-maroon text-[8px] font-montserrat uppercase font-semibold tracking-wider px-1.5 py-0.5 shadow-sm">
              Bookmatch Ready
            </span>
          )}
        </div>

        {/* Desktop-only Quick Action Floating Bar (slab photo stays unobstructed on mobile < 768px) */}
        <div
          className={`hidden md:flex absolute bottom-3 left-3 right-3 items-center justify-between gap-2 z-20 transition-all duration-300 ${
            isHovered
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-3 pointer-events-none"
          }`}
        >
          {/* Book Match (Layers) */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              window.location.href = `/book-match?stone=${product.slug}`;
            }}
            aria-label="Simulate Book Match"
            title="Simulate Mirror Book Match"
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none border border-[#DDB62B]/40 bg-white/95 hover:bg-gold text-maroon hover:text-maroon shadow-md backdrop-blur-md transition-all duration-200 active:scale-95 shrink-0 whitespace-nowrap group/btn cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-gold group-hover/btn:text-maroon shrink-0 transition-colors" />
            <span className="text-[11px] font-montserrat uppercase tracking-wider font-semibold whitespace-nowrap">
              Book Match
            </span>
          </button>

          {/* Compare (Scale) */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleCompare(product);
            }}
            aria-label="Compare Stone"
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none border shadow-md backdrop-blur-md transition-all duration-200 active:scale-95 shrink-0 whitespace-nowrap cursor-pointer ${
              isSelectedForCompare
                ? "bg-gold text-maroon border-maroon font-semibold"
                : "bg-white/95 text-maroon border-[#DDB62B]/40 hover:bg-white hover:text-gold"
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-gold shrink-0" />
            <span className="text-[11px] font-montserrat uppercase tracking-wider font-medium whitespace-nowrap">
              {isSelectedForCompare ? "Comparing" : "Compare"}
            </span>
          </button>

          {/* Enquire on WhatsApp */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              window.open(whatsappUrl, "_blank", "noopener,noreferrer");
            }}
            aria-label="Enquire on WhatsApp"
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-none bg-maroon hover:bg-maroon-deep text-white border border-gold shadow-md transition-all duration-200 active:scale-95 shrink-0 whitespace-nowrap cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-gold shrink-0" />
            <span className="text-[11px] font-montserrat uppercase tracking-wider font-semibold whitespace-nowrap">
              Enquire
            </span>
          </button>
        </div>
      </div>

      {/* Card Body - Semantic Link to Product Detail */}
      <Link
        href={`/products/${product.slug}`}
        onClick={() => onBeforeNavigate?.(product.slug)}
        className="p-4 sm:p-5 flex-1 flex flex-col justify-between cursor-pointer"
      >
        <div>
          <div className="flex items-center justify-between text-[11px] font-raleway uppercase tracking-wider text-stone-600 mb-1">
            <span className="truncate max-w-[65%] font-semibold text-maroon">
              {product.subCategory || product.category}
            </span>
            <span className="font-medium text-stone-700">{product.colorDisplay || product.colorFamily}</span>
          </div>

          <h3 className="font-marcellus text-xl text-maroon group-hover:text-gold transition-colors break-words">
            {product.name}
          </h3>

          {/* Finishes and Applications Chips */}
          <div className="flex flex-wrap gap-1 mt-3">
            {product.finishes.slice(0, 2).map((fin, idx) => (
              <span
                key={`${fin}-${idx}`}
                className="bg-ivory border border-gold/30 text-[9px] font-montserrat text-maroon/90 font-medium px-1.5 py-0.5"
              >
                {fin}
              </span>
            ))}
            {Array.from(new Set(product.applications)).slice(0, 2).map((app, idx) => (
              <span
                key={`${app}-${idx}`}
                className="bg-stone-100 border border-stone-200 text-[9px] font-montserrat text-stone-700 font-medium px-1.5 py-0.5"
              >
                {app}
              </span>
            ))}
          </div>
        </div>

        {/* Clean Luxury Footer */}
        <div className="mt-4 pt-3 border-t border-gold/15 flex items-center justify-between gap-2">
          <span className="text-[10px] font-montserrat text-maroon font-semibold">
            {isOrderBasis
              ? "Available on Request"
              : product.availability === "Bespoke Made to Order"
              ? "Order Basis"
              : ""}
          </span>
          <span className="text-[10px] font-montserrat uppercase tracking-wider text-maroon/80 group-hover:text-gold transition-colors font-semibold">
            View Stone Collection →
          </span>
        </div>
      </Link>

      {/* Mobile-only (< 768px) Dedicated Action Row below product info (zero overlap over slab image) */}
      <div className="md:hidden px-3.5 pb-3.5 pt-2.5 border-t border-gold/15 flex flex-wrap gap-2 bg-[#FAF7F2]/60">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Enquire about ${product.name} on WhatsApp`}
          className="min-h-[44px] flex-1 min-w-[116px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-maroon hover:bg-maroon-deep text-white border border-gold text-[11px] font-montserrat uppercase tracking-[0.12em] font-semibold active:scale-[0.98] transition-transform"
        >
          <MessageSquare className="w-3.5 h-3.5 text-gold shrink-0" />
          <span>Enquire</span>
        </a>

        <Link
          href={`/book-match?stone=${product.slug}`}
          aria-label={`Book Match ${product.name}`}
          className="min-h-[44px] flex-1 min-w-[116px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 bg-white text-maroon border border-[#DDB62B]/45 text-[11px] font-montserrat uppercase tracking-[0.1em] font-semibold active:scale-[0.98] transition-transform"
        >
          <Layers className="w-3.5 h-3.5 text-gold-dark shrink-0" />
          <span>Book Match</span>
        </Link>

        <button
          type="button"
          onClick={() => onToggleCompare(product)}
          aria-pressed={isSelectedForCompare}
          aria-label={`Compare ${product.name}`}
          className={`min-h-[44px] flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 border text-[11px] font-montserrat uppercase tracking-[0.1em] font-semibold active:scale-[0.98] transition-transform cursor-pointer ${
            isSelectedForCompare
              ? "bg-gold text-maroon border-maroon"
              : "bg-white text-maroon border-[#DDB62B]/45"
          }`}
        >
          <Scale className="w-3.5 h-3.5 text-gold-dark shrink-0" />
          <span>{isSelectedForCompare ? "Comparing" : "Compare"}</span>
        </button>
      </div>
    </article>
  );
}
