import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { HexagonBackground } from "@/components/brand/HexagonBackground";

export const metadata: Metadata = {
  title: "Our Provenance — 55+ Years in Natural Stone",
  description:
    "Over 55 years of heritage in sourcing, processing, and curating Italian marble, quartzite, and semi-precious stone slabs for architects and homeowners.",
  alternates: {
    canonical: "/about",
    languages: {
      "en-IN": "https://intioss.com/about",
      en: "https://intioss.com/about",
      "x-default": "https://intioss.com/about",
    },
  },
  openGraph: {
    title: "Our Provenance | About INTIOSS — 55+ Years of Luxury Surfaces",
    description:
      "More than five decades of sourcing and curating exquisite marble, quartzite, and rare semi-precious stones for architects, designers, and homeowners.",
    url: "https://intioss.com/about",
    type: "website",
    images: [
      {
        url: "/images/legacy-founder.jpg",
        width: 800,
        height: 1200,
        alt: "INTIOSS Provenance — 55+ Years of Heritage and Mastery",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Our Provenance | About INTIOSS — 55+ Years of Luxury Surfaces",
    description:
      "Over 55+ years of expertise in natural marble, quartzite, and rare semi-precious stones.",
    images: ["/images/legacy-founder.jpg"],
  },
};

const aboutJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      "@id": "https://intioss.com/about#webpage",
      url: "https://intioss.com/about",
      name: "Our Provenance | About INTIOSS",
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
          name: "Our Provenance",
          item: "https://intioss.com/about",
        },
      ],
    },
  ],
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-ivory text-maroon pt-20 md:pt-36 pb-28 md:pb-32 relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutJsonLd) }}
      />
      {/* Luxury Animated Hexagon Background: Exact INTIOSS Logo Symbols with Quiet Luxury Prismatic Sheen */}
      <HexagonBackground
        theme="light"
        intensity="subtle"
        showPattern={true}
        showFloating={true}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-[11px] font-raleway uppercase tracking-[0.25em] text-stone-600 font-medium mb-8">
          <Link href="/" className="hover:text-maroon transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="text-maroon font-semibold">Our Provenance</span>
        </div>

        {/* Main Editorial Presentation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Column: Narrative Content */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-8">
            <div className="space-y-3">
              <span className="inline-block font-raleway font-semibold text-xs sm:text-sm uppercase tracking-[0.35em] text-maroon">
                Our Provenance
              </span>
              <h1 className="font-marcellus text-[1.85rem] leading-[1.18] sm:text-5xl lg:text-6xl text-maroon font-normal tracking-wide sm:leading-[1.15]">
                Over 55+ Years of Expertise, Experience, and Enduring Trust.
              </h1>
            </div>

            <div className="w-20 h-px bg-gold/50" />

            <p className="font-marcellus text-lg sm:text-xl text-maroon leading-relaxed">
              INTIOSS is the culmination of more than five decades dedicated to realizing spaces of authentic class, sophistication, and timeless permanence.
            </p>

            <div className="font-poppins text-sm sm:text-base text-stone-700 leading-relaxed space-y-4">
              <p>
                True luxury in natural stone cannot be manufactured; it is discovered, understood, and precisely finished. For over half a century, our lineage has been defined by an unwavering dedication to the earth’s most extraordinary geological creations. What began as a foundational mastery of stone masonry has evolved into INTIOSS—a house dedicated to sourcing and curating exquisite marble and rare semiprecious stones for discerning architects, designers, and homeowners.
              </p>
            </div>

            {/* Editorial CTAs */}
            <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
              <Link
                href="/products"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-maroon hover:bg-maroon-deep text-white px-6 py-3.5 text-xs font-montserrat uppercase tracking-[0.18em] sm:tracking-[0.2em] font-medium border border-gold transition-all duration-200 active:scale-95 shadow-sm"
              >
                <span>Explore Curated Surfaces</span>
                <ArrowRight className="w-3.5 h-3.5 text-gold" />
              </Link>
              <Link
                href="/contact"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-white hover:bg-ivory text-maroon px-6 py-3.5 text-xs font-montserrat uppercase tracking-[0.18em] sm:tracking-[0.2em] font-medium border border-gold/40 hover:border-gold transition-all duration-200 active:scale-95 shadow-sm"
              >
                <span>Private Consultation</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Single Archival Image with Luxury Framing */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-md">
              {/* Outer decorative framing */}
              <div className="absolute -inset-3 sm:-inset-4 border border-gold/25 pointer-events-none" />
              <div className="relative aspect-[2/3] w-full overflow-hidden border border-gold/50 shadow-2xl bg-stone-100">
                <Image
                  src="/images/legacy-founder.jpg"
                  alt="INTIOSS Provenance — 55+ Years of Heritage and Mastery"
                  fill
                  priority
                  className="object-cover object-center"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 450px"
                />
                {/* Subtle luxury vignette gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-maroon/30 via-transparent to-transparent pointer-events-none" />
              </div>
              <div className="mt-3 text-center">
                <span className="font-raleway text-[11px] uppercase tracking-[0.25em] text-stone-600 font-medium">
                  Five Decades of Architectural Reverence
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
