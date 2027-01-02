import React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PRODUCTS } from "@/data/products";
import { StoneProduct } from "@/lib/types";
import { getProductWhatsAppUrl } from "@/lib/config";
import { ProductStickyBar } from "@/components/products/ProductStickyBar";
import { BespokeOrderForm } from "@/components/products/BespokeOrderForm";
import { ProductHouzezGallery } from "@/components/products/ProductHouzezGallery";
import { ProductShareDownloadActions } from "@/components/products/ProductShareDownloadActions";
import type { Metadata } from "next";

export const dynamicParams = false;

export async function generateStaticParams() {
  return PRODUCTS.map((product) => ({
    slug: product.slug,
  }));
}

function formatMaterialSeoLabel(product: StoneProduct): string {
  const sub = (product.subCategory || "").trim();
  const isBacklit = Boolean(product.backlight?.enabled);
  let label = "Natural Stone Slabs";
  if (product.category === "Semi-Precious Stones") {
    switch (sub.toLowerCase()) {
      case "gemstones":
        label = "Semi-Precious Gemstone Slabs";
        break;
      case "crystal":
        label = "Semi-Precious Crystal Slabs";
        break;
      case "agate":
        label = "Semi-Precious Agate Slabs";
        break;
      case "jasper":
        label = "Semi-Precious Jasper Slabs";
        break;
      case "mother of pearl":
        label = "Mother of Pearl Slabs";
        break;
      case "tiger eye":
        label = "Tiger Eye Semi-Precious Slabs";
        break;
      case "petrified wood":
        label = "Petrified Wood Slabs";
        break;
      default:
        label = sub ? `${sub} Semi-Precious Slabs` : "Semi-Precious Stone Slabs";
    }
    return isBacklit ? `Backlit ${label}` : label;
  }
  if (sub.toLowerCase() === "quartzine") return "Quartzite Slabs";
  return sub ? `${sub} Slabs` : `${product.category} Slabs`;
}

