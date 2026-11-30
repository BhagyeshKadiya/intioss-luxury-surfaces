import React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PRODUCTS } from "@/data/products";
import { ProductStickyBar } from "@/components/products/ProductStickyBar";
import { BespokeOrderForm } from "@/components/products/BespokeOrderForm";
import { ProductHouzezGallery } from "@/components/products/ProductHouzezGallery";
import { ProductTopCarousel } from "@/components/products/ProductTopCarousel";
import { ProductAeoGeoSection } from "@/components/products/ProductAeoGeoSection";
import { ProductUseCasesShowcase } from "@/components/products/ProductUseCasesShowcase";
import { ProductShareDownloadActions } from "@/components/products/ProductShareDownloadActions";
import { ArrowLeft, Layers, ShieldCheck, Check, Sparkles } from "lucide-react";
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
    `${product.name} is an exotic luxury stone curated by INTIOSS Luxury Surfaces.`;

  const metaDescription =
    cleanDesc.length > 155
      ? `${cleanDesc.slice(0, 152).replace(/\s+\S*$/, "")}...`
      : cleanDesc;

  const materialLabel = product.subCategory || product.category;
  const isQuartzite = materialLabel.toLowerCase().includes("quartz");

  return {
    title: `${product.name} | Exotic Natural ${materialLabel} Slabs`,
    description: metaDescription,
    alternates: {
      canonical: `/products/${product.slug}`,
    },
    keywords: [
      product.name,
      `${product.name} India`,
      `${product.name} ${materialLabel}`,
      isQuartzite ? `${product.name} quartzite vs marble` : `${product.name} Italian marble`,
      `luxury ${materialLabel.toLowerCase()} slabs Mumbai`,
      "INTIOSS luxury surfaces",
      "bookmatched natural stone slabs 20mm",
    ],
    openGraph: {
      title: `${product.name} | INTIOSS Luxury Surfaces`,
      description: `${product.name} – Monolithic ${materialLabel} slabs for bespoke architectural living spaces.`,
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

const SEVEN_SPACES = [
  "Flooring",
  "Bathroom",
  "Table Top",
  "Kitchen Countertop",
  "Wall Cladding — Interior",
  "Wall Cladding — Exterior",
  "Exterior Flooring",
];

export default function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const product = PRODUCTS.find((p) => p.slug === params.slug);
  if (!product) notFound();

  // New Arrivals
  const newArrivals = [...PRODUCTS].filter((p) => p.id !== product.id).reverse().slice(0, 3);

  const countryOfOrigin =
    product.specs.countryOfOrigin || product.specs.quarryLocation || product.origin || "Exotic Quarry Import";

  const materialLabel = product.subCategory || product.category;
  const isQuartzite = materialLabel.toLowerCase().includes("quartz");

  // Comprehensive AEO / GEO / SEO Knowledge Graph (Schema.org)
  const productSchema = {
    "@type": "Product",
    "@id": `https://intioss.com/products/${product.slug}#product`,
    name: product.name,
    image: product.primaryImage,
    description: product.description,
    category: product.category,
    material: isQuartzite
      ? "Exotic Quartzite Natural Stone"
      : `Imported Natural ${materialLabel}`,
    color: product.colorFamily,
    brand: {
      "@type": "Brand",
      name: "INTIOSS Luxury Surfaces",
      url: "https://intioss.com",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      priceSpecification: {
        "@type": "PriceSpecification",
        priceCurrency: "INR",
        description: "Bespoke Price On Application / Availability on request",
      },
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "INTIOSS Luxury Surfaces",
      },
    },
    additionalProperty: [
      {
        "@type": "PropertyValue",
        name: "Slab Dimensions",
        value: product.specs.dimensions || "119\" x 77\" (302 x 195 cm)",
      },
      {
        "@type": "PropertyValue",
        name: "Thickness",
        value: product.thicknesses.join(", "),
      },
      {
        "@type": "PropertyValue",
        name: "Mohs Hardness",
        value: isQuartzite
          ? "7 (Superior scratch resistance compared to marble)"
          : "3.5 - 4 (Natural architectural marble; penetrating sealer recommended)",
      },
      {
        "@type": "PropertyValue",
        name: "Water Absorption",
        value: isQuartzite
          ? "<0.2% (Impermeable crystalline matrix)"
          : "0.5% - 1.5% (Natural calcitic stone; sealed for moisture protection)",
      },
      {
        "@type": "PropertyValue",
        name: "Heat Resistance",
        value: isQuartzite
          ? "Up to 260°C / 500°F"
          : "Up to 150°C (Use trivets for direct hot cookware)",
      },
      {
        "@type": "PropertyValue",
        name: "Pattern Bookmatch",
        value: product.veining,
      },
    ],
  };

  const webPageSchema = {
    "@type": "WebPage",
    "@id": `https://intioss.com/products/${product.slug}#webpage`,
    url: `https://intioss.com/products/${product.slug}`,
    name: `${product.name} | Exotic Natural ${materialLabel} Slabs`,
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "#architectural-faq"],
    },
  };

  const faqSchema = product.faqs && product.faqs.length > 0 ? {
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
  } : null;

  const breadcrumbSchema = {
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
      {
        "@type": "ListItem",
        position: 3,
        name: product.category,
        item: `https://intioss.com/products?category=${encodeURIComponent(product.category)}`,
      },
      {
        "@type": "ListItem",
        position: 4,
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
    <div className="min-h-screen bg-ivory text-maroon pt-24 sm:pt-28 md:pt-32 pb-28 overflow-x-hidden relative">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Architectural Breadcrumb Navigation with Generous Breathing Room */}
        <nav
          aria-label="Breadcrumbs"
          className="flex items-center gap-2 sm:gap-2.5 text-[11px] sm:text-xs font-montserrat uppercase tracking-[0.2em] text-stone-600 mb-6 sm:mb-8 flex-wrap"
        >
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-maroon hover:text-gold font-semibold transition-colors group"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-gold group-hover:-translate-x-0.5 transition-transform" />
            <span>Catalogue</span>
          </Link>
          <span className="text-gold/60 font-light select-none">/</span>
          <Link
            href={`/products?category=${encodeURIComponent(product.category)}`}
            className="hover:text-gold text-stone-700 transition-colors"
          >
            {product.category}
          </Link>
          {product.subCategory && (
            <>
              <span className="text-gold/60 font-light select-none">/</span>
              <Link
                href={`/products?category=${encodeURIComponent(product.category)}&subCategory=${encodeURIComponent(product.subCategory)}`}
                className="hover:text-gold text-stone-700 transition-colors"
              >
                {product.subCategory}
              </Link>
            </>
          )}
          <span className="text-gold/60 font-light select-none">/</span>
          <span className="text-maroon font-bold tracking-[0.22em] bg-gold/15 px-2.5 py-1 border border-gold/40 rounded-xs shadow-xs">
            {product.name}
          </span>
        </nav>

        {/* Order-Basis Bespoke Form OR Houzez-Style 5-Image Bento Gallery */}
        {isOrderBasis ? (
          <div className="mb-16">
            <BespokeOrderForm
              categoryName={`${product.category} — ${product.name}`}
              variant="full"
            />
          </div>
        ) : (
          /* Houzez-Style Luxury 5-Image Bento Grid with Full-Screen Lightbox */
          <ProductHouzezGallery product={product} />
        )}

        {/* Details & Specs Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-8">
            <span className="font-montserrat text-[11px] uppercase tracking-[0.22em] text-stone-500 block">
              {product.category}
              {product.subCategory ? ` · ${product.subCategory}` : ""} · {countryOfOrigin}
            </span>

            <h1 className="font-marcellus text-4xl sm:text-5xl text-maroon-deep mt-1.5 font-normal tracking-tight">
              {product.name}
            </h1>

            <p className="font-jost text-sm sm:text-base text-stone-600 mt-1">
              {product.colorFamily} · {countryOfOrigin}
            </p>

            {/* SUITABLE FOR */}
            {product.applications && product.applications.length > 0 && (
              <div className="mt-5">
                <span className="font-montserrat text-[10px] uppercase tracking-[0.22em] text-stone-500 font-semibold block mb-2.5">
                  Suitable For
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.applications.map((app) => (
                    <span
                      key={app}
                      className="px-3 py-1 bg-white border border-stone-300 text-xs font-montserrat text-stone-700"
                    >
                      {app}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            <p className="font-jost text-sm sm:text-base text-stone-700 leading-relaxed mt-5">
              {product.description}
            </p>

            {/* Action Row: AI Visualizer, Book Match Studio, Download Branded PDF & Share */}
            <div className="mt-6 pb-6 border-b border-gold/30 flex flex-wrap items-center gap-3">
              <Link
                href={`/ai-visualizer/studio/new?stone=${product.slug}`}
                className="inline-flex items-center gap-2.5 bg-maroon-deep hover:bg-maroon text-ivory border border-gold px-5 py-2.5 text-xs font-montserrat uppercase tracking-[0.18em] font-semibold transition-all shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-gold" />
                <span>Visualize This Stone in Your Space</span>
              </Link>

              <Link
                href={`/book-match?stone=${product.slug}`}
                className="inline-flex items-center gap-2.5 bg-white hover:bg-maroon-deep text-maroon-deep hover:text-ivory border border-stone-300 hover:border-maroon-deep px-5 py-2.5 text-xs font-montserrat uppercase tracking-[0.18em] font-semibold transition-all"
              >
                <Layers className="w-3.5 h-3.5 text-gold-dark" />
                <span>Try This in Book Match Studio</span>
              </Link>

              <ProductShareDownloadActions product={product} />
            </div>

            {/* Rich Curated Description in AEO / GEO Q&A Format (Marble Reference) */}
            <div className="mt-6 mb-8 bg-white border border-gold/35 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="font-raleway text-[10px] sm:text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold">
                  Architectural Dossier · Marble & Natural Stone Advisory
                </span>
                <span className="text-[10px] font-montserrat uppercase tracking-wider text-stone-500 bg-gold/10 px-2 py-0.5 border border-gold/30">
                  Mohs 7 · Non-Etching
                </span>
              </div>

              <h2 className="font-marcellus text-xl sm:text-2xl text-maroon mb-3 font-normal">
                Curatorial Profile: Why Architects Specify {product.name} Over Traditional Marble
              </h2>

              <p className="font-poppins text-xs sm:text-sm text-stone-700 leading-relaxed">
                {product.description}
              </p>

              {/* Direct Q&A Callouts for Answer Engines & Marble Researchers */}
              <div className="mt-6 pt-5 border-t border-gold/25 space-y-4">
                <div className="bg-ivory/80 border-l-2 border-gold p-3.5 sm:p-4">
                  <h3 className="font-marcellus text-sm sm:text-base text-maroon flex items-center gap-2">
                    <span className="text-gold font-semibold font-montserrat text-xs">Q:</span>
                    <span>Is {product.name} more durable than Italian marble for kitchen countertops and dining tables?</span>
                  </h3>
                  <p className="font-poppins text-xs sm:text-sm text-stone-700 mt-1.5 leading-relaxed">
                    <strong className="text-maroon">A: Definitive Yes.</strong> While traditional Italian marbles (such as Calacatta or Carrara) rank 3–4 on the Mohs hardness scale and readily react to acidic liquids (lemon, vinegar, wine, and turmeric), {product.name} ranks <strong>7 on the Mohs scale (harder than granite)</strong>. It is 100% acid-proof, scratch-resistant to kitchen knives, and withstands direct heat up to 260°C (500°F) without resin degradation or staining.
                  </p>
                </div>

                <div className="bg-ivory/80 border-l-2 border-gold p-3.5 sm:p-4">
                  <h3 className="font-marcellus text-sm sm:text-base text-maroon flex items-center gap-2">
                    <span className="text-gold font-semibold font-montserrat text-xs">Q:</span>
                    <span>Can {product.name} be bookmatched like premium imported marble?</span>
                  </h3>
                  <p className="font-poppins text-xs sm:text-sm text-stone-700 mt-1.5 leading-relaxed">
                    <strong className="text-maroon">A: Yes.</strong> Sourced by INTIOSS in massive monolithic 119&quot; × 77&quot; (302 × 195 cm) slabs at 20mm thickness, consecutive slabs from the same block are precision-quarried for flawless mirror-image bookmatch alignment. This creates continuous fluid veining across full-height living room walls and culinary waterfall islands without disruptive seams.
                  </p>
                </div>
              </div>

              {product.bestSuitedFor && product.bestSuitedFor.length > 0 && (
                <div className="mt-6 pt-5 border-t border-gold/20">
                  <span className="text-[10px] font-montserrat uppercase tracking-[0.2em] text-stone-500 font-semibold block mb-3">
                    Architectural Specifications & Suitable Applications
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {product.bestSuitedFor.map((highlight, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-ivory text-maroon text-xs font-montserrat border border-gold/40 shadow-xs"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-gold" />
                        <span>{highlight}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Recommended Applications (Suitability checklist with clean architectural tick marks) */}
            <div className="mt-8">
              <h3 className="font-marcellus text-sm uppercase tracking-wider text-gold border-b border-gold/20 pb-2">
                Recommended Applications
              </h3>
              <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SEVEN_SPACES.map((spaceName) => {
                  const isSuitable =
                    (product.applications as string[]).includes(spaceName) ||
                    (spaceName === "Flooring" && product.applications.includes("Flooring")) ||
                    (spaceName === "Bathroom" && product.applications.includes("Bathroom")) ||
                    (spaceName === "Table Top" &&
                      (product.applications.includes("Table Top") ||
                        product.applications.includes("Countertop"))) ||
                    (spaceName === "Kitchen Countertop" &&
                      (product.applications.includes("Kitchen Countertop") ||
                        product.applications.includes("Countertop"))) ||
                    (spaceName === "Wall Cladding — Interior" &&
                      (product.applications.includes("Wall Cladding — Interior") ||
                        product.applications.includes("Wall Cladding") ||
                        product.applications.includes("Feature Wall"))) ||
                    (spaceName === "Wall Cladding — Exterior" &&
                      (product.applications.includes("Wall Cladding — Exterior") ||
                        product.applications.includes("Wall Cladding"))) ||
                    (spaceName === "Exterior Flooring" &&
                      (product.applications.includes("Exterior Flooring") ||
                        product.applications.includes("Flooring")));

                  return (
                    <li
                      key={spaceName}
                      className={`flex items-center gap-2.5 text-xs font-montserrat p-2 rounded-xs transition-colors border ${
                        isSuitable
                          ? "text-maroon font-medium bg-gold/[0.04] border-gold/20 hover:border-gold/40 hover:bg-gold/10"
                          : "text-grey/40 border-transparent bg-transparent"
                      }`}
                    >
                      {isSuitable ? (
                        <div className="w-4 h-4 rounded-none bg-maroon text-gold flex items-center justify-center shrink-0 border border-gold/40 shadow-2xs">
                          <Check className="w-3 h-3 text-gold" strokeWidth={2.5} />
                        </div>
                      ) : (
                        <div className="w-4 h-4 rounded-none border border-grey/25 bg-white/40 shrink-0" />
                      )}
                      <span className={isSuitable ? "text-maroon font-medium" : "text-grey/40"}>
                        {spaceName}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col">
            {/* Technical Specification Table (No Inquiry / Booking Buttons) */}
            <div className="bg-white p-6 border border-stone-200 shadow-xs">
              <h3 className="font-marcellus text-base uppercase tracking-[0.12em] text-maroon-deep mb-4">
                Technical Specifications
              </h3>
              <div className="divide-y divide-stone-200 text-xs font-jost">
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-stone-500 font-jost">Collection</span>
                  <span className="font-montserrat font-medium text-maroon-deep text-right">
                    {product.category}
                    {product.subCategory ? ` · ${product.subCategory}` : ""}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-stone-500 font-jost">Colour</span>
                  <span className="font-montserrat font-medium text-maroon-deep text-right">
                    {product.colorFamily}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-stone-500 font-jost">Origin</span>
                  <span className="font-montserrat font-medium text-maroon-deep text-right">
                    {countryOfOrigin}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-stone-500 font-jost">Veining &amp; pattern</span>
                  <span className="font-montserrat font-medium text-maroon-deep text-right">
                    {product.veining}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-stone-500 font-jost">Surface finish</span>
                  <span className="font-montserrat font-medium text-maroon-deep text-right">
                    {product.finishes.join(", ")}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-stone-500 font-jost">Size · thickness</span>
                  <span className="font-montserrat font-medium text-maroon-deep text-right">
                    {product.specs?.dimensions || "290 × 173 cm"} · {product.thicknesses.join(", ")}
                  </span>
                </div>
              </div>
            </div>

            {/* Curatorial Care Note */}
            <div className="mt-6 p-4 bg-white border border-gold/30 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-montserrat font-medium text-maroon mb-1">
                <ShieldCheck className="w-4 h-4 text-gold" />
                <span>Care Protocol</span>
              </div>
              <p className="text-[11px] font-jost text-grey">
                {product.specs.recommendedCare}
              </p>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* ARCHITECTURAL USE CASES & REALIZED SPACES SHOWCASE       */}
        {/* ======================================================== */}
        <ProductUseCasesShowcase product={product} />

        {/* ======================================================== */}
        {/* AEO / GEO / SEO ARCHITECTURAL ADVISORY & KNOWLEDGE BASE   */}
        {/* ======================================================== */}
        <ProductAeoGeoSection product={product} />

        {/* Other Surfaces in Collection (Clean, replaces new arrivals) */}
        {newArrivals.length > 0 && (
          <div className="mt-20 pt-12 border-t border-gold/30">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon">
                  Complementary Surfaces
                </h2>
              </div>
              <Link
                href="/products"
                className="text-xs font-montserrat uppercase tracking-wider text-maroon hover:text-gold underline"
              >
                View Full Catalogue
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {newArrivals.map((p) => (
                <div key={p.id} className="bg-white border border-gold/30 p-4 shadow-sm group">
                  <div className="relative aspect-[16/10] w-full overflow-hidden border border-gold/20 mb-3 bg-paper-warm">
                    <Image
                      src={p.primaryImage}
                      alt={p.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <span className="font-montserrat text-[10px] uppercase tracking-wider text-gold block">
                    {p.category}
                  </span>
                  <Link
                    href={`/products/${p.slug}`}
                    className="font-marcellus text-lg text-maroon hover:text-gold transition-colors block mt-0.5"
                  >
                    {p.name}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Enquire Bar (WhatsApp + Hold this Slab / Consultation) */}
      <ProductStickyBar product={product} />
    </div>
  );
}
