import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/layout/SmoothScrollProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { ScrollProgress } from "@/components/layout/ScrollProgress";
import { SITE_CONFIG } from "@/lib/config";
import { ContentSecurityShield } from "@/components/security/ContentSecurityShield";

export const metadata: Metadata = {
  metadataBase: new URL("https://intioss.com"),
  title: {
    default:
      "INTIOSS Luxury Surfaces | Imported Marble, Quartzite & Semi-Precious Stone Slabs",
    template: "%s | INTIOSS Luxury Surfaces",
  },
  description:
    "The luxury stone brand of INTIOSS Luxury Surfaces and group companies Quality Marble, Marmo Granite International, and Gandhi Civil Decor. Curating rare Italian marble, semi-precious gemstones, onyx, and architectural surfaces across Mumbai, Silvassa, and Kishangarh.",
  keywords: [
    "Italian Marble Mumbai",
    "Luxury Surfaces Silvassa",
    "Rare Marble Kishangarh",
    "Precious Stone Slabs",
    "Architectural Stone Surfaces",
    "Bookmatch Marble",
    "INTIOSS",
    "Quality Marble",
  ],
  authors: [{ name: "INTIOSS Luxury Surfaces" }],
  openGraph: {
    title: "INTIOSS Luxury Surfaces | Imported Marble, Quartzite & Semi-Precious Stone Slabs",
    description:
      "Rare Italian marble, exotic quartzite, semi-precious gemstones, and architectural surfaces across Mumbai, Silvassa, Kishangarh, India, and international projects.",
    url: "https://intioss.com",
    siteName: "INTIOSS Luxury Surfaces",
    locale: "en_IN",
    alternateLocale: ["en_US", "en_GB", "en_AE"],
    type: "website",
    images: [
      {
        url: "/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
        width: 1200,
        height: 630,
        alt: "INTIOSS Luxury Surfaces — Rare Italian Marble, Exotic Quartzite & Semi-Precious Stones",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "INTIOSS Luxury Surfaces | Imported Marble, Quartzite & Semi-Precious Stone Slabs",
    description:
      "Curators of rare imported marble, exotic quartzite, semi-precious gemstones, and bespoke architectural stone surfaces for India and international projects.",
    images: ["/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
  process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
    ? {
        verification: {
          ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
            ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
            : {}),
          ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
            ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
            : {}),
        },
      }
    : {}),
  icons: {
    icon: [
      { url: "/icon.png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "INTIOSS",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#300C16",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "HomeAndConstructionBusiness",
      "@id": "https://intioss.com/#organization",
      name: "INTIOSS Luxury Surfaces",
      description: SITE_CONFIG.description,
      url: "https://intioss.com",
      logo: {
        "@type": "ImageObject",
        url: "https://intioss.com/brand-logo.png",
      },
      image: "https://intioss.com/hero/Intioss_Golden-Statuario_Living-Room-Flooring_03.webp",
      telephone: SITE_CONFIG.phoneDisplay,
      email: SITE_CONFIG.email,
      sameAs: Object.values(SITE_CONFIG.socials),
      parentOrganization: {
        "@type": "Organization",
        name: "Gandhi Civil Decor Group",
        subOrganization: [
          {
            "@type": "Organization",
            name: "Quality Marble",
            url: "https://www.qualitymarble.co.in/",
          },
          {
            "@type": "Organization",
            name: "Marmo Granite International",
          },
        ],
      },
      address: {
        "@type": "PostalAddress",
        streetAddress:
          "Western Express Highway, Service Road, Airport Side, Vile Parle (East)",
        addressLocality: "Mumbai",
        addressRegion: "Maharashtra",
        postalCode: "400099",
        addressCountry: "IN",
      },
      department: [
        {
          "@type": "Place",
          name: "Quality Marble Stockyard — Mumbai",
          description: "Material Viewing & Selection (By Appointment)",
          address: {
            "@type": "PostalAddress",
            streetAddress:
              "Western Express Highway, Service Road, Airport Side, Vile Parle (East)",
            addressLocality: "Mumbai",
            addressRegion: "Maharashtra",
            postalCode: "400099",
            addressCountry: "IN",
          },
          hasMap: "https://goo.gl/maps/VFNCGG4UXMgguJ7i6",
          telephone: SITE_CONFIG.phoneDisplay,
        },
        {
          "@type": "Place",
          name: "Marmo Granite International (MGI) · Quality Marble – Silvassa Factory",
          description: "Manufacturing & Processing Facility (By Appointment)",
          address: {
            "@type": "PostalAddress",
            streetAddress:
              "Survey No. 673/1, Tekrifalia Road, Near Naroli Check Post, Naroli",
            addressLocality: "Silvassa",
            addressRegion: "Dadra & Nagar Haveli",
            postalCode: "396235",
            addressCountry: "IN",
          },
          hasMap: "https://goo.gl/maps/njMBCFsh34HHPLyC8",
          telephone: SITE_CONFIG.phoneDisplay,
        },
      ],
      areaServed: [
        "Mumbai",
        "Silvassa",
        "Kishangarh",
        "Delhi NCR",
        "Bengaluru",
        "Hyderabad",
        "Ahmedabad",
        "Surat",
        "India",
        "United Arab Emirates",
        "United States",
        "United Kingdom",
        "Saudi Arabia",
        "Qatar",
        "Singapore",
        "Australia",
        "Europe",
      ],
      knowsAbout: [
        "Italian Marble",
        "Imported Quartzite",
        "Travertine",
        "Semi-Precious Stone Slabs",
        "Backlit Semi-Precious Surfaces",
        "Bookmatched Marble",
        "Architectural Stone Processing",
        "Luxury Civil Contracting",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://intioss.com/#website",
      url: "https://intioss.com",
      name: "INTIOSS Luxury Surfaces",
      publisher: { "@id": "https://intioss.com/#organization" },
      inLanguage: "en",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: "https://intioss.com/products?q={search_term_string}",
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fontVariables}>
      <head>
        <link
          rel="alternate"
          type="text/plain"
          title="LLMs.txt"
          href="https://intioss.com/llms.txt"
        />
        <link
          rel="alternate"
          type="text/plain"
          title="LLMs Full Context"
          href="https://intioss.com/llms-full.txt"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-ivory text-maroon antialiased selection:bg-maroon selection:text-gold">
        <SmoothScrollProvider>
          {/* Top hairline scroll progress */}
          <ScrollProgress />


          {/* Sticky Luxury Navbar */}
          <Navbar />

          {/* Page contents */}
          <main className="relative">{children}</main>

          {/* Global persistent WhatsApp button */}
          <WhatsAppButton />

          {/* Global Footer */}
          <Footer />

          {/* Global Content & Image Protection Shield */}
          <ContentSecurityShield />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
