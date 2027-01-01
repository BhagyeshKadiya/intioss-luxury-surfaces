import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Architectural Surface Gallery | Marble, Quartzite & Semi-Precious Installations",
  description:
    "Explore the INTIOSS architectural gallery featuring rare Italian marble, exotic quartzite, backlit semi-precious stones, kitchens, living spaces, bathrooms, and bespoke interiors.",
  alternates: {
    canonical: "/gallery",
  },
  openGraph: {
    title: "Architectural Surface Gallery | INTIOSS Luxury Surfaces",
    description:
      "Curated natural stone, quartzite, and backlit semi-precious surface applications across luxury interiors and architectural spaces.",
    url: "https://intioss.com/gallery",
    type: "website",
    images: [
      {
        url: "/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        width: 1200,
        height: 630,
        alt: "INTIOSS Architectural Surface Gallery",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Architectural Surface Gallery | INTIOSS Luxury Surfaces",
    description:
      "Browse Italian marble, quartzite, and backlit semi-precious stone installations curated by INTIOSS Luxury Surfaces.",
    images: ["/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp"],
  },
};

const galleryJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ImageGallery",
      "@id": "https://intioss.com/gallery#gallery",
      name: "INTIOSS Architectural Surface Gallery",
      url: "https://intioss.com/gallery",
      description:
        "Curated gallery of Italian marble, quartzite, travertine, and backlit semi-precious stone installations.",
      isPartOf: { "@id": "https://intioss.com/#website" },
      publisher: { "@id": "https://intioss.com/#organization" },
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
          name: "Gallery",
          item: "https://intioss.com/gallery",
        },
      ],
    },
  ],
};

export default function GalleryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(galleryJsonLd) }}
      />
      {children}
    </>
  );
}
