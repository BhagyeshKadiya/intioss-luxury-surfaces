import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Book Match Studio — 2 & 4-Slab Mirroring",
  description:
    "Preview real Italian marble, quartzite, and backlit semi-precious stone slabs in 2-slab and 4-slab bookmatch layouts with dry-lay PNG export.",
  alternates: {
    canonical: "/book-match",
    languages: {
      "en-IN": "https://intioss.com/book-match",
      en: "https://intioss.com/book-match",
      "x-default": "https://intioss.com/book-match",
    },
  },
  openGraph: {
    title: "Book Match Studio | INTIOSS Luxury Surfaces",
    description:
      "Interactive 2-slab and 4-slab mirrored bookmatching studio with Light ON / OFF preview for translucent semi-precious stones and PNG dry-lay downloads.",
    url: "https://intioss.com/book-match",
    type: "website",
    images: [
      {
        url: "/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        width: 1200,
        height: 630,
        alt: "INTIOSS Interactive Book Match Studio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Book Match Studio | INTIOSS Luxury Surfaces",
    description:
      "Preview 2-slab and 4-slab mirrored marble, quartzite, and semi-precious stone layouts online.",
    images: ["/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp"],
  },
};

const bookMatchJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": "https://intioss.com/book-match#app",
      name: "INTIOSS Book Match Studio",
      url: "https://intioss.com/book-match",
      applicationCategory: "DesignApplication",
      operatingSystem: "Web",
      description:
        "Interactive 2-slab and 4-slab bookmatch mirroring preview and dry-lay PNG export tool for natural and semi-precious stone slabs.",
      publisher: { "@id": "https://intioss.com/#organization" },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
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
          name: "Book Match Studio",
          item: "https://intioss.com/book-match",
        },
      ],
    },
  ],
};

export default function BookMatchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(bookMatchJsonLd) }}
      />
      <h1 className="sr-only">
        INTIOSS Book Match Studio — Interactive 2-Slab and 4-Slab Marble, Quartzite and Semi-Precious Stone Mirroring
      </h1>
      {children}
    </>
  );
}
