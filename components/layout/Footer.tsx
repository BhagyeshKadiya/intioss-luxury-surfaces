"use client";

import React, { useState } from "react";
import Link from "next/link";
import { IntiossHexagon } from "@/components/brand/IntiossHexagon";
import { IntiossPattern } from "@/components/brand/IntiossPattern";
import { SITE_CONFIG, getWhatsAppUrl } from "@/lib/config";
import { ExternalLink, Check, Instagram, Linkedin, Youtube, ChevronDown } from "lucide-react";

export function Footer() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusKind, setStatusKind] = useState<"idle" | "success" | "unavailable">("idle");
  const [openSection, setOpenSection] = useState<"products" | "services" | "locations" | null>("locations");

  const toggleSection = (section: "products" | "services" | "locations") => {
    setOpenSection((prev) => (prev === section ? null : section));
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError("Please enter a valid email address.");
      setSubscribed(false);
      setStatusMessage("");
      setStatusKind("idle");
      return;
    }

    const endpoint = process.env.NEXT_PUBLIC_NEWSLETTER_ENDPOINT?.trim();
    if (!endpoint) {
      setEmailError("");
      setSubscribed(false);
      setStatusKind("unavailable");
      setStatusMessage(
        `Updates signup is currently unavailable online. Please contact us at ${SITE_CONFIG.email} or ${SITE_CONFIG.phoneDisplay}.`
      );
      return;
    }

    setEmailError("");
    setStatusMessage("");
    setStatusKind("idle");
    setSubscribed(false);
    setSubmitting(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
        signal: controller.signal,
      });
      if (!res.ok) {
        setEmailError("Unable to complete signup right now. Please try again later.");
        return;
      }
      setSubscribed(true);
      setStatusKind("success");
      setStatusMessage("Thank you for subscribing to INTIOSS updates.");
      setEmail("");
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setEmailError(
        isAbort
          ? "Signup request timed out. Please try again."
          : "Network error while submitting signup. Please try again."
      );
    } finally {
      window.clearTimeout(timeoutId);
      setSubmitting(false);
    }
  };

  return (
    <footer className="relative bg-[#160409] text-ivory pt-12 md:pt-20 pb-[calc(var(--mobile-content-bottom-offset,96px)+1rem)] md:pb-14 overflow-hidden border-t-2 border-[#DDB62B]/40">
      {/* Faint Hexagon Watermark Pattern (Simple, No Animation, No Motion) */}
      <IntiossPattern opacity={0.05} />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Grid: 4 Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8 pb-16 border-b border-gold/20">
          {/* Col 1: INTIOSS & Group Companies (4 Cols) */}
          <div className="lg:col-span-4 flex flex-col items-start space-y-6">
            <Link
              href="/"
              onClick={(e) => {
                if (typeof window !== "undefined") {
                  const lenis = (window as any).__lenis;
                  if (lenis) {
                    lenis.scrollTo(0, { duration: 1.0 });
                  }
                  window.scrollTo({ top: 0, behavior: "smooth" });

                  if (window.location.pathname === "/") {
                    e.preventDefault();
                  }
                }
              }}
              className="inline-flex items-center transition-transform hover:scale-105 active:scale-95 select-none"
              aria-label="INTIOSS Home"
            >
              <IntiossHexagon
                size={72}
                className="drop-shadow-[0_4px_20px_rgba(221,182,43,0.35)]"
              />
            </Link>

            <p className="font-jost text-xs sm:text-sm text-ivory/90 leading-relaxed max-w-sm mt-2">
              Curators of rare imported marble, semi-precious gemstones, and bespoke architectural stone surfaces.
            </p>

            {/* Group Companies Section (Text-only until unmodified logo artwork is supplied) */}
            <div className="w-full pt-3 border-t border-gold/20">
              <span className="font-montserrat text-[10px] uppercase tracking-[0.25em] text-gold font-semibold block mb-3">
                INTIOSS Group Companies
              </span>
              <div className="space-y-2 text-xs font-jost text-ivory/90">
                <div className="flex items-start justify-between gap-2">
                  <strong className="text-ivory font-medium">Quality Marble</strong>
                  <span className="text-ivory/80 text-[11px] text-right">Premium Imported Marbles</span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <strong className="text-ivory font-medium">Marmo Granite International</strong>
                  <span className="text-ivory/80 text-[11px] text-right">Marble Block to Slab Processing</span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <strong className="text-ivory font-medium">Gandhi Civil Decor</strong>
                  <span className="text-ivory/80 text-[11px] text-right">Ultra Luxury Civil Interior Contracting</span>
                </div>
              </div>
            </div>
          </div>

          {/* Col 2: Products & Categories (2 Cols) */}
          <div className="lg:col-span-2 md:space-y-4 border-b border-gold/15 md:border-b-0 pb-3 md:pb-0">
            <div>
              <button
                type="button"
                onClick={() => toggleSection("products")}
                aria-expanded={openSection === "products"}
                aria-controls="footer-products-list"
                className="md:hidden w-full min-h-[44px] flex items-center justify-between text-left font-marcellus text-base uppercase tracking-wider text-gold"
              >
                <span>Products</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    openSection === "products" ? "rotate-180" : ""
                  }`}
                />
              </button>
              <h4 className="hidden md:block font-marcellus text-base uppercase tracking-wider text-gold border-b border-gold/20 pb-2">
                Products
              </h4>
            </div>
            <ul id="footer-products-list" className={`${openSection === "products" ? "block mt-2" : "hidden"} md:block md:mt-0 space-y-2.5 font-montserrat text-xs text-ivory/70`}>
              <li>
                <Link href="/products?category=Natural Stones" className="hover:text-gold transition-colors">
                  Natural Stones
                </Link>
              </li>
              <li>
                <Link href="/products?category=Semi-Precious Stones" className="hover:text-gold transition-colors">
                  Semi-Precious Stones
                </Link>
              </li>
              <li>
                <Link href="/products?category=Exclusive Table Tops — Stone" className="hover:text-gold transition-colors">
                  Table Tops
                </Link>
              </li>
              <li>
                <Link href="/products?category=Mosaics" className="hover:text-gold transition-colors">
                  Mosaics
                </Link>
              </li>
              <li>
                <Link href="/products?category=Stone Veneers" className="hover:text-gold transition-colors">
                  Stone Veneers
                </Link>
              </li>
              <li>
                <Link href="/products?category=Stone+Art" className="hover:text-gold transition-colors">
                  Stone Art
                </Link>
              </li>
              <li>
                <Link href="/products" className="text-gold hover:underline">
                  View Full Catalogue →
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Services (3 Cols) */}
          <div className="lg:col-span-3 md:space-y-4 border-b border-gold/15 md:border-b-0 pb-3 md:pb-0">
            <div>
              <button
                type="button"
                onClick={() => toggleSection("services")}
                aria-expanded={openSection === "services"}
                aria-controls="footer-services-list"
                className="md:hidden w-full min-h-[44px] flex items-center justify-between text-left font-marcellus text-base uppercase tracking-wider text-gold"
              >
                <span>Services</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    openSection === "services" ? "rotate-180" : ""
                  }`}
                />
              </button>
              <h4 className="hidden md:block font-marcellus text-base uppercase tracking-wider text-gold border-b border-gold/20 pb-2">
                Services
              </h4>
            </div>
            <ul id="footer-services-list" className={`${openSection === "services" ? "block mt-2" : "hidden"} md:block md:mt-0 space-y-2.5 font-montserrat text-xs text-ivory/70`}>
              <li>
                <Link href="/services#luxury-civil-contracting" className="hover:text-gold transition-colors">
                  Luxury Interior Civil Contracting
                </Link>
              </li>
              <li>
                <Link href="/services#marble-block-processing" className="hover:text-gold transition-colors">
                  Marble Processing
                </Link>
              </li>
              <li>
                <Link href="/services#stone-facades" className="hover:text-gold transition-colors">
                  Stone Facades
                </Link>
              </li>
              <li>
                <Link href="/services#cnc-waterjet" className="hover:text-gold transition-colors">
                  CNC & Waterjet
                </Link>
              </li>
              <li>
                <Link href="/services#international-stone-sourcing" className="hover:text-gold transition-colors">
                  International Stone Sourcing
                </Link>
              </li>
              <li>
                <Link href="/services#stone-restoration-maintenance" className="hover:text-gold transition-colors">
                  Stone Restoration & Maintenance
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Exactly Three Locations & Direct Line (3 Cols) */}
          <div className="lg:col-span-3 space-y-4">
            <div>
              <button
                type="button"
                onClick={() => toggleSection("locations")}
                aria-expanded={openSection === "locations"}
                aria-controls="footer-locations-list"
                className="md:hidden w-full min-h-[44px] flex items-center justify-between text-left font-marcellus text-base uppercase tracking-wider text-gold border-b border-gold/20 pb-2"
              >
                <span>Locations</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    openSection === "locations" ? "rotate-180" : ""
                  }`}
                />
              </button>
              <h4 className="hidden md:block font-marcellus text-base uppercase tracking-wider text-gold border-b border-gold/20 pb-2">
                Locations
              </h4>
            </div>
            <ul id="footer-locations-list" className={`${openSection === "locations" ? "flex" : "hidden"} md:flex flex-col gap-2 font-jost text-xs text-ivory/80 pt-1`}>
              <li className="flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold/70" />
                <Link href="/contact#mumbai" className="hover:text-gold transition-colors">
                  Mumbai
                </Link>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold/70" />
                <Link href="/contact#silvassa" className="hover:text-gold transition-colors">
                  Silvassa
                </Link>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold/70" />
                <Link href="/contact#kishangarh" className="hover:text-gold transition-colors">
                  Kishangarh
                </Link>
              </li>
            </ul>
            <div className="pt-2 border-t border-[#DDB62B]/15">
              <a
                href={SITE_CONFIG.phoneHref}
                className="inline-flex items-center min-h-[44px] sm:min-h-0 text-gold font-montserrat text-sm hover:underline font-semibold"
              >
                {SITE_CONFIG.phoneDisplay}
              </a>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="block text-ivory/80 text-xs hover:text-gold transition-colors"
              >
                {SITE_CONFIG.email}
              </a>
            </div>

            {/* Newsletter input */}
            <form onSubmit={handleSubscribe} noValidate className="pt-3">
              <label
                htmlFor="footer-newsletter-email"
                className="font-montserrat text-[10px] uppercase tracking-[0.2em] text-ivory/85 block mb-2 font-medium"
              >
                Subscribe for Updates
              </label>
              <div className="flex items-center border border-[#DDB62B]/40 rounded-sm overflow-hidden bg-black/20">
                <input
                  id="footer-newsletter-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  enterKeyHint="send"
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={
                    emailError
                      ? "footer-newsletter-error"
                      : statusMessage
                      ? "footer-newsletter-status"
                      : undefined
                  }
                  value={email}
                  disabled={submitting}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError("");
                    if (statusMessage) {
                      setStatusMessage("");
                      setStatusKind("idle");
                      setSubscribed(false);
                    }
                  }}
                  placeholder="Architect or Client Email"
                  required
                  className="bg-transparent px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs text-ivory placeholder:text-ivory/60 flex-1 min-w-0 focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  aria-label="Subscribe"
                  disabled={submitting}
                  aria-busy={submitting}
                  className="bg-gold text-maroon px-4 sm:px-5 py-2.5 min-h-[44px] text-xs font-montserrat font-semibold hover:bg-gold-light disabled:opacity-70 transition-colors shrink-0 whitespace-nowrap flex items-center justify-center min-w-[96px] sm:min-w-[100px] active:scale-95 cursor-pointer"
                >
                  {submitting ? "Sending..." : subscribed ? <Check className="w-4 h-4" aria-hidden="true" /> : "Subscribe"}
                </button>
              </div>
              {emailError && (
                <p id="footer-newsletter-error" role="alert" className="mt-1.5 text-[11px] font-jost text-red-300">
                  {emailError}
                </p>
              )}
              {statusMessage && !emailError && (
                <p
                  id="footer-newsletter-status"
                  role="status"
                  data-newsletter-status={statusKind}
                  className={`mt-1.5 text-[11px] font-jost ${
                    statusKind === "success" ? "text-gold" : "text-ivory/90"
                  }`}
                >
                  {statusMessage}
                </p>
              )}
            </form>

            {/* Social Channels after subscribe button */}
            <div className="pt-4 flex flex-col gap-2.5">
              <span className="font-montserrat text-[10px] uppercase tracking-[0.2em] text-ivory/85 block font-medium">
                Connect With Us
              </span>
              <div className="flex items-center gap-2.5">
                {/* Instagram */}
                <a
                  href={SITE_CONFIG.socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow INTIOSS on Instagram"
                  className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-gradient-to-tr hover:from-[#FD1D1D] hover:via-[#E1306C] hover:to-[#833AB4] text-ivory hover:text-white border border-[#DDB62B]/30 hover:border-transparent flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-xs cursor-pointer"
                >
                  <Instagram className="w-4 h-4" />
                </a>

                {/* LinkedIn */}
                <a
                  href={SITE_CONFIG.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Connect with INTIOSS on LinkedIn"
                  className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-[#0077B5] text-ivory hover:text-white border border-[#DDB62B]/30 hover:border-transparent flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-xs cursor-pointer"
                >
                  <Linkedin className="w-4 h-4 fill-current" />
                </a>

                {/* YouTube */}
                <a
                  href={SITE_CONFIG.socials.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Watch INTIOSS on YouTube"
                  className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-[#FF0000] text-ivory hover:text-white border border-[#DDB62B]/30 hover:border-transparent flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-xs cursor-pointer"
                >
                  <Youtube className="w-4 h-4" />
                </a>

                {/* WhatsApp */}
                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat with INTIOSS on WhatsApp"
                  className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-[#25D366] text-ivory hover:text-white border border-[#DDB62B]/30 hover:border-transparent flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-xs cursor-pointer"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="currentColor"
                    className="w-4 h-4"
                  >
                    <path d="M12.031 2C6.495 2 2 6.495 2 12.031c0 1.954.563 3.784 1.536 5.334L2 22l4.809-1.503c1.488.895 3.228 1.411 5.222 1.411 5.536 0 10.031-4.495 10.031-10.031C22.062 6.495 17.567 2 12.031 2zm0 18.283c-1.748 0-3.37-.532-4.717-1.442l-.338-.228-2.852.891.907-2.776-.251-.37c-1.026-1.512-1.569-3.284-1.569-5.127 0-4.57 3.717-8.287 8.287-8.287 4.57 0 8.287 3.717 8.287 8.287 0 4.57-3.717 8.287-8.287 8.287zm4.542-6.208c-.249-.125-1.472-.727-1.7-.81-.228-.083-.395-.125-.561.125-.166.25-.644.81-.789.977-.146.166-.291.187-.54.062-.249-.125-1.052-.388-2.003-1.236-.74-.66-1.24-1.476-1.385-1.725-.146-.249-.016-.384.108-.508.112-.112.249-.291.374-.437.125-.145.166-.25.25-.415.083-.166.042-.312-.021-.437-.062-.125-.561-1.352-.769-1.852-.202-.486-.407-.42-.561-.428-.145-.008-.312-.008-.478-.008-.166 0-.437.062-.665.312-.228.25-.873.853-.873 2.079 0 1.227.894 2.412 1.019 2.578.125.166 1.758 2.685 4.26 3.766.595.257 1.06.41 1.423.525.599.19 1.144.163 1.575.099.48-.072 1.472-.602 1.68-1.184.208-.582.208-1.081.145-1.185-.062-.104-.228-.166-.477-.291z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-jost text-ivory/80">
          <div>
            © {new Date().getFullYear()} INTIOSS – Luxury Surfaces. All rights reserved.
          </div>
          <div className="flex items-center gap-4 text-[11px] font-montserrat uppercase tracking-wider text-ivory/70">
            <Link href="/contact#mumbai" className="hover:text-gold transition-colors">
              Mumbai
            </Link>
            <span>·</span>
            <Link href="/contact#silvassa" className="hover:text-gold transition-colors">
              Silvassa
            </Link>
            <span>·</span>
            <Link href="/contact#kishangarh" className="hover:text-gold transition-colors">
              Kishangarh
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
