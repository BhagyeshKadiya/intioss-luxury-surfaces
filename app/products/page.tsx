import type { Metadata } from "next";
import ProductsCatalogClient from "@/components/products/ProductsCatalogClient";
import { PRODUCTS } from "@/data/products";

export const metadata: Metadata = {
  title: "Surface Catalog | Italian Marble, Exotic Quartzite & Architectural Stone",
  description:
    "Explore INTIOSS Luxury Surfaces' curated catalog of imported Italian marble, imported quartzite, semi-precious stones, and bookmatched architectural slabs across India.",
  alternates: {
    canonical: "/products",
  },
  openGraph: {
    title: "Surface Catalog | INTIOSS Luxury Surfaces",
    description:
      "Browse rare imported Italian marble, exotic Brazilian quartzite, and bespoke architectural stone slabs across Mumbai, Silvassa, Kishangarh, and pan-India.",
    url: "https://intioss.com/products",
    type: "website",
    images: [
      {
        url: "/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        width: 1200,
        height: 630,
        alt: "INTIOSS Luxury Surfaces Catalog",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Surface Catalog | INTIOSS Luxury Surfaces",
    description:
      "Explore INTIOSS Luxury Surfaces' curated collection of Italian marble, quartzite, travertine, and semi-precious stone slabs.",
    images: ["/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp"],
  },
};

const catalogJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": "https://intioss.com/products#collection",
      name: "INTIOSS Luxury Surfaces Catalog",
      url: "https://intioss.com/products",
      description:
        "Curated collection of rare imported Italian marble, exotic quartzite, semi-precious gemstones, and architectural stone slabs in India.",
      isPartOf: { "@id": "https://intioss.com/#website" },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: PRODUCTS.length,
        itemListElement: PRODUCTS.map((product, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: product.name,
          url: `https://intioss.com/products/${product.slug}`,
        })),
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
          name: "Catalogue",
          item: "https://intioss.com/products",
        },
      ],
    },
  ],
};

export default function ProductsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(catalogJsonLd) }}
      />
      <ProductsCatalogClient />
    </>
  );
}
