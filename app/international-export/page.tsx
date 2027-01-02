import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Globe, Layers, MessageSquare, Mail, Sparkles, Compass } from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { SITE_CONFIG, getWhatsAppUrl } from "@/lib/config";
import { HexagonBackground } from "@/components/brand/HexagonBackground";

export const metadata: Metadata = {
  title: "International Marble & Gemstone Slab Export",
  description:
    "Direct export inquiries for semi-precious stone slabs, backlit gemstone surfaces, imported marble, and quartzite from India for global projects.",
  keywords: [
    "semi precious stone slabs exporter India",
    "luxury marble supplier export India",
    "backlit agate slabs international supply",
    "amethyst slab manufacturer India",
    "architectural stone export Mumbai Kishangarh",
  ],
  alternates: {
    canonical: "/international-export",
    languages: {
      "en-IN": "https://intioss.com/international-export",
      en: "https://intioss.com/international-export",
      "x-default": "https://intioss.com/international-export",
    },
  },
  openGraph: {
    title: "International Export & Global Architectural Stone Supply | INTIOSS Luxury Surfaces",
    description:
      "Bespoke semi-precious stone slabs, backlit surfaces, and curated natural stone lots prepared for international architectural and hospitality projects.",
    url: "https://intioss.com/international-export",
    type: "website",
    images: [
      {
        url: "/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        width: 1200,
        height: 630,
        alt: "INTIOSS International Stone Supply",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "International Export & Global Architectural Stone Supply",
    description:
      "Explore curated natural and semi-precious stone surfaces from INTIOSS Luxury Surfaces for global architectural projects.",
    images: ["/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp"],
  },
};

const EXPORT_FAQS = [
  {
    question: "Which stone categories can international buyers enquire about?",
    answer:
      "Architects, interior designers, fabricators, and trade buyers outside India can enquire about our complete catalog of 106 surfaces—including 45 semi-precious stone slabs (Agate, Amethyst, Crystal, Jasper, Tiger Eye, Gemstones, Mother of Pearl, Petrified Wood) and 61 natural stone lots (Marble, Quartzite, Travertine).",
  },
  {
    question: "How can overseas clients evaluate slabs remotely before ordering?",
    answer:
      "Every lot page publishes full-slab photography, dimensions, thickness, and a fullscreen Slab Inspector with HEX color sampling. Clients can also toggle Light ON / OFF previews on backlit semi-precious stones and generate 2-slab or 4-slab dry-lay PNG exports in our Book Match Studio.",
  },
  {
    question: "Can semi-precious stone slabs be crafted to custom project dimensions?",
    answer:
      "Yes. Semi-precious stone surfaces are produced on an order basis to match architectural drawings, feature walls, bar counters, vanity tops, and bespoke furniture pieces.",
  },
  {
    question: "How do I discuss shipping, packing, and documentation for my country?",
    answer:
      "Contact our team directly via WhatsApp (+91 99301 71096) or email (info@intioss.com) with your project city, required stone lots, dimensions, and timeline so we can prepare a tailored response.",
  },
];

export default function InternationalExportPage() {
  const naturalCount = PRODUCTS.filter((p) => p.category === "Natural Stones").length;
  const semiCount = PRODUCTS.filter((p) => p.category === "Semi-Precious Stones").length;
  const backlitCount = PRODUCTS.filter((p) => p.backlight?.enabled).length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "https://intioss.com/international-export#webpage",
        url: "https://intioss.com/international-export",
        name: "International Export & Global Architectural Stone Supply",
        description:
          "Direct architectural supply inquiries for natural marble, exotic quartzite, and bespoke semi-precious stone slabs from India.",
        isPartOf: { "@id": "https://intioss.com/#website" },
        about: { "@id": "https://intioss.com/#organization" },
      },
      {
        "@type": "Service",
        name: "International Architectural Stone Curation & Export Inquiry",
        provider: { "@id": "https://intioss.com/#organization" },
        areaServed: [
          "United Arab Emirates",
          "United States",
          "United Kingdom",
          "Saudi Arabia",
          "Qatar",
          "Singapore",
          "Australia",
          "Europe",
          "India",
        ],
        serviceType:
          "Natural marble slabs, exotic quartzite, semi-precious stone slabs, backlit gemstone surfaces",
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
            name: "International Export",
            item: "https://intioss.com/international-export",
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": "https://intioss.com/international-export#faq",
        mainEntity: EXPORT_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-ivory text-maroon pt-20 md:pt-28 pb-24 md:pb-28 relative overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HexagonBackground
        theme="light"
        intensity="subtle"
        showPattern={true}
        showFloating={false}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-[11px] font-raleway uppercase tracking-[0.22em] text-stone-600 font-medium mb-6"
        >
          <Link href="/" className="hover:text-maroon transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="text-maroon font-semibold">International Export</span>
        </nav>

        {/* Hero */}
        <header className="max-w-3xl mb-12 md:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-gold/45 text-[11px] font-montserrat uppercase tracking-[0.2em] text-maroon font-semibold mb-4">
            <Globe className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
            <span>Global Trade &amp; Architectural Inquiries</span>
          </div>

          <h1 className="font-marcellus text-[2rem] leading-[1.15] sm:text-5xl text-maroon tracking-wide">
            International Supply of Semi-Precious &amp; Natural Stone Slabs
          </h1>

          <p className="font-jost text-sm sm:text-base text-stone-700 mt-4 leading-relaxed">
            Backed by over 55 years of group heritage through {SITE_CONFIG.group},{" "}
            {SITE_CONFIG.parentBrand.name}, and Marmo Granite International, INTIOSS supports
            architects, interior designers, hospitality studios, and trade buyers in India and
            overseas with lot-verified natural stone and order-basis semi-precious surfaces.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            <a
              href={getWhatsAppUrl(
                "Hello INTIOSS, I would like to discuss an international stone supply or export inquiry."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-maroon hover:bg-maroon-deep text-ivory border border-gold px-5 py-3 text-xs font-montserrat uppercase tracking-[0.16em] font-semibold transition-colors"
            >
              <MessageSquare className="w-4 h-4 text-gold" aria-hidden="true" />
              <span>WhatsApp Export Desk</span>
            </a>
            <a
              href={`mailto:${SITE_CONFIG.email}?subject=International%20Stone%20Inquiry`}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-white hover:bg-[#FAF7F2] text-maroon border border-gold/55 px-5 py-3 text-xs font-montserrat uppercase tracking-[0.16em] font-semibold transition-colors"
            >
              <Mail className="w-4 h-4 text-gold-dark" aria-hidden="true" />
              <span>{SITE_CONFIG.email}</span>
            </a>
          </div>
        </header>

        {/* Key Portfolio Summary */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <div className="bg-white border border-gold/35 p-6 shadow-xs">
            <Layers className="w-5 h-5 text-gold-dark mb-3" aria-hidden="true" />
            <h2 className="font-marcellus text-2xl text-maroon-deep">
              {semiCount} Semi-Precious Slabs
            </h2>
            <p className="font-jost text-sm text-stone-700 mt-2 leading-relaxed">
              Agate, Amethyst, Crystal, Gemstones, Jasper, Tiger Eye, Mother of Pearl, and
              Petrified Wood crafted on an order basis—including {backlitCount} backlit Light ON /
              OFF varieties.
            </p>
            <Link
              href="/collections/semi-precious-stone-slabs"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-montserrat uppercase tracking-[0.14em] font-semibold text-maroon hover:underline"
            >
              <span>Browse Semi-Precious</span>
              <ArrowRight className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
            </Link>
          </div>

          <div className="bg-white border border-gold/35 p-6 shadow-xs">
            <Sparkles className="w-5 h-5 text-gold-dark mb-3" aria-hidden="true" />
            <h2 className="font-marcellus text-2xl text-maroon-deep">
              {naturalCount} Natural Stone Lots
            </h2>
            <p className="font-jost text-sm text-stone-700 mt-2 leading-relaxed">
              Individual lot-numbered Italian marble, Turkish beige marble, Greek white marble,
              exotic quartzite, and travertine slabs with documented dimensions and thickness.
            </p>
            <Link
              href="/collections/imported-marble"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-montserrat uppercase tracking-[0.14em] font-semibold text-maroon hover:underline"
            >
              <span>Browse Marble Lots</span>
              <ArrowRight className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
            </Link>
          </div>

          <div className="bg-white border border-gold/35 p-6 shadow-xs">
            <Compass className="w-5 h-5 text-gold-dark mb-3" aria-hidden="true" />
            <h2 className="font-marcellus text-2xl text-maroon-deep">
              Remote Digital Selection
            </h2>
            <p className="font-jost text-sm text-stone-700 mt-2 leading-relaxed">
              Review slabs online before booking a viewing or call: interactive 2-slab &amp; 4-slab
              Book Match PNG dry-lay export, Light ON / OFF comparison, and fullscreen color sampling.
            </p>
            <Link
              href="/book-match"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-montserrat uppercase tracking-[0.14em] font-semibold text-maroon hover:underline"
            >
              <span>Open Book Match Studio</span>
              <ArrowRight className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Indian Hubs & Appointment Access */}
        <section className="mb-16 pt-12 border-t border-gold/25">
          <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep mb-6">
            India Operations &amp; Private Viewing Hubs
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SITE_CONFIG.locations.map((loc) => (
              <div key={loc.id} className="bg-white border border-stone-200 p-6">
                <h3 className="font-marcellus text-xl text-maroon-deep">{loc.title}</h3>
                <p className="font-montserrat text-xs font-semibold text-stone-700 mt-1">
                  {loc.subheading}
                </p>
                <p className="font-jost text-sm text-stone-700 mt-3 leading-relaxed">
                  {loc.address || loc.visitNote}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Export FAQs */}
        <section className="pt-12 border-t border-gold/25">
          <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep mb-6">
            International Inquiry FAQs
          </h2>
          <div className="divide-y divide-stone-200 border-y border-stone-200">
            {EXPORT_FAQS.map((faq, idx) => (
              <details key={faq.question} open={idx === 0} className="group py-4">
                <summary className="min-h-[44px] flex items-center justify-between gap-4 cursor-pointer list-none font-marcellus text-base sm:text-lg text-maroon-deep hover:text-maroon transition-colors">
                  <span>{faq.question}</span>
                  <span
                    aria-hidden="true"
                    className="text-gold-dark font-montserrat text-xl leading-none shrink-0 select-none"
                  >
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                </summary>
                <p className="mt-3 pr-8 font-jost text-sm text-stone-700 leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
