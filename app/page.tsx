import type { Metadata } from "next";
import { HeroSection } from "@/components/sections/HeroSection";
import { CategoryShowcaseScroller } from "@/components/sections/CategoryShowcaseScroller";
import { ColorStoneSelector } from "@/components/sections/ColorStoneSelector";
import { ApplicationSelector } from "@/components/sections/ApplicationSelector";
import { LegacySection } from "@/components/sections/LegacySection";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { ConsultationSection } from "@/components/sections/ConsultationSection";
import { FaqSection } from "@/components/sections/FaqSection";
import { FAQS } from "@/data/faqs";

export const metadata: Metadata = {
  title: {
    absolute: "INTIOSS | Imported Marble, Quartzite & Semi-Precious Slabs",
  },
  alternates: {
    canonical: "/",
    languages: {
      "en-IN": "https://intioss.com/",
      en: "https://intioss.com/",
      "x-default": "https://intioss.com/",
    },
  },
};

const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://intioss.com/#webpage",
      url: "https://intioss.com",
      name: "INTIOSS Luxury Surfaces | Imported Marble, Quartzite & Semi-Precious Stone Slabs",
      isPartOf: { "@id": "https://intioss.com/#website" },
      about: { "@id": "https://intioss.com/#organization" },
      inLanguage: "en",
    },
    {
      "@type": "FAQPage",
      "@id": "https://intioss.com/#faq",
      mainEntity: FAQS.map((faq) => ({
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

export default function HomePage() {
  return (
    <div className="relative w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      {/* 4.1 Hero (Cinematic Video, Center Logo Scroll Morph, Marcellus Tagline) */}
      <HeroSection />

      {/* 4.2 Curated Surfaces & Solutions Unified Interactive Showcase (Fit-in-One-Screen Expandable Accordion) */}
      <CategoryShowcaseScroller />

      {/* 4.3 Select Color Wise (Interactive Chromatic Stone Palette) */}
      <ColorStoneSelector />

      {/* 4.4 Application-wise Selection (Find your stone by space) */}
      <ApplicationSelector />

      {/* 4.5 Our Legacy (55+ Years, Animated Counters, Quality Marble Link) */}
      <LegacySection />

      {/* 4.6 Testimonials */}
      <TestimonialsSection />

      {/* 4.7 Book Consultation Form (2 Columns, Floating Inputs, WhatsApp handoff) */}
      <ConsultationSection />

      {/* 4.8 FAQ (Restyled Hairline Accordion with Gold Icons) */}
      <FaqSection />
    </div>
  );
}
