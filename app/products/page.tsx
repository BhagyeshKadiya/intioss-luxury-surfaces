import type { Metadata } from "next";
import Link from "next/link";
import ProductsCatalogClient from "@/components/products/ProductsCatalogClient";
import { PRODUCTS } from "@/data/products";
import { CURATED_COLLECTIONS } from "@/data/collections";

export const metadata: Metadata = {
  title: "Marble, Quartzite & Semi-Precious Catalog",
  description:
    "Explore 106 curated Italian marble, exotic quartzite, travertine, and backlit semi-precious stone slabs from INTIOSS Luxury Surfaces.",
  alternates: {
    canonical: "/products",
    languages: {
      "en-IN": "https://intioss.com/products",
      en: "https://intioss.com/products",
      "x-default": "https://intioss.com/products",
    },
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
      <h1 className="sr-only">
        INTIOSS Surface Catalog — Imported Italian Marble, Exotic Quartzite, Travertine and Semi-Precious Stone Slabs
      </h1>
      <ProductsCatalogClient />

      {/* Server-rendered curated collection links (crawlable by search & AI bots) */}
      <section
        aria-label="Explore curated stone collections"
        className="bg-ivory border-t border-gold/25 py-10 md:py-12"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <span className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-stone-600 font-semibold block">
                Curated Guides
              </span>
              <h2 className="font-marcellus text-xl sm:text-2xl text-maroon-deep mt-0.5 font-normal">
                Explore by Stone Collection
              </h2>
            </div>
            <Link
              href="/international-export"
              className="text-xs font-montserrat uppercase tracking-[0.14em] font-semibold text-maroon underline decoration-gold/70 underline-offset-4 hover:text-maroon-deep"
            >
              International Export Inquiries
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {CURATED_COLLECTIONS.map((col) => (
              <Link
                key={col.slug}
                href={`/collections/${col.slug}`}
                className="min-h-[44px] md:min-h-[38px] inline-flex items-center px-3.5 py-2 bg-white hover:bg-maroon hover:text-ivory border border-gold/40 text-maroon text-xs font-montserrat font-medium rounded-full transition-colors"
              >
                {col.title}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Server-rendered complete index for non-JS crawlers (Googlebot, GPTBot, PerplexityBot, ClaudeBot) */}
      <nav aria-label="Complete stone catalog index" className="sr-only">
        <ul>
          {PRODUCTS.map((product) => (
            <li key={product.id}>
              <Link href={`/products/${product.slug}`}>
                {product.name} — {product.subCategory || product.category}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
