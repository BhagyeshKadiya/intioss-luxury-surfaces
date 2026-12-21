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
    default: "INTIOSS – Luxury Surfaces",
    template: "%s | INTIOSS – Luxury Surfaces",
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
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "INTIOSS – Luxury Surfaces",
    description:
      "Rare Italian marble, exotic quartzite, semi-precious gemstones, and architectural surfaces across Mumbai, Silvassa, Kishangarh, and pan-India.",
    url: "https://intioss.com",
    siteName: "INTIOSS Luxury Surfaces",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "INTIOSS – Luxury Surfaces",
    description:
      "Curators of rare imported marble, exotic quartzite, semi-precious gemstones, and bespoke architectural stone surfaces in India.",
  },
  robots: {
    index: true,
    follow: true,
  },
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
  "@type": "HomeAndConstructionBusiness",
  "@id": "https://intioss.com/#organization",
  name: "INTIOSS Luxury Surfaces",
  description: SITE_CONFIG.description,
  url: "https://intioss.com",
  logo: "https://intioss.com/brand-logo.png",
  image: "https://intioss.com/brand-logo.png",
  telephone: SITE_CONFIG.phoneDisplay,
  email: SITE_CONFIG.email,
  sameAs: Object.values(SITE_CONFIG.socials),
  parentOrganization: {
    "@type": "Organization",
    name: "Gandhi Civil Decor",
    subOrganization: {
      "@type": "Organization",
      name: "Quality Marble",
      url: "https://www.qualitymarble.co.in/",
    },
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Mumbai",
    addressRegion: "Maharashtra",
    addressCountry: "IN",
  },
  areaServed: [
    "Mumbai",
    "Silvassa",
    "Kishangarh",
    "Delhi NCR",
    "Bengaluru",
    "Hyderabad",
    "Ahmedabad",
    "Surat",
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
