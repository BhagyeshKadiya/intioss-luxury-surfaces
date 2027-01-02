import { PRODUCTS } from "@/data/products";
import { SERVICES } from "@/data/services";
import { BLOG_POSTS } from "@/data/blogs";
import { CURATED_COLLECTIONS } from "@/data/collections";
import { SITE_CONFIG } from "@/lib/config";
import type { StoneProduct } from "@/lib/types";

export const dynamic = "force-static";

const BASE_URL = "https://intioss.com";

function formatColor(product: StoneProduct): string {
  if (product.colorDisplay) return product.colorDisplay;
  return product.colorFamily === "Gold-Yellow"
    ? "Gold / Yellow"
    : product.colorFamily;
}

function formatSize(product: StoneProduct): string {
  if (!product.specs?.dimensions) return "On request";
  return product.specs.dimensions.split("·")[0].trim();
}

function isDisplayableOrigin(origin?: string): boolean {
  return Boolean(origin && !/exotic quarry/i.test(origin));
}

function formatProductLine(product: StoneProduct): string {
  const details: string[] = [formatColor(product)];
  if (isDisplayableOrigin(product.origin)) {
    details.push(product.origin);
  }
  const size = formatSize(product);
  if (size !== "On request") {
    details.push(size);
  }
  if (product.backlight?.enabled) {
    details.push("Backlit Light ON / OFF supported");
  }
  return `- [${product.name}](${BASE_URL}/products/${product.slug}): ${details.join(" · ")}`;
}