function buildProductTitle(product: StoneProduct, materialSeoLabel: string): string {
  const nameLower = product.name.toLowerCase();
  const baseMaterial = (product.subCategory || product.category || "").toLowerCase();
  const hasMaterialWord =
    (baseMaterial && nameLower.includes(baseMaterial)) ||
    /\b(marble|quartzite|quartzine|travertine|agate|jasper|tiger eye|mother of pearl|petrified wood|crystal|amethyst)\b/i.test(
      nameLower
    );

  if (product.category === "Semi-Precious Stones") {
    const isBacklit = Boolean(product.backlight?.enabled);
    if (hasMaterialWord) {
      return isBacklit
        ? `${product.name} — Backlit Semi-Precious Slabs`
        : `${product.name} — Semi-Precious Slabs`;
    }
    return `${product.name} — ${materialSeoLabel}`;
  }

  if (hasMaterialWord) {
    return `${product.name} Slabs`;
  }
  return `${product.name} — ${materialSeoLabel}`;
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = PRODUCTS.find((p) => p.slug === params.slug);
  if (!product) return {};

  const materialSeoLabel = formatMaterialSeoLabel(product);
  const materialLabel = product.subCategory || product.category;
  const displayOrigin =
    product.origin && !/exotic quarry/i.test(product.origin)
      ? product.origin
      : "";
  const thickness = product.thicknesses?.[0];
  const colorLabel =
    product.colorDisplay ||
    (product.colorFamily === "Gold-Yellow"
      ? "Gold / Yellow"
      : product.colorFamily);

  const fallbackDescParts = [
    `${product.name} (${colorLabel.toLowerCase()}) — ${materialSeoLabel.toLowerCase()}`,
    displayOrigin ? `from ${displayOrigin}` : "",
    thickness ? `in ${thickness}` : "",
    "curated by INTIOSS Luxury Surfaces for architectural interiors and private viewing.",
  ].filter(Boolean);

  const rawDescription =
    product.seoDescription ||
    (product.description && product.description.length >= 60
      ? product.description
      : fallbackDescParts.join(" "));

  const metaDescription =
    rawDescription.length > 158
      ? `${rawDescription.slice(0, 155).replace(/\s+\S*$/, "")}...`
      : rawDescription;

  const canonicalUrl = `https://intioss.com/products/${product.slug}`;
  return {
    title: product.seoTitle
      ? { absolute: product.seoTitle }
      : buildProductTitle(product, materialSeoLabel),
    description: metaDescription,
    alternates: {
      canonical: `/products/${product.slug}`,
      languages: {
        "en-IN": canonicalUrl,
        en: canonicalUrl,
        "x-default": canonicalUrl,
      },
    },
    keywords: [
      product.name,
      `${product.name} slabs`,
      `${product.name} India`,
      materialSeoLabel,
      `${materialLabel} slabs Mumbai`,
      ...(product.backlight?.enabled
        ? [`Backlit ${product.name}`, "Backlit semi-precious stone slabs"]
        : []),
      "INTIOSS Luxury Surfaces",
    ],
    openGraph: {
      title: `${product.name} — ${materialSeoLabel} | INTIOSS Luxury Surfaces`,
      description: metaDescription,
      url: `https://intioss.com/products/${product.slug}`,
      images: [{ url: product.primaryImage, width: 1536, height: 1024, alt: product.name }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} — ${materialSeoLabel}`,
      description: metaDescription,
      images: [product.primaryImage],
    },
  };
}

function formatColourLabel(colorFamily: string): string {
  if (colorFamily === "Gold-Yellow") return "Gold / Yellow";
  return colorFamily;
}

function formatSlabSize(dimensions?: string): string {
  if (!dimensions) return "On request";
  return dimensions.split("·")[0].trim();
}

function isDisplayableOrigin(origin?: string): boolean {
  return Boolean(origin && !/exotic quarry/i.test(origin));
}

function getProductFaqs(product: StoneProduct): { question: string; answer: string }[] {
  const baseFaqs = [...(product.faqs || [])];

  if (product.category === "Natural Stones") {
    const hasBookMatchFaq = baseFaqs.some((f) =>
      /book\s*match|matched\s*pair/i.test(f.question)
    );
    if (!hasBookMatchFaq) {
      const isItalian = /italy|carrara|tuscany/i.test(product.origin || "");
      baseFaqs.push({
        question: "Can these slabs be book matched in consecutive pairs?",
        answer: isItalian
          ? "Consecutive Italian slabs from the same block are often available in matched pairs, allowing two slabs to be placed side by side with mirrored veining, subject to lot availability. You can also preview mirrored layouts in our Book Match Studio."
          : "Consecutive slabs from the same block may be available in matched pairs, allowing two slabs to be placed side by side with mirrored veining, subject to lot availability. You can also preview mirrored layouts in our Book Match Studio.",
      });
    }

    const hasFinishFaq = baseFaqs.some((f) => /finish/i.test(f.question));
    if (product.finishes.length > 0 && !hasFinishFaq) {
      const isMarble = (product.subCategory || "").toLowerCase() === "marble";
      baseFaqs.push({
        question: "What surface finishes are available?",
        answer: isMarble
          ? "This lot is supplied polished, and alternative finishes such as honed or leathered can be discussed with our team on request before ordering."
          : `This lot is supplied ${product.finishes[0].toLowerCase()}, and other finish options can be discussed with our team before ordering.`,
      });
    }
  }

  return baseFaqs;
}

interface UseCaseCard {
  label: string;
  sentence: string;
  image: string;
}

function getUseCaseCards(product: StoneProduct): UseCaseCard[] {
  if (product.whereItWorks && product.whereItWorks.length > 0) {
    return product.whereItWorks.map((item) => ({
      label: item.heading,
      sentence: item.text,
      image: item.image,
    }));
  }

  if (product.galleryTitles && product.galleryImages && product.galleryImages.length > 1) {
    return product.galleryImages.slice(1).map((src) => {
      const label = product.galleryTitles?.[src] || "Interior application";
      return {
        label,
        sentence: product.backlight?.enabled
          ? `Illustrated design reference for ${label.toLowerCase()}, available with optional backlighting.`
          : `Illustrated design reference for ${label.toLowerCase()}, crafted to order in custom dimensions.`,
        image: src,
      };
    });
  }

  const images = [
    ...(product.galleryImages || []),
    product.veinCloseUpImage,
    product.primaryImage,
  ].filter(Boolean);

  const findImage = (keywords: string[], fallbackIndex: number): string => {
    const match = images.find((src) => {
      const lower = src.toLowerCase();
      return keywords.some((kw) => lower.includes(kw));
    });
    return match || images[fallbackIndex % images.length] || product.primaryImage;
  };

  const defs: { apps: string[]; label: string; sentence: string; keys: string[] }[] = [
    {
      apps: ["Feature Wall", "Wall Cladding — Interior"],
      label: "Feature wall",
      sentence: "Two matched slabs set side by side create a bold focal wall.",
      keys: ["interior-cladding", "cladding", "feature-wall", "wall", "living"],
    },
    {
      apps: ["Kitchen Countertop"],
      label: "Kitchen island",
      sentence: "Suitable for countertops and islands when sealed and wiped promptly.",
      keys: ["kitchen", "island", "countertop"],
    },
    {
      apps: ["Table Top"],
      label: "Table top",
      sentence: "Each cut brings its own veining pattern to dining and centre tables.",
      keys: ["table", "dining"],
    },
    {
      apps: ["Flooring"],
      label: "Flooring",
      sentence: "Large slabs give living spaces a calm, open stone finish underfoot.",
      keys: ["interior-flooring", "flooring", "floor"],
    },
    {
      apps: ["Bathroom"],
      label: "Bathroom",
      sentence: "Brings continuous natural veining to vanities and bath walls.",
      keys: ["bathroom", "bath"],
    },
    {
      apps: ["Exterior Flooring"],
      label: "Exterior flooring",
      sentence: "Matched slabs extend natural veining onto covered terraces and outdoor walkways.",
      keys: ["exterior-floor", "exterior-flooring"],
    },
    {
      apps: ["Wall Cladding — Exterior"],
      label: "Exterior cladding",
      sentence: "Large-format slabs bring natural stone character to architectural facades.",
      keys: ["exterior-cladding", "exterior"],
    },
  ];

  const matched = defs.filter((d) =>
    d.apps.some((a) => product.applications.includes(a as StoneProduct["applications"][number]))
  );

  return matched.map((d, idx) => ({
    label: d.label,
    sentence: d.sentence,
    image: findImage(d.keys, idx),
  }));
}

export default function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const product = PRODUCTS.find((p) => p.slug === params.slug);
  if (!product) notFound();

  const colourLabel = product.colorDisplay || formatColourLabel(product.colorFamily);
  const slabSizeLabel = formatSlabSize(product.specs?.dimensions);
  const thicknessLabel = product.thicknesses[0] || "20 mm";
  const hasFinish = product.finishes.length > 0;
  const primaryFinish = product.finishes[0] || "";
  const isMarble = (product.subCategory || "").toLowerCase() === "marble";
  const originLabel = isDisplayableOrigin(product.origin) ? product.origin : "";
  const whatsappUrl = getProductWhatsAppUrl(product.name);
  const resolvedFaqs = getProductFaqs(product);
  const useCases = getUseCaseCards(product);

  // Similar stones: 3 cards from product.pairsWithSlugs, fallback to other products
  const pairedProducts = (product.pairsWithSlugs || [])
    .map((slug) => PRODUCTS.find((p) => p.slug === slug))
    .filter((p): p is StoneProduct => Boolean(p && p.id !== product.id));

  const similarStones: StoneProduct[] = [...pairedProducts];
  if (similarStones.length < 3) {
    for (const candidate of PRODUCTS) {
      if (
        candidate.id !== product.id &&
        !similarStones.some((s) => s.id === candidate.id)
      ) {
        similarStones.push(candidate);
      }
      if (similarStones.length >= 3) break;
    }
  }
  const similarThree = similarStones.slice(0, 3);

  const materialLabel = product.subCategory || product.category;

  const absoluteImages = Array.from(
    new Set(
      [
        product.primaryImage,
        ...(product.galleryImages || []),
        ...Object.values(product.backlight?.onImages || {}),
      ].filter(Boolean)
    )
  ).map((src) =>
    /^https?:\/\//i.test(src)
      ? src
      : encodeURI(`https://intioss.com${src.startsWith("/") ? src : `/${src}`}`)
  );

  const productSchema = {
    "@type": "Product",
    "@id": `https://intioss.com/products/${product.slug}#product`,
    sku: product.id,
    name: product.name,
    url: `https://intioss.com/products/${product.slug}`,
    image: absoluteImages,
    description: product.description,
    category: product.category,
    material: `Natural ${materialLabel}`,
    color: colourLabel,
    additionalProperty: [
      {
        "@type": "PropertyValue",
        name: "Slab Size",
        value: slabSizeLabel,
      },
      {
        "@type": "PropertyValue",
        name: "Thickness",
        value: thicknessLabel,
      },
      ...(originLabel
        ? [
            {
              "@type": "PropertyValue",
              name: "Country of Origin",
              value: originLabel,
            },
          ]
        : []),
      ...(product.finishes.length > 0
        ? [
            {
              "@type": "PropertyValue",
              name: "Finishes",
              value: product.finishes.join(", "),
            },
          ]
        : []),
      ...(product.applications.length > 0
        ? [
            {
              "@type": "PropertyValue",
              name: "Applications",
              value: product.applications.join(", "),
            },
          ]
        : []),
      ...(product.backlight?.enabled
        ? [
            {
              "@type": "PropertyValue",
              name: "Backlighting",
              value: "Supported (Light ON / OFF)",
            },
          ]
        : []),
      {
        "@type": "PropertyValue",
        name: "Availability",
        value:
          product.availability === "Bespoke Made to Order"
            ? "Made to Order (Order Basis)"
            : "Available for Private Viewing (Subject to Lot Availability)",
      },
    ],
    brand: {
      "@id": "https://intioss.com/#organization",
    },
    manufacturer: {
      "@id": "https://intioss.com/#organization",
    },
  };

  const webPageSchema = {
    "@type": "WebPage",
    "@id": `https://intioss.com/products/${product.slug}#webpage`,
    url: `https://intioss.com/products/${product.slug}`,
    name: product.seoTitle || `${product.name} | ${materialLabel} Slabs`,
  };

  const faqSchema =
    resolvedFaqs.length > 0
      ? {
          "@type": "FAQPage",
          "@id": `https://intioss.com/products/${product.slug}#faq`,
          mainEntity: resolvedFaqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: f.answer,
            },
          })),
        }
      : null;

  const breadcrumbSchema = {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Catalogue",
        item: "https://intioss.com/products",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: product.category,
        item: `https://intioss.com/products?category=${encodeURIComponent(product.category)}`,
      },
      ...(product.subCategory
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: product.subCategory,
              item: `https://intioss.com/products?category=${encodeURIComponent(product.category)}&subCategory=${encodeURIComponent(product.subCategory)}`,
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: product.subCategory ? 4 : 3,
        name: product.name,
        item: `https://intioss.com/products/${product.slug}`,
      },
    ],
  };

  const primaryAbsoluteImage = /^https?:\/\//i.test(product.primaryImage)
    ? product.primaryImage
    : encodeURI(
        `https://intioss.com${product.primaryImage.startsWith("/") ? product.primaryImage : `/${product.primaryImage}`}`
      );

  const imageObjectSchema = {
    "@type": "ImageObject",
    "@id": `https://intioss.com/products/${product.slug}#primaryimage`,
    url: primaryAbsoluteImage,
    contentUrl: primaryAbsoluteImage,
    name: `${product.name} — ${materialLabel} Slab`,
    caption: `${product.name} (${colourLabel}) ${materialLabel.toLowerCase()} slab${originLabel ? ` from ${originLabel}` : ""}${product.backlight?.enabled ? " — Backlit Light ON / OFF supported" : ""} | INTIOSS Luxury Surfaces`,
    creditText: "INTIOSS Luxury Surfaces",
    acquireLicensePage: "https://intioss.com/contact",
    representativeOfPage: true,
  };

  const jsonLdGraph = {
    "@context": "https://schema.org",
    "@graph": [
      webPageSchema,
      imageObjectSchema,
      productSchema,
      breadcrumbSchema,
      ...(faqSchema ? [faqSchema] : []),
    ],
  };

  const isOrderBasis = [
    "Exclusive Table Tops — Stone",
    "Mosaics",
    "Stone Veneers",
    "Stone Art",
    "Artefacts",
  ].includes(product.category);

  return (
    <div className="min-h-screen bg-ivory text-maroon pt-20 md:pt-32 pb-28 overflow-x-hidden relative">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 1. Breadcrumb */}
        <nav
          aria-label="Breadcrumbs"
          className="flex items-center gap-2 text-[11px] font-montserrat uppercase tracking-[0.2em] text-stone-600 mb-6 flex-wrap"
        >
          <Link href="/products" className="hover:text-maroon transition-colors">
            Catalogue
          </Link>
          <span className="text-stone-300 select-none">/</span>
          <Link
            href={`/products?category=${encodeURIComponent(product.category)}`}
            className="hover:text-maroon transition-colors"
          >
            {product.category}
          </Link>
          {product.subCategory && (
            <>
              <span className="text-stone-300 select-none">/</span>
              <Link
                href={`/products?category=${encodeURIComponent(product.category)}&subCategory=${encodeURIComponent(product.subCategory)}`}
                className="hover:text-maroon transition-colors"
              >
                {product.subCategory}
              </Link>
            </>
          )}
          <span className="text-stone-300 select-none">/</span>
          <span className="text-maroon-deep font-semibold">{product.name}</span>
        </nav>

        {/* 2. Photographs first */}
        {isOrderBasis ? (
          <div className="mb-12">
            <BespokeOrderForm
              categoryName={`${product.category} — ${product.name}`}
              variant="full"
            />
          </div>
        ) : (
          <div className="mb-10">
            <div className="[&>div]:mb-0">
              <ProductHouzezGallery product={product} />
            </div>
            {/* 3. Quiet variation line directly under photographs */}
            <p className="mt-3 text-xs font-jost text-stone-600 leading-relaxed">
              Note: Images are for representation only. As a natural material,
              every slab is unique, and colour, veining and pattern may differ
              from what you see on screen. Slabs can be inspected in person
              before your selection is finalised.
            </p>
          </div>
        )}

        {/* 4. Two-column main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7">
            <span className="font-montserrat text-[11px] uppercase tracking-[0.22em] text-stone-600 block">
              {product.category}
              {product.subCategory ? ` · ${product.subCategory}` : ""}
            </span>

            <h1 className="font-marcellus text-[1.95rem] leading-[1.15] sm:text-5xl text-maroon-deep mt-2 font-normal tracking-tight">
              {product.name}
            </h1>

            <p className="font-jost text-sm sm:text-base text-stone-600 mt-1.5">
              {originLabel ? `${colourLabel} · ${originLabel}` : colourLabel}
            </p>

            {/* SUITABLE FOR pills */}
            {product.applications && product.applications.length > 0 && (
              <div className="mt-6">
                <span className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-stone-600 font-semibold block mb-2.5">
                  Suitable For
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.applications.map((app) => (
                    <span
                      key={app}
                      className="px-3 py-1 bg-white border border-stone-200 text-xs font-jost text-stone-700"
                    >
                      {app}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Plain description */}
            <p className="font-jost text-[15px] sm:text-[16.5px] text-stone-700 leading-[1.75] mt-6 max-w-2xl">
              {product.description}
            </p>

            {/* Two actions side-by-side on tablet/desktop, full-width stacked on narrow phones */}
            <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center justify-center text-center bg-maroon-deep hover:bg-maroon text-ivory px-6 py-3 text-xs font-montserrat uppercase tracking-[0.16em] sm:tracking-[0.18em] font-semibold transition-colors"
              >
                Enquire About This Stone
              </a>

              <Link
                href={`/contact?stone=${product.slug}`}
                className="min-h-[44px] inline-flex items-center justify-center text-center border border-maroon text-maroon bg-transparent hover:bg-maroon/5 px-6 py-3 text-xs font-montserrat uppercase tracking-[0.16em] sm:tracking-[0.18em] font-semibold transition-colors"
              >
                Book a Private Viewing
              </Link>
            </div>

            {resolvedFaqs.length > 0 && (
              <div className="mt-8 pt-5 border-t border-gold/25 flex flex-wrap items-center justify-between gap-2 text-xs font-jost text-stone-600">
                <span>
                  {product.category === "Semi-Precious Stones"
                    ? "Questions on bespoke sizing, lighting, or care?"
                    : "Questions on sizing, finishes, or day-to-day care?"}
                </span>
                <a
                  href="#architectural-faq"
                  className="font-montserrat text-[11px] uppercase tracking-[0.16em] text-maroon hover:text-maroon-deep font-semibold underline underline-offset-4 decoration-gold/60 hover:decoration-maroon transition-colors"
                >
                  Read FAQs ↓
                </a>
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Specification box */}
            <div className="bg-white p-6 border border-gold/30">
              <span className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-stone-600 font-semibold mb-3 block">
                Specifications
              </span>
              <dl className="divide-y divide-stone-200 text-xs sm:text-sm font-jost">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-stone-600 shrink-0">Collection</dt>
                  <dd className="font-montserrat font-medium text-maroon-deep text-right">
                    {product.category}
                    {product.subCategory ? ` · ${product.subCategory}` : ""}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-stone-600 shrink-0">Colour</dt>
                  <dd className="font-montserrat font-medium text-maroon-deep text-right">
                    {colourLabel}
                  </dd>
                </div>
                {originLabel && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-600 shrink-0">Stone origin</dt>
                    <dd className="font-montserrat font-medium text-maroon-deep text-right">
                      {originLabel}
                    </dd>
                  </div>
                )}
                {hasFinish && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-600 shrink-0">Finish</dt>
                    <dd className="text-right">
                      <span className="font-montserrat font-medium text-maroon-deep block">
                        {primaryFinish}
                      </span>
                      {isMarble && (
                        <span className="text-[11px] font-jost text-stone-600 block mt-0.5">
                          Honed or leathered on request
                        </span>
                      )}
                    </dd>
                  </div>
                )}
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-stone-600 shrink-0">Slab size</dt>
                  <dd className="font-montserrat font-medium text-maroon-deep text-right">
                    {slabSizeLabel}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-stone-600 shrink-0">Thickness</dt>
                  <dd className="font-montserrat font-medium text-maroon-deep text-right">
                    {thicknessLabel}
                  </dd>
                </div>
                {product.category !== "Semi-Precious Stones" && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-600 shrink-0">Book match</dt>
                    <dd className="font-montserrat font-medium text-maroon-deep text-right">
                      Supplied in matched pairs where available
                    </dd>
                  </div>
                )}
                {product.availability === "Bespoke Made to Order" && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-600 shrink-0">Availability</dt>
                    <dd className="font-montserrat font-medium text-maroon-deep text-right">
                      Made to Order (Order Basis)
                    </dd>
                  </div>
                )}
                {product.backlight?.enabled && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-600 shrink-0">Backlighting</dt>
                    <dd className="font-montserrat font-medium text-maroon-deep text-right">
                      Supported (Light ON / OFF)
                    </dd>
                  </div>
                )}
              </dl>

              {product.specs.recommendedCare && (
                <p className="mt-4 pt-4 border-t border-stone-200 text-xs font-jost text-stone-600 leading-relaxed">
                  <strong className="font-semibold text-maroon-deep">Care.</strong>{" "}
                  {product.specs.recommendedCare}
                </p>
              )}
            </div>

            {/* Gold Book Match Studio panel */}
            <div className="bg-gold/10 border border-gold/40 p-6">
              <p className="font-jost text-sm text-maroon-deep leading-relaxed">
                See it book matched. Put two slabs side by side and watch the
                veins mirror each other.
              </p>
              <Link
                href={`/book-match?stone=${product.slug}`}
                className="mt-4 min-h-[44px] inline-flex items-center justify-center bg-gold hover:bg-gold-dark text-maroon-deep hover:text-white px-5 py-2.5 text-[11px] font-montserrat uppercase tracking-[0.18em] font-semibold transition-colors"
              >
                Open Book Match Studio
              </Link>
            </div>

            {/* Quietest button: Download the full specs */}
            <div>
              <ProductShareDownloadActions
                product={product}
                variant="quiet-download"
              />
            </div>
          </div>
        </div>

        {/* 5. WHERE IT WORKS / Where this stone is used */}
        <section className="mt-20 pt-12 border-t border-gold/25">
          <span className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-stone-600 font-semibold block">
            Where It Works
          </span>
          <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep mt-1.5 font-normal">
            Where this stone is used
          </h2>
          {product.whereItWorks && product.whereItWorks.length > 0 && (
            <p className="font-jost text-xs text-stone-600 mt-1.5">
              Room scenes below are AI visualisations for design reference.
            </p>
          )}

          <div
            data-usecase-grid
            className={`mt-8 grid gap-6 ${
              useCases.length >= 5
                ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                : useCases.length === 1
                  ? "grid-cols-1 max-w-md"
                  : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            }`}
          >
            {useCases.map((item) => (
              <div key={item.label} data-usecase-card>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100 border border-stone-200">
                  <Image
                    src={item.image}
                    alt={`${product.name} ${materialLabel} — ${item.label} | INTIOSS`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
                <h3 className="font-marcellus text-lg text-maroon-deep mt-3 font-normal">
                  {item.label}
                </h3>
                <p className="font-jost text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                  {item.sentence}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. QUESTIONS / Questions people ask about this stone */}
        {resolvedFaqs.length > 0 && (
          <section
            id="architectural-faq"
            className="mt-20 pt-12 border-t border-gold/25 scroll-mt-28"
          >
            <span className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-stone-600 font-semibold block">
              Questions
            </span>
            <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep mt-1.5 font-normal">
              Questions people ask about this stone
            </h2>
            <p className="font-jost text-sm text-stone-600 mt-2 max-w-2xl leading-relaxed">
              {product.category === "Semi-Precious Stones"
                ? "Practical details on appearance, bespoke sizing, lighting, and day-to-day care."
                : "Practical details on appearance, sizing, matched pairs, finishes, and day-to-day care."}
            </p>

            <div className="mt-8 divide-y divide-stone-200 border-t border-b border-stone-200">
              {resolvedFaqs.map((faq, idx) => (
                <details
                  key={faq.question}
                  open={idx === 0}
                  className="group py-4"
                >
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

        {/* 7. Similar stones (3 cards: picture, collection, name ONLY) */}
        {similarThree.length > 0 && (
          <section className="mt-20 pt-12 border-t border-gold/25">
            <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep font-normal mb-8">
              Similar stones
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {similarThree.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  className="group block"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border border-stone-200 bg-stone-100">
                    <Image
                      src={p.primaryImage}
                      alt={`${p.name} — ${p.subCategory || p.category} Slab | INTIOSS`}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <span className="font-montserrat text-[10px] uppercase tracking-[0.2em] text-stone-600 block mt-3">
                    {p.category}
                  </span>
                  <h3 className="font-marcellus text-lg text-maroon-deep group-hover:text-maroon transition-colors mt-0.5 font-normal">
                    {p.name}
                  </h3>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* 8. Pinned bar: stone name + ONE action only */}
      <ProductStickyBar product={{ slug: product.slug, name: product.name }} />
    </div>
  );
}
