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

export async function generateStaticParams() {
  return PRODUCTS.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = PRODUCTS.find((p) => p.slug === params.slug);
  if (!product) return {};

  const cleanDesc =
    product.description ||
    `${product.name} is a natural stone surface from INTIOSS Luxury Surfaces.`;

  const metaDescription =
    cleanDesc.length > 155
      ? `${cleanDesc.slice(0, 152).replace(/\s+\S*$/, "")}...`
      : cleanDesc;

  const materialLabel = product.subCategory || product.category;

  return {
    title: `${product.name} | ${materialLabel} Slabs`,
    description: metaDescription,
    alternates: {
      canonical: `/products/${product.slug}`,
    },
    keywords: [
      product.name,
      `${product.name} India`,
      `${product.name} ${materialLabel}`,
      `natural ${materialLabel.toLowerCase()} slabs Mumbai`,
      "INTIOSS luxury surfaces",
    ],
    openGraph: {
      title: `${product.name} | INTIOSS Luxury Surfaces`,
      description: metaDescription,
      url: `https://intioss.com/products/${product.slug}`,
      images: [{ url: product.primaryImage, width: 1536, height: 1024, alt: product.name }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | INTIOSS Luxury Surfaces`,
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

function getWhatToKnowBullets(product: StoneProduct): string[] {
  const sub = (product.subCategory || "").toLowerCase();
  const hasFinish = product.finishes.length > 0;
  const isItalian = /italy|carrara|tuscany/i.test(product.origin || "");

  if (sub === "marble") {
    return [
      "This is a marble. It is softer than granite or quartzite and it needs more care.",
      "Acids mark it. Lemon, vinegar, wine and turmeric can leave dull patches on a polished surface.",
      "It should be sealed before use and re-sealed from time to time as needed.",
      isItalian
        ? "Most of our Italian slabs arrive in matched pairs, so two can be set side by side with the veins mirrored."
        : "Consecutive slabs from the same block are often available in matched pairs, so two can be set side by side with the veins mirrored.",
      ...(hasFinish ? ["Supplied polished. Honed or leathered can be done on request."] : []),
    ];
  }

  if (sub === "quartzite") {
    return [
      "This is a natural quartzite. It is denser than marble, and every slab has its own veining and tone.",
      "Wipe spills promptly — including lemon, vinegar, wine, oils and spices — and use a chopping board and trivets for daily use.",
      "It should be sealed before use and re-sealed from time to time as needed.",
      "Consecutive slabs from the same block can often be set side by side with the veins mirrored.",
      ...(hasFinish
        ? [`Supplied ${product.finishes[0].toLowerCase()}. Ask our team about other finish options before ordering.`]
        : []),
    ];
  }

  if (sub === "quartzine") {
    return [
      "This is a natural stone. Every slab has its own veining, tone and mineral pattern.",
      "Wipe spills promptly — including lemon, vinegar, wine, oils and spices — and use a chopping board and trivets for daily use.",
      "It should be sealed before use and re-sealed from time to time as needed.",
      "Consecutive slabs from the same block can often be set side by side with the veins mirrored.",
      ...(hasFinish
        ? [`Supplied ${product.finishes[0].toLowerCase()}. Ask our team about other finish options before ordering.`]
        : []),
    ];
  }

  if (sub === "travertine") {
    return [
      "This is a travertine. It is a layered natural stone that naturally shows small pores across its face.",
      "Clean with a pH-neutral stone cleaner and a soft cloth rather than acidic or abrasive products.",
      "It should be sealed before use and re-sealed from time to time as needed.",
      "Matched pairs may be available depending on the block; we show you the actual slabs before confirmation.",
      ...(hasFinish
        ? [`Supplied ${product.finishes[0].toLowerCase()}. Ask our team about other finish options before ordering.`]
        : []),
    ];
  }

  if (sub === "onyx") {
    return [
      "This is an onyx. It is a softer decorative stone and is best kept for lower-wear vertical surfaces.",
      "Acids and harsh cleaners can dull the finish, so wipe spills promptly with a soft cloth.",
      "It should be sealed before use and re-sealed from time to time as needed.",
      "Matched pairs can often be arranged when available, with the veins mirrored side by side.",
      ...(hasFinish
        ? [`Supplied ${product.finishes[0].toLowerCase()}. Ask our team about lighting and backing requirements.`]
        : []),
    ];
  }

  if (sub === "granite") {
    return [
      "This is a granite. Every slab has its own natural grain and tonal variation.",
      "Wipe oil and coloured spills promptly and clean with a pH-neutral stone cleaner and a soft cloth.",
      "It should be sealed before use and re-sealed from time to time as needed.",
      "Matched pairs may be available depending on the block; ask to view the actual slabs before confirming.",
      ...(hasFinish
        ? [`Supplied ${product.finishes[0].toLowerCase()}. Ask our team about available finishes before ordering.`]
        : []),
    ];
  }

  if (product.category === "Semi-Precious Stones") {
    return [
      `This is a ${(product.subCategory || "semi-precious").toLowerCase()} surface in the Semi-Precious Stones collection. Every piece is made to order (Order Basis) in custom dimensions.`,
      "Natural colour, crystal pattern, and tonal variation occur across slabs. Ask to view the actual material or sample before confirming your order.",
      ...(product.backlight?.enabled
        ? ["This stone supports optional backlighting. Use the Light ON / OFF toggle above the gallery to compare natural light and illuminated views."]
        : []),
      "Wipe gently with a soft cloth and a pH-neutral cleaner. Avoid acidic or abrasive products and wipe spills promptly.",
    ];
  }

  return [
    `This is a natural ${(product.subCategory || product.category).toLowerCase()} stone. Every slab has its own veining and tone.`,
    "Clean with a pH-neutral stone cleaner and a soft cloth rather than acidic or abrasive products.",
    "It should be sealed before use and re-sealed from time to time as needed.",
    "Matched pairs may be available depending on the block; we show you the actual slabs before confirmation.",
    ...(hasFinish
      ? [`Supplied ${product.finishes[0].toLowerCase()}. Ask our team about other finish options before ordering.`]
      : []),
  ];
}

interface UseCaseCard {
  label: string;
  sentence: string;
  image: string;
}

function getUseCaseCards(product: StoneProduct): UseCaseCard[] {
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
  const whatToKnow = getWhatToKnowBullets(product);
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

  const productSchema = {
    "@type": "Product",
    "@id": `https://intioss.com/products/${product.slug}#product`,
    name: product.name,
    image: product.primaryImage,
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
    ],
    brand: {
      "@type": "Brand",
      name: "INTIOSS Luxury Surfaces",
      url: "https://intioss.com",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "INTIOSS Luxury Surfaces",
      },
    },
  };

  const webPageSchema = {
    "@type": "WebPage",
    "@id": `https://intioss.com/products/${product.slug}#webpage`,
    url: `https://intioss.com/products/${product.slug}`,
    name: `${product.name} | ${materialLabel} Slabs`,
  };

  const faqSchema =
    product.faqs && product.faqs.length > 0
      ? {
          "@type": "FAQPage",
          "@id": `https://intioss.com/products/${product.slug}#faq`,
          mainEntity: product.faqs.map((f) => ({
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

  const jsonLdGraph = {
    "@context": "https://schema.org",
    "@graph": [
      webPageSchema,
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
            <p className="font-jost text-[15px] sm:text-base text-stone-700 leading-relaxed mt-6">
              {product.description}
            </p>

            {/* WHAT TO KNOW (em-dash bullets) */}
            <div className="mt-8 pt-6 border-t border-gold/25">
              <h2 className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-stone-600 font-semibold mb-4">
                What to Know
              </h2>
              <ul className="space-y-2.5 font-jost text-sm text-stone-700 leading-relaxed">
                {whatToKnow.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="text-gold-dark shrink-0 select-none"
                    >
                      —
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Two actions side-by-side on tablet/desktop, full-width stacked on narrow phones */}
            <div className="mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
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
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Specification box */}
            <div className="bg-white p-6 border border-gold/30">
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
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-stone-600 shrink-0">Book match</dt>
                  <dd className="font-montserrat font-medium text-maroon-deep text-right">
                    Supplied in matched pairs where available
                  </dd>
                </div>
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
                    alt={`${product.name} — ${item.label}`}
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
        {product.faqs && product.faqs.length > 0 && (
          <section
            id="architectural-faq"
            className="mt-20 pt-12 border-t border-gold/25"
          >
            <span className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-stone-600 font-semibold block">
              Questions
            </span>
            <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep mt-1.5 font-normal">
              Questions people ask about this stone
            </h2>

            <div className="mt-8 divide-y divide-stone-200 border-t border-b border-stone-200">
              {product.faqs.map((faq, idx) => (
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
                      alt={p.name}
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
