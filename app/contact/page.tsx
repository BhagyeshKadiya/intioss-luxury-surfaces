import React from "react";
import Link from "next/link";
import { SITE_CONFIG, getWhatsAppUrl } from "@/lib/config";
import { ConsultationSection } from "@/components/sections/ConsultationSection";
import { Phone, Mail, MapPin, Clock, MessageSquare, Navigation } from "lucide-react";
import type { Metadata } from "next";
import { HexagonBackground } from "@/components/brand/HexagonBackground";

export const metadata: Metadata = {
  title: {
    absolute: "Private Stone Viewing — Mumbai, Silvassa & Kishangarh | INTIOSS",
  },
  description:
    "Arrange a private marble viewing in Mumbai, a factory visit in Silvassa, or a semi-precious stone viewing in Kishangarh by appointment with INTIOSS.",
  alternates: {
    canonical: "/contact",
    languages: {
      "en-IN": "https://intioss.com/contact",
      en: "https://intioss.com/contact",
      "x-default": "https://intioss.com/contact",
    },
  },
  openGraph: {
    title: "Contact Us | INTIOSS Luxury Surfaces",
    description:
      "Arrange a private stone viewing in Mumbai, a factory visit in Silvassa, or a semi-precious stone viewing in Kishangarh by appointment.",
    url: "https://intioss.com/contact",
    type: "website",
    images: [
      {
        url: "/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        width: 1200,
        height: 630,
        alt: "Contact INTIOSS Luxury Surfaces",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact Us | INTIOSS Luxury Surfaces",
    description:
      "Book a private appointment in Mumbai, Silvassa, or Kishangarh with INTIOSS Luxury Surfaces.",
    images: ["/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp"],
  },
};

const contactJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ContactPage",
      "@id": "https://intioss.com/contact#webpage",
      url: "https://intioss.com/contact",
      name: "Contact Us | INTIOSS Luxury Surfaces",
      about: { "@id": "https://intioss.com/#organization" },
      isPartOf: { "@id": "https://intioss.com/#website" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://intioss.com",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Contact",
          item: "https://intioss.com/contact",
        },
      ],
    },
  ],
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-ivory text-maroon pt-20 md:pt-28 pb-16 md:pb-20 relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactJsonLd) }}
      />
      {/* Luxury Animated Hexagon Background */}
      <HexagonBackground
        theme="light"
        intensity="subtle"
        showPattern={true}
        showFloating={true}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10 md:mb-16 relative z-10">
        {/* Introduction */}
        <div className="text-center max-w-3xl mx-auto mb-10 md:mb-14">
          <span className="font-montserrat font-semibold text-xs sm:text-sm uppercase tracking-[0.22em] md:tracking-[0.3em] text-maroon mb-2.5 md:mb-3 block">
            Private Appointments
          </span>
          <h1 className="font-marcellus text-[2rem] leading-[1.15] sm:text-6xl text-maroon">
            Connect With Us
          </h1>
          <p className="font-jost text-sm sm:text-base text-stone-700 mt-3.5 md:mt-4 leading-relaxed">
            Whether you&apos;re choosing marble for a home, exploring semi-precious surfaces or planning a factory visit, our team can help you arrange a visit around your project.
          </p>
          <p className="mt-4 font-montserrat text-xs sm:text-sm text-maroon font-medium flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span>
              Call or WhatsApp{" "}
              <a
                href={SITE_CONFIG.phoneHref}
                className="font-semibold underline underline-offset-4 decoration-gold/70 hover:text-maroon-deep transition-colors"
              >
                {SITE_CONFIG.phoneDisplay}
              </a>
            </span>
            <span aria-hidden="true" className="text-gold-dark">
              •
            </span>
            <span>
              Email{" "}
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="font-semibold underline underline-offset-4 decoration-gold/70 hover:text-maroon-deep transition-colors"
              >
                {SITE_CONFIG.email}
              </a>
            </span>
            <span aria-hidden="true" className="text-gold-dark">
              •
            </span>
            <Link
              href="/international-export"
              className="font-semibold underline underline-offset-4 decoration-gold/70 hover:text-maroon-deep transition-colors"
            >
              International Inquiries
            </Link>
          </p>
        </div>

        {/* Cards Heading */}
        <div className="mb-6 md:mb-8">
          <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon text-center">
            Visit &amp; Explore
          </h2>
        </div>

        {/* Three Location Cards (Mumbai first on mobile) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-7">
          {SITE_CONFIG.locations.map((loc, idx) => (
            <article
              key={loc.id}
              id={loc.id}
              data-location-card={loc.id}
              className="scroll-mt-28 bg-white border border-[#DDB62B]/35 p-6 sm:p-7 shadow-sm flex flex-col justify-between"
            >
              <div>
                <span className="font-montserrat text-[10px] uppercase tracking-[0.25em] text-maroon block mb-1 font-semibold">
                  Location 0{idx + 1}
                </span>
                <h3 className="font-marcellus text-2xl text-maroon leading-snug">
                  {loc.title}
                </h3>
                <p className="font-montserrat text-xs text-stone-700 font-semibold mt-1">
                  {loc.subheading}
                </p>

                <p className="font-jost text-sm text-stone-700 leading-relaxed mt-4">
                  {loc.description}
                </p>

                <div className="mt-5 pt-4 border-t border-[#DDB62B]/20 space-y-3 font-jost text-xs sm:text-sm text-maroon/95">
                  {loc.venueName && loc.address && (
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <strong className="font-montserrat text-xs font-semibold text-maroon-deep block">
                          {loc.venueName}
                        </strong>
                        <span className="text-stone-700 leading-relaxed block mt-0.5">
                          {loc.address}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-gold-dark shrink-0" aria-hidden="true" />
                    <span className="font-medium text-maroon-deep">{loc.hours}</span>
                  </div>

                  <p className="text-xs text-stone-700 leading-relaxed">
                    {loc.visitNote}
                  </p>
                </div>
              </div>

              {/* Separate Accessible Action Buttons */}
              <div className="mt-6 pt-4 border-t border-[#DDB62B]/20 flex flex-col gap-2.5">
                {loc.mapsUrl && (
                  <a
                    href={loc.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-maroon text-maroon bg-ivory hover:bg-maroon/5 text-xs font-montserrat uppercase tracking-[0.14em] font-semibold transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5 text-maroon shrink-0" aria-hidden="true" />
                    <span>Get Directions</span>
                  </a>
                )}

                <a
                  href={getWhatsAppUrl(loc.whatsappText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-maroon-deep hover:bg-maroon text-ivory border border-gold/60 text-xs font-montserrat uppercase tracking-[0.14em] font-semibold transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-gold shrink-0" aria-hidden="true" />
                  <span>{loc.whatsappLabel}</span>
                </a>

                {loc.secondaryWhatsappLabel && loc.secondaryWhatsappText && (
                  <a
                    href={getWhatsAppUrl(loc.secondaryWhatsappText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gold hover:bg-gold-light text-maroon-deep border border-maroon-deep/25 text-xs font-montserrat uppercase tracking-[0.14em] font-semibold transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-maroon-deep shrink-0" aria-hidden="true" />
                    <span>{loc.secondaryWhatsappLabel}</span>
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Embedded Booking Form */}
      <ConsultationSection />
    </div>
  );
}
