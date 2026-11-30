import type { Metadata } from "next";
import ProductsCatalogClient from "@/components/products/ProductsCatalogClient";
import { PRODUCTS } from "@/data/products";

export const metadata: Metadata = {
  title: "Surface Catalog | Italian Marble, Exotic Quartzite & Architectural Stone",
  description:
    "Explore INTIOSS Luxury Surfaces' curated catalog of rare imported Italian marble, Mohs 7 exotic quartzite, semi-precious stones, and bookmatched architectural slabs across India.",
  alternates: {
    canonical: "/products",
  },
  openGraph: {
    title: "Surface Catalog | INTIOSS Luxury Surfaces",
    description:
      "Browse rare imported Italian marble, exotic Brazilian quartzite, and bespoke architectural stone slabs across Mumbai, Silvassa, Kishangarh, and pan-India.",
    url: "https://intioss.com/products",
    type: "website",
  },
};

const catalogJsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": "https://intioss.com/products#collection",
  name: "INTIOSS Luxury Surfaces Catalog",
  url: "https://intioss.com/products",
  description:
    "Curated collection of rare imported Italian marble, exotic quartzite, semi-precious gemstones, and architectural stone slabs in India.",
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
