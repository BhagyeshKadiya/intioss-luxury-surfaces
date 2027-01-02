import type { Metadata } from "next";
import Link from "next/link";
import { Upload, LayoutGrid, QrCode, Layers, ArrowRight, Sparkles, Calendar } from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { APPLICATION_SPACES } from "@/data/applications";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import { BeforeAfterSlider } from "@/components/visualizer/BeforeAfterSlider";

export const metadata: Metadata = {
  title: "AI Marble & Natural Stone Room Visualizer",
  description:
    "Preview real Italian marble, quartzite, and luxury natural stone slabs inside your room. Upload a photo or choose a curated architectural space.",
  alternates: {
    canonical: "/ai-visualizer",
    languages: {
      "en-IN": "https://intioss.com/ai-visualizer",
      en: "https://intioss.com/ai-visualizer",
      "x-default": "https://intioss.com/ai-visualizer",
    },
  },
  keywords: [
    "AI marble visualizer",
    "natural stone visualizer",
    "marble flooring visualizer",
    "marble wall visualizer",
    "Italian marble visualizer",
    "quartzite countertop visualizer",
    "marble bookmatch visualizer",
    "AI stone design tool",
    "visualize marble in your home",
    "natural stone visualization for architects",
  ],
  openGraph: {
    title: "AI Marble & Natural Stone Room Visualizer | INTIOSS",
    description:
      "Preview real INTIOSS Italian marble and exotic quartzite slabs inside your own room.",
    url: "https://intioss.com/ai-visualizer",
    type: "website",
    images: [
      {
        url: "/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        width: 1200,
        height: 630,
        alt: "INTIOSS AI Marble & Natural Stone Room Visualizer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Marble & Natural Stone Room Visualizer | INTIOSS",
    description:
      "Preview real INTIOSS Italian marble and exotic quartzite slabs inside your own room.",
    images: ["/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp"],
  },
};

const VISUALIZER_FAQS = [
  {
    q: "How does INTIOSS AI Visualizer preserve authentic marble veining?",
    a: "Rather than generating synthetic marble textures with generative AI, INTIOSS maps your selected authoritative slab photograph directly onto detected floors, walls, or countertops using perspective geometry and luminance-preserving shading.",
  },
  {
    q: "Can I upload photographs from my phone or desktop?",
    a: "Yes. You can upload JPEG, PNG, or WebP files up to 25 MB from your computer or scan a temporary single-use QR code to capture a photograph directly on your mobile phone.",
  },
  {
    q: "Can architects test bookmatching before ordering slabs?",
    a: "Yes. Compatible marble and quartzite slabs can be previewed in 2-slab or 4-slab mirrored arrangements and exported into an architectural specification dossier before live dry-lay inspection.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "INTIOSS AI Visualizer Studio",
      applicationCategory: "DesignApplication",
      operatingSystem: "Web",
      url: "https://intioss.com/ai-visualizer",
      description:
        "Interactive architectural stone visualizer allowing homeowners and architects to preview genuine INTIOSS marble and quartzite slabs on uploaded interiors and exteriors.",
      publisher: {
        "@type": "Organization",
        name: "INTIOSS Luxury Surfaces",
        url: "https://intioss.com",
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://intioss.com" },
        {
          "@type": "ListItem",
          position: 2,
          name: "AI Visualizer",
          item: "https://intioss.com/ai-visualizer",
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: VISUALIZER_FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function AiVisualizerLandingPage() {
  const featuredStones = PRODUCTS.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#F8F5F0] text-[#252525] pt-24 sm:pt-28 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero Editorial Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <span className="font-montserrat text-[11px] uppercase tracking-[0.28em] text-[#5A1D2F] font-semibold block">
              INTIOSS Design Experience
            </span>
            <h1 className="font-marcellus text-4xl sm:text-5xl text-[#35121E] leading-[1.12]">
              See Your Space in a Different Stone.
            </h1>
            <p className="font-poppins text-sm text-[#585858] leading-relaxed">
              Discover how the world&apos;s most exquisite natural stones can transform your own space. Imagine your space. Experience your stone—with strict veining fidelity to real INTIOSS slabs.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
              <Link
                href="/ai-visualizer/studio/new?upload=upload"
                className="inline-flex items-center justify-center gap-2 bg-[#5A1D2F] hover:bg-[#35121E] text-white px-6 py-3.5 text-xs font-montserrat uppercase tracking-[0.18em] font-semibold border border-[#DEB92D] transition-colors"
              >
                <Upload className="w-4 h-4 text-[#DEB92D]" />
                <span>Upload Your Space</span>
              </Link>
              <Link
                href="/ai-visualizer/spaces"
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-[#35121E] text-[#35121E] hover:text-white px-5 py-3.5 text-xs font-montserrat uppercase tracking-[0.18em] font-semibold border border-[#E3DED7] hover:border-[#DEB92D] transition-colors"
              >
                <LayoutGrid className="w-4 h-4 text-[#5A1D2F]" />
                <span>Explore Our Space Library</span>
              </Link>
              <Link
                href="/ai-visualizer/studio/new?upload=qr"
                className="inline-flex items-center justify-center gap-2 bg-white hover:border-[#DEB92D] text-[#35121E] px-5 py-3.5 text-xs font-montserrat uppercase tracking-[0.18em] font-semibold border border-[#E3DED7] transition-colors"
              >
                <QrCode className="w-4 h-4 text-[#5A1D2F]" />
                <span>Scan QR to Upload</span>
              </Link>
            </div>

            <div className="flex flex-wrap gap-4 pt-2 text-xs font-montserrat text-[#585858]">
              <Link href="/ai-visualizer/projects" className="hover:text-[#5A1D2F] underline">
                My Saved Projects →
              </Link>
              <Link href="/ai-visualizer/favorites" className="hover:text-[#5A1D2F] underline">
                Favorites Hub →
              </Link>
              <Link href="/ai-visualizer/compare" className="hover:text-[#5A1D2F] underline">
                Compare Multiple Stones →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#DEB92D]/50 p-3 sm:p-4 shadow-xl">
            <BeforeAfterSlider
              originalUrl="/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp"
              modifiedUrl="/images/stones/statuario/statuario-flooring.png"
              originalLabel="Salon A · Golden Statuario"
              modifiedLabel="Salon B · Statuario Marble"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-montserrat text-[#585858]">
              <span>Interactive Transformation Preview · INTIOSS Material Fidelity Lock</span>
              <Link
                href="/ai-visualizer/studio/new"
                className="text-[#5A1D2F] font-semibold hover:underline inline-flex items-center gap-1"
              >
                <span>Open Interactive Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Three-Step Process */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: "01",
              title: "Choose your space.",
              desc: "Upload any residential or commercial photo, scan our QR code from mobile, or select a curated room from our Architectural Space Library.",
            },
            {
              step: "02",
              title: "Discover your stone.",
              desc: "Select individual floors, walls, countertops, or table tops. Browse real INTIOSS Italian marbles and exotic quartzites or match a swatch by photo.",
            },
            {
              step: "03",
              title: "Experience the transformation.",
              desc: "Refine layout, scale, 4-way bookmatching, finish, and scene lighting. Export a branded architectural PDF specification or book a stockyard viewing.",
            },
          ].map((item) => (
            <div key={item.step} className="bg-white border border-[#E3DED7] p-7 space-y-3">
              <span className="font-montserrat text-xs tracking-[0.25em] text-[#DEB92D] font-bold block">
                STEP {item.step}
              </span>
              <h2 className="font-marcellus text-2xl text-[#35121E]">{item.title}</h2>
              <p className="font-poppins text-xs sm:text-sm text-[#585858] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured INTIOSS Stones */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 border-b border-[#E3DED7] pb-4">
          <div>
            <span className="font-montserrat text-[10px] uppercase tracking-[0.25em] text-[#5A1D2F] font-semibold block">
              Real Slab Texture Library
            </span>
            <h2 className="font-marcellus text-3xl text-[#35121E]">Featured INTIOSS Stones</h2>
          </div>
          <Link
            href="/products"
            className="text-xs font-montserrat uppercase tracking-wider text-[#5A1D2F] font-semibold hover:underline"
          >
            Browse Full Catalog ({PRODUCTS.length}) →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredStones.map((stone) => (
            <div key={stone.id} className="bg-white border border-[#E3DED7] hover:border-[#DEB92D] transition-all flex flex-col">
              <div className="aspect-[16/10] bg-[#140A0E] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={stone.primaryImage}
                  alt={stone.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block">
                    {stone.subCategory || stone.category} · {stone.origin}
                  </span>
                  <h3 className="font-marcellus text-xl text-[#252525] mt-1">{stone.name}</h3>
                  <p className="text-xs font-poppins text-[#585858] mt-1">
                    {stone.specs.dimensions}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/ai-visualizer/studio/new?stone=${stone.slug}`}
                    className="flex-1 text-center bg-[#5A1D2F] hover:bg-[#35121E] text-white py-2.5 text-[11px] font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D]"
                  >
                    Visualize Stone
                  </Link>
                  <Link
                    href={`/products/${stone.slug}`}
                    className="px-3 py-2.5 border border-[#E3DED7] text-[11px] font-montserrat uppercase text-[#252525] hover:border-[#DEB92D]"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Applications & Space Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#35121E] text-white p-8 sm:p-12 border border-[#DEB92D]/50">
          <div className="lg:col-span-6 space-y-4">
            <span className="font-montserrat text-[10px] uppercase tracking-[0.25em] text-[#DEB92D] inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Bookmatch Studio Integration</span>
            </span>
            <h2 className="font-marcellus text-3xl sm:text-4xl">
              Seamless Mirror Bookmatching on Your Feature Wall
            </h2>
            <p className="font-poppins text-xs sm:text-sm text-white/80 leading-relaxed">
              Preview 2-slab and 4-slab quadrant arrangements directly inside your interior space, or launch our standalone Digital Dry-Lay Bookmatch Studio before visiting our Mumbai, Silvassa, or Kishangarh stockyards.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/ai-visualizer/studio/new"
                className="bg-[#DEB92D] text-[#35121E] px-5 py-3 text-xs font-montserrat uppercase tracking-wider font-bold"
              >
                Launch AI Studio
              </Link>
              <Link
                href="/book-match"
                className="border border-[#DEB92D] text-white hover:bg-white/10 px-5 py-3 text-xs font-montserrat uppercase tracking-wider"
              >
                Standalone Bookmatch Studio
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-3">
            {VISUALIZER_SPACES.slice(0, 4).map((sp) => (
              <Link
                key={sp.id}
                href={`/ai-visualizer/studio/new?space=${sp.slug}`}
                className="group relative aspect-[4/3] overflow-hidden border border-[#DEB92D]/40"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sp.imageUrl}
                  alt={sp.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2.5">
                  <span className="text-[9px] font-montserrat uppercase text-[#DEB92D] block">
                    {sp.category}
                  </span>
                  <span className="font-marcellus text-xs text-white line-clamp-1">{sp.name}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Architectural Applications Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <h2 className="font-marcellus text-2xl text-[#35121E] mb-6">
          Visualize Across Architectural Applications
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {APPLICATION_SPACES.map((app) => (
            <Link
              key={app.id}
              href={`/ai-visualizer/studio/new?app=${encodeURIComponent(app.title)}`}
              className="bg-white border border-[#E3DED7] hover:border-[#DEB92D] p-3 text-center space-y-1.5 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#5A1D2F] mx-auto" />
              <span className="font-marcellus text-xs text-[#252525] block">{app.title}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
        <h2 className="font-marcellus text-3xl text-[#35121E] text-center mb-8">
          AI Visualizer Questions
        </h2>
        <div className="space-y-4">
          {VISUALIZER_FAQS.map((item) => (
            <div key={item.q} className="bg-white border border-[#E3DED7] p-6">
              <h3 className="font-marcellus text-lg text-[#35121E]">{item.q}</h3>
              <p className="font-poppins text-xs sm:text-sm text-[#585858] mt-2 leading-relaxed">
                {item.a}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 bg-white border border-[#DEB92D] p-8 text-center space-y-4">
          <h3 className="font-marcellus text-2xl text-[#35121E]">
            Prefer a Guided Private Viewing?
          </h3>
          <p className="font-poppins text-xs sm:text-sm text-[#585858] max-w-xl mx-auto">
            Experience full-size natural slabs in person with our senior architectural consultants across Mumbai, Silvassa, and Kishangarh.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 bg-[#5A1D2F] hover:bg-[#35121E] text-white px-6 py-3 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D]"
          >
            <Calendar className="w-4 h-4 text-[#DEB92D]" />
            <span>Book a Private Stockyard Viewing</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