export function GET() {
  const naturalStones = PRODUCTS.filter((p) => p.category === "Natural Stones");
  const semiPreciousStones = PRODUCTS.filter(
    (p) => p.category === "Semi-Precious Stones"
  );
  const backlitCount = PRODUCTS.filter((p) => p.backlight?.enabled).length;

  const naturalGroups = ["Marble", "Quartzite", "Travertine"] as const;
  const semiGroups = [
    "Crystal",
    "Gemstones",
    "Agate",
    "Jasper",
    "Mother of Pearl",
    "Tiger Eye",
    "Petrified Wood",
  ] as const;

  const lines: string[] = [
    "# INTIOSS Luxury Surfaces",
    "",
    `> Curators of rare imported Italian marble, imported quartzite, travertine, and semi-precious stone surfaces across India. Part of the ${SITE_CONFIG.group} alongside ${SITE_CONFIG.parentBrand.name} and Marmo Granite International, backed by 55+ years of legacy.`,
    "",
    "## Key Facts",
    `- **Website**: ${BASE_URL}`,
    `- **Complete Knowledge Base**: ${BASE_URL}/llms-full.txt`,
    `- **Catalog Inventory**: ${PRODUCTS.length} curated surfaces (${naturalStones.length} Natural Stones + ${semiPreciousStones.length} Semi-Precious Stones, including ${backlitCount} backlit Light ON / OFF stones)`,
    `- **Phone / WhatsApp**: ${SITE_CONFIG.phoneDisplay}`,
    `- **Email**: ${SITE_CONFIG.email}`,
    "- **Service Areas**: Mumbai, Silvassa, Kishangarh, Delhi NCR, Bengaluru, Hyderabad, Ahmedabad, Surat, pan-India, and international architectural inquiries (UAE, USA, UK, Saudi Arabia, Qatar, Singapore, Australia, Europe)",
    "",
    "## Appointment Locations",
    "- **Mumbai (Material Viewing & Selection)**: Quality Marble Stockyard, Western Express Highway, Service Road, Airport Side, Vile Parle (East), Mumbai – 400 099, Maharashtra, India. Hours: Mon – Sat (By Appointment).",
    "- **Silvassa (Manufacturing & Processing Facility)**: Marmo Granite International (MGI) · Quality Marble – Silvassa Factory, Survey No. 673/1, Tekrifalia Road, Near Naroli Check Post, Naroli, Silvassa, Dadra & Nagar Haveli – 396235, India. Hours: Mon – Sat (By Appointment).",
    "- **Kishangarh, Rajasthan (Semi-Precious Stone Viewing & Selection)**: Private viewings exclusively for semi-precious stone surfaces by prior appointment only. Exact location is shared once an appointment is confirmed.",
    "",
    "## Core Pages",
    `- [Homepage](${BASE_URL}): Brand overview, curated stone discovery by color and space, legacy, consultation booking, and FAQs.`,
    `- [Surface Catalog](${BASE_URL}/products): Filterable collection of all ${PRODUCTS.length} natural and semi-precious stone slabs with search, sorting, pagination, and Light ON / OFF previews.`,
    `- [Book Match Studio](${BASE_URL}/book-match): Interactive 2-slab and 4-slab mirrored bookmatch preview and PNG dry-lay export for all ${PRODUCTS.length} surfaces.`,
    `- [Architectural Gallery](${BASE_URL}/gallery): Curated gallery of natural stone, semi-precious, backlit, and interior application imagery.`,
    `- [Architectural Services](${BASE_URL}/services): End-to-end stone sourcing, marble processing, ventilated facades, CNC carving, and luxury civil contracting.`,
    `- [About INTIOSS](${BASE_URL}/about): 55+ years of provenance, masonry heritage, and group companies.`,
    `- [Architectural Journals](${BASE_URL}/blogs): Technical essays on stone selection, climate considerations, and care.`,
    `- [Contact & Private Appointments](${BASE_URL}/contact): Book a visit, request a callback, or connect via WhatsApp or email.`,
    `- [International Export & Global Supply](${BASE_URL}/international-export): Direct trade inquiries for natural marble, quartzite, and order-basis semi-precious stone slabs for projects outside India.`,
    `- [AI Marble & Stone Visualizer](${BASE_URL}/ai-visualizer): Preview natural and semi-precious stone surfaces inside interior spaces.`,
    `- [Complete AI Context (llms-full.txt)](${BASE_URL}/llms-full.txt): Full product specifications, descriptions, FAQs, services, and essays in Markdown.`,
    "",
    "## Curated Stone Collections",
    ...CURATED_COLLECTIONS.map(
      (col) => `- [${col.title}](${BASE_URL}/collections/${col.slug}): ${col.seoDescription}`
    ),
    "",
    "## Natural Stones Collection",
  ];

  for (const sub of naturalGroups) {
    const items = naturalStones.filter(
      (p) => (p.subCategory || "").toLowerCase() === sub.toLowerCase()
    );
    if (items.length === 0) continue;
    lines.push("", `### ${sub} (${items.length})`);
    for (const item of items) {
      lines.push(formatProductLine(item));
    }
  }

  const otherNatural = naturalStones.filter(
    (p) =>
      !naturalGroups.some(
        (g) => g.toLowerCase() === (p.subCategory || "").toLowerCase()
      )
  );
  if (otherNatural.length > 0) {
    lines.push("", `### Other Natural Stones (${otherNatural.length})`);
    for (const item of otherNatural) {
      lines.push(formatProductLine(item));
    }
  }

  lines.push("", "## Semi-Precious Stones Collection");
  for (const sub of semiGroups) {
    const items = semiPreciousStones.filter(
      (p) => (p.subCategory || "").toLowerCase() === sub.toLowerCase()
    );
    if (items.length === 0) continue;
    lines.push("", `### ${sub} (${items.length})`);
    for (const item of items) {
      lines.push(formatProductLine(item));
    }
  }

  const otherSemi = semiPreciousStones.filter(
    (p) =>
      !semiGroups.some(
        (g) => g.toLowerCase() === (p.subCategory || "").toLowerCase()
      )
  );
  if (otherSemi.length > 0) {
    lines.push("", `### Other Semi-Precious Stones (${otherSemi.length})`);
    for (const item of otherSemi) {
      lines.push(formatProductLine(item));
    }
  }

  lines.push("", "## Architectural Services");
  for (const service of SERVICES) {
    lines.push(
      `- [${service.title}](${BASE_URL}/services#${service.slug}): ${service.shortDesc}`
    );
  }

  lines.push("", "## Architectural Guides");
  for (const post of BLOG_POSTS) {
    lines.push(
      `- [${post.title}](${BASE_URL}/blogs/${post.slug}): ${post.excerpt}`
    );
  }

  lines.push("");

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
