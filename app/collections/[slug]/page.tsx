import React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, Sparkles, SlidersHorizontal, Calendar } from "lucide-react";
import { PRODUCTS } from "@/data/products";
import {
  CURATED_COLLECTIONS,
  getCollectionBySlug,
  getCollectionProducts,
} from "@/data/collections";
import { isDisplayableOrigin } from "@/lib/products/filterUtils";
import { HexagonBackground } from "@/components/brand/HexagonBackground";

export const dynamicParams = false;

export async function generateStaticParams() {
  return CURATED_COLLECTIONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const collection = getCollectionBySlug(params.slug);
  if (!collection) return {};

  const items = getCollectionProducts(collection, PRODUCTS);
  const ogImage =
    items[0]?.primaryImage ||
    "/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp";

  const canonicalUrl = `https://intioss.com/collections/${collection.slug}`;
  return {
    title: collection.seoTitle,
    description: collection.seoDescription,
    keywords: collection.keywords,
    alternates: {
      canonical: `/collections/${collection.slug}`,
      languages: {
        "en-IN": canonicalUrl,
        en: canonicalUrl,
        "x-default": canonicalUrl,
      },
    },
    openGraph: {
      title: `${collection.seoTitle} | INTIOSS Luxury Surfaces`,
      description: collection.seoDescription,
      url: `https://intioss.com/collections/${collection.slug}`,
      type: "website",
      images: [
        {
          url: ogImage,
          alt: `${collection.title} — INTIOSS Luxury Surfaces`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${collection.seoTitle} | INTIOSS Luxury Surfaces`,
      description: collection.seoDescription,
      images: [ogImage],
    },
  };
}

function formatColor(colorFamily: string, colorDisplay?: string): string {
  if (colorDisplay) return colorDisplay;
  return colorFamily === "Gold-Yellow" ? "Gold / Yellow" : colorFamily;
}

function formatSlabSize(dimensions?: string): string {
  if (!dimensions) return "Order Basis";
  return dimensions.split("·")[0].trim();
}

export default function CollectionPage({
  params,
}: {
  params: { slug: string };
}) {
  const collection = getCollectionBySlug(params.slug);
  if (!collection) notFound();

  const items = getCollectionProducts(collection, PRODUCTS);
  const related = collection.relatedSlugs
    .map((s) => getCollectionBySlug(s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `https://intioss.com/collections/${collection.slug}#collection`,
        url: `https://intioss.com/collections/${collection.slug}`,
        name: collection.h1,
        description: collection.seoDescription,
        isPartOf: { "@id": "https://intioss.com/#website" },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: items.length,
          itemListElement: items.map((product, index) => ({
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
            name: "Surface Catalog",
            item: "https://intioss.com/products",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: collection.title,
            item: `https://intioss.com/collections/${collection.slug}`,
          },
        ],
      },
      ...(collection.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `https://intioss.com/collections/${collection.slug}#faq`,
              mainEntity: collection.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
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
          <Link href="/products" className="hover:text-maroon transition-colors">
            Surface Catalog
          </Link>
          <span>/</span>
          <span className="text-maroon font-semibold">{collection.title}</span>
        </nav>

        {/* Header */}
        <header className="max-w-3xl mb-10 md:mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-gold/45 text-[11px] font-montserrat uppercase tracking-[0.2em] text-maroon font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
            <span>{collection.eyebrow}</span>
            <span aria-hidden="true" className="text-stone-400">·</span>
            <span>{items.length} {items.length === 1 ? "Surface" : "Surfaces"}</span>
          </div>

          <h1 className="font-marcellus text-[2rem] leading-[1.15] sm:text-5xl text-maroon tracking-wide">
            {collection.h1}
          </h1>

          <p className="font-jost text-sm sm:text-base text-stone-700 mt-4 leading-relaxed">
            {collection.intro}
          </p>

          <div className="mt-6 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            <Link
              href={collection.catalogFilterUrl}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-maroon hover:bg-maroon-deep text-ivory border border-gold px-5 py-2.5 text-xs font-montserrat uppercase tracking-[0.16em] font-semibold transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
              <span>Filter in Full Catalog</span>
            </Link>
            <Link
              href="/book-match"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-white hover:bg-[#FAF7F2] text-maroon border border-gold/55 px-5 py-2.5 text-xs font-montserrat uppercase tracking-[0.16em] font-semibold transition-colors"
            >
              <span>Open Book Match Studio</span>
              <ArrowRight className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-white hover:bg-[#FAF7F2] text-maroon border border-stone-300 px-5 py-2.5 text-xs font-montserrat uppercase tracking-[0.16em] font-semibold transition-colors"
            >
              <Calendar className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
              <span>Book Private Viewing</span>
            </Link>
          </div>
        </header>

        {/* Server-Rendered Product Grid */}
        <section aria-label={`${collection.title} slabs`} className="mb-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {items.map((product) => {
              const colorLabel = formatColor(product.colorFamily, product.colorDisplay);
              const originLabel = isDisplayableOrigin(product.origin)
                ? product.origin
                : "";
              const sizeLabel = formatSlabSize(product.specs?.dimensions);
              const thickness = product.thicknesses?.[0] || "Order Basis";

              return (
                <article
                  key={product.id}
                  className="group bg-white border border-gold/30 hover:border-gold transition-colors shadow-xs flex flex-col overflow-hidden"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="block relative aspect-[4/3] w-full overflow-hidden bg-stone-100"
                  >
                    <Image
                      src={product.primaryImage}
                      alt={`${product.name} — ${product.subCategory || product.category} slab`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {product.backlight?.enabled && (
                      <span className="absolute top-3 left-3 bg-maroon-deep text-ivory text-[10px] font-montserrat uppercase tracking-[0.14em] px-2.5 py-1 border border-gold/70 font-semibold">
                        Backlit Ready
                      </span>
                    )}
                  </Link>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <span className="font-montserrat text-[10px] uppercase tracking-[0.2em] text-stone-600 block">
                        {product.subCategory || product.category} · {colorLabel}
                      </span>
                      <h2 className="font-marcellus text-xl text-maroon-deep group-hover:text-maroon mt-1 leading-snug">
                        <Link href={`/products/${product.slug}`} className="hover:underline">
                          {product.name}
                        </Link>
                      </h2>
                      <p className="font-jost text-xs text-stone-600 mt-2 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-2 text-[11px] font-montserrat text-stone-700">
                      <span className="truncate">
                        {originLabel ? `${originLabel} · ` : ""}
                        {thickness}
                      </span>
                      <Link
                        href={`/products/${product.slug}`}
                        className="shrink-0 font-semibold text-maroon hover:text-maroon-deep inline-flex items-center gap-1"
                        title={`View ${product.name} (${sizeLabel})`}
                      >
                        <span>View Slab</span>
                        <ArrowRight className="w-3 h-3 text-gold-dark" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* AEO/GEO Structured HTML Specification Table */}
        <section
          aria-label="Surface specification comparison table"
          className="mb-16 pt-12 border-t border-gold/25"
        >
          <span className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-stone-600 font-semibold block">
            Technical Overview
          </span>
          <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep mt-1.5 font-normal">
            {collection.title} Specification Summary
          </h2>

          <div className="mt-6 overflow-x-auto bg-white border border-gold/35 shadow-xs">
            <table className="w-full min-w-[720px] text-left border-collapse text-xs sm:text-sm font-jost">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-gold/35 text-maroon-deep font-montserrat text-[11px] uppercase tracking-[0.14em]">
                  <th className="py-3 px-4 font-semibold">Stone</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Color</th>
                  <th className="py-3 px-4 font-semibold">Origin</th>
                  <th className="py-3 px-4 font-semibold">Slab Size</th>
                  <th className="py-3 px-4 font-semibold">Thickness</th>
                  <th className="py-3 px-4 font-semibold">Backlit</th>
                  <th className="py-3 px-4 font-semibold">Applications</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 text-stone-700">
                {items.map((product) => (
                  <tr key={`row-${product.id}`} className="hover:bg-[#FAF7F2]/60">
                    <td className="py-3 px-4 font-medium text-maroon-deep whitespace-nowrap">
                      <Link
                        href={`/products/${product.slug}`}
                        className="underline decoration-gold/60 underline-offset-2 hover:text-maroon"
                      >
                        {product.name}
                      </Link>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {product.subCategory || product.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {formatColor(product.colorFamily, product.colorDisplay)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {isDisplayableOrigin(product.origin) ? product.origin : "On request"}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {formatSlabSize(product.specs?.dimensions)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {(product.thicknesses || []).join(", ") || "Order Basis"}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {product.backlight?.enabled ? "Yes (Light ON/OFF)" : "—"}
                    </td>
                    <td className="py-3 px-4">
                      {product.applications.slice(0, 3).join(", ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Native HTML FAQs (100% SSR crawlable) */}
        {collection.faqs.length > 0 && (
          <section className="mb-16 pt-12 border-t border-gold/25">
            <span className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-stone-600 font-semibold block">
              Questions
            </span>
            <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep mt-1.5 font-normal">
              Frequently Asked Questions — {collection.title}
            </h2>

            <div className="mt-6 divide-y divide-stone-200 border-y border-stone-200">
              {collection.faqs.map((faq, idx) => (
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
        )}

        {/* Related Collections + International Supply CTA */}
        <section className="pt-12 border-t border-gold/25">
          <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep font-normal mb-5">
            Explore Related Collections
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {related.map((rel) => (
              <Link
                key={rel.slug}
                href={`/collections/${rel.slug}`}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-maroon hover:text-ivory border border-gold/45 text-maroon text-xs font-montserrat uppercase tracking-[0.14em] font-semibold transition-colors"
              >
                <span>{rel.title}</span>
                <ArrowRight className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
              </Link>
            ))}
            <Link
              href="/international-export"
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 bg-[#FAF7F2] hover:bg-maroon hover:text-ivory border border-gold/60 text-maroon text-xs font-montserrat uppercase tracking-[0.14em] font-semibold transition-colors"
            >
              <span>International Supply &amp; Export</span>
              <ArrowRight className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
