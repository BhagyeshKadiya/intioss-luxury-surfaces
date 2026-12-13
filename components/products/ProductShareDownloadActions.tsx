"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Share2,
  Download,
  Check,
  Copy,
  MessageSquare,
  Mail,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { StoneProduct } from "@/lib/types";
import { generateIntiossProductPdf } from "@/lib/generateProductPdf";

interface ProductShareDownloadActionsProps {
  product: StoneProduct;
  variant?: "default" | "quiet-download";
}

export function ProductShareDownloadActions({
  product,
  variant = "default",
}: ProductShareDownloadActionsProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShareOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const getProductUrl = () => {
    if (typeof window !== "undefined") {
      return window.location.href;
    }
    return `https://intioss.com/products/${product.slug}`;
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(getProductUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored
    }
  };

  const handleNativeShare = async () => {
    const url = getProductUrl();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${product.name} | INTIOSS Luxury Surfaces`,
          text: `Explore ${product.name} (${product.specs.dimensions || "20mm Monolithic Slab"}) at INTIOSS Luxury Surfaces.`,
          url,
        });
        setShareOpen(false);
        return;
      } catch {
        // User cancelled or unsupported; toggle menu below
      }
    }
    setShareOpen((prev) => !prev);
  };

  const handleDownloadPdf = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await generateIntiossProductPdf(product);
    } finally {
      setIsDownloading(false);
    }
  };

  const shareText = `Explore ${product.name} (${product.subCategory || product.category} · ${
    product.specs.dimensions || "20mm Slab"
  }) by INTIOSS Luxury Surfaces: ${getProductUrl()}`;

  if (variant === "quiet-download") {
    return (
      <button
        type="button"
        onClick={handleDownloadPdf}
        disabled={isDownloading}
        className="w-full inline-flex items-center justify-center gap-2 border border-stone-300 text-stone-600 hover:border-stone-400 hover:text-stone-800 bg-transparent disabled:opacity-60 px-4 py-2.5 text-[11px] font-montserrat uppercase tracking-[0.18em] font-medium transition-colors cursor-pointer"
      >
        {isDownloading ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Creating PDF...</span>
          </>
        ) : (
          <>
            <span aria-hidden="true">↓</span>
            <span>Download the Full Specs</span>
          </>
        )}
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {/* Branded Watermarked PDF Dossier Download */}
      <button
        type="button"
        onClick={handleDownloadPdf}
        disabled={isDownloading}
        className="inline-flex items-center gap-2 bg-maroon hover:bg-maroon-deep disabled:opacity-70 text-white border border-gold px-4 py-2.5 text-xs font-montserrat uppercase tracking-[0.16em] font-semibold transition-all shadow-xs cursor-pointer"
      >
        {isDownloading ? (
          <>
            <Loader2 className="w-3.5 h-3.5 text-gold animate-spin" />
            <span>Creating PDF...</span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5 text-gold" />
            <span>Download Dossier PDF</span>
          </>
        )}
      </button>

      {/* Share Dropdown / Native Share */}
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={handleNativeShare}
          aria-expanded={shareOpen}
          className="inline-flex items-center gap-2 bg-white hover:bg-ivory text-maroon-deep border border-stone-300 hover:border-gold px-4 py-2.5 text-xs font-montserrat uppercase tracking-[0.16em] font-semibold transition-all cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5 text-gold-dark" />
          <span>Share</span>
          <ChevronDown className="w-3 h-3 text-stone-400" />
        </button>

        {shareOpen && (
          <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-60 bg-white border border-gold/50 shadow-xl z-50 py-1.5">
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-montserrat text-maroon-deep hover:bg-ivory transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-gold-dark shrink-0" />
              )}
              <span>{copied ? "Link Copied!" : "Copy Product Link"}</span>
            </button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setShareOpen(false)}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-montserrat text-maroon-deep hover:bg-ivory transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Share via WhatsApp</span>
            </a>

            <a
              href={`mailto:?subject=${encodeURIComponent(
                `${product.name} | INTIOSS Luxury Surfaces`
              )}&body=${encodeURIComponent(shareText)}`}
              onClick={() => setShareOpen(false)}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-montserrat text-maroon-deep hover:bg-ivory transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-gold-dark shrink-0" />
              <span>Share via Email</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
