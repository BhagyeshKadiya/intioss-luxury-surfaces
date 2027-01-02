export type StoneCategory =
  | "Natural Stones"
  | "Semi-Precious Stones"
  | "Exclusive Table Tops — Stone"
  | "Mosaics"
  | "Stone Veneers"
  | "Stone Art"
  | "Artefacts"
  // Legacy & specific sub-type aliases for flexible filtering:
  | "Marble"
  | "Granite"
  | "Onyx"
  | "Quartzite"
  | "Travertine"
  | "Limestone"
  | "Sandstone"
  | "Slate"
  | "Semi-Precious";

export type ColorFamily =
  | "White"
  | "Beige"
  | "Grey"
  | "Black"
  | "Green"
  | "Pink"
  | "Brown"
  | "Blue"
  | "Gold-Yellow"
  | "Orange"
  | "Red"
  | "Multi";

export type FinishType =
  | "Polished"
  | "Honed"
  | "Leathered"
  | "Brushed"
  | "Antique"
  | "Flamed"
  | "Hand-Carved"
  | "Translucent Backlit"
  | "Waterjet Precision";

export type ApplicationArea =
  | "Flooring"
  | "Bathroom"
  | "Table Top"
  | "Kitchen Countertop"
  | "Wall Cladding — Interior"
  | "Wall Cladding — Exterior"
  | "Exterior Flooring"
  | "Wall Cladding"
  | "Countertop"
  | "Feature Wall";

export type ThicknessOption =
  | "1mm - 2mm (Flexible)"
  | "12mm"
  | "15mm"
  | "16mm"
  | "18mm"
  | "20mm"
  | "30mm"
  | "Order Basis"
  | "Solid Monolithic Block"
  | "Custom Precision Calibrated";

export type VeiningPattern =
  | "Veined"
  | "Cloudy"
  | "Uniform"
  | "Dramatic"
  | "Bookmatch-ready"
  | "Intricate Inlay"
  | "Artisanal Mosaic"
  | "Hand-Sculpted";

export type PriceTier = "tier_1" | "tier_2" | "tier_3" | "on_request";

export type AvailabilityStatus = "Available on request" | "Import on request" | "Bespoke Made to Order" | "";

export interface StoneProduct {
  id: string;
  slug: string;
  name: string;
  category: StoneCategory;
  subCategory?: string;
  colorFamily: ColorFamily;
  /** Optional display label when supplied wording differs from the filter family (e.g. "Black and white", "Golden"). */
  colorDisplay?: string;
  origin: string;
  finishes: FinishType[];
  applications: ApplicationArea[];
  thicknesses: ThicknessOption[];
  veining: VeiningPattern;
  priceTier: PriceTier;
  availability?: AvailabilityStatus;
  primaryImage: string;
  veinCloseUpImage: string;
  galleryImages: string[];
  /** Optional per-image alt text supplied with the product photography. */
  galleryAlts?: Record<string, string>;
  /** Optional per-image display title supplied with the product photography. */
  galleryTitles?: Record<string, string>;
  /** Optional supplied SEO overrides when exact title/description are provided for a lot. */
  seoTitle?: string;
  seoDescription?: string;
  /** Optional supplied "Where it works" application cards mapped to exact gallery images. */
  whereItWorks?: {
    image: string;
    heading: string;
    text: string;
  }[];
  /** Optional backlit photography mapping (OFF image path -> ON image path) for translucent semi-precious slabs. */
  backlight?: {
    enabled: true;
    onImages: Record<string, string>;
    note?: string;
  };
  description: string;
  bestSuitedFor: string[];
  specs: {
    countryOfOrigin?: string;
    density?: string;
    dimensions?: string;
    quarryLocation?: string;
    recommendedCare?: string;
  };
  faqs?: {
    question: string;
    answer: string;
    shortAnswer?: string;
  }[];
  pairsWithSlugs?: string[];
}

export interface ServiceItem {
  id: string;
  slug: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  image: string;
  capabilities: string[];
  process: {
    stepNumber: string;
    title: string;
    description: string;
  }[];
}

export interface ApplicationSpace {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  image: string;
  recommendedStones: {
    name: string;
    slug: string;
  }[];
}

export interface Testimonial {
  id: string;
  quote: string;
  clientName: string;
  clientRole: string;
  city: string;
  projectScope: string;
  image?: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  publishDate: string;
  author: string;
  coverImage: string;
  contentHtml: string;
  seoTitle?: string;
  keywords?: string[];
  faqs?: { question: string; answer: string }[];
  relatedProductSlugs?: string[];
  relatedCollectionSlugs?: string[];
}
