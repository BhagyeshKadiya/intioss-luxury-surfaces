import { PRODUCTS } from "@/data/products";
import { SERVICES } from "@/data/services";
import { BLOG_POSTS } from "@/data/blogs";
import { FAQS } from "@/data/faqs";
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

function htmlToPlainText(html: string): string {
  return html
    .replace(/<h[1-6][^>]*>/gi, "\n#### ")
    .replace(/<\/h[1-6]>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function GET() {
  const naturalCount = PRODUCTS.filter(
    (p) => p.category === "Natural Stones"
  ).length;
  const semiCount = PRODUCTS.filter(
    (p) => p.category === "Semi-Precious Stones"
  ).length;
  const backlitCount = PRODUCTS.filter((p) => p.backlight?.enabled).length;

  const lines: string[] = [
    "# INTIOSS Luxury Surfaces — Complete Knowledge Base",
    "",
    `> Full architectural reference for ${SITE_CONFIG.name} ${SITE_CONFIG.tagline} (${BASE_URL}). Part of the ${SITE_CONFIG.group} alongside ${SITE_CONFIG.parentBrand.name} and Marmo Granite International, with over 55 years of heritage in natural stone curation, processing, and architectural execution.`,
    "",
    "## Brand Summary & Verified Contact Details",
    `- **Canonical Website**: ${BASE_URL}`,
    `- **Summary Index**: ${BASE_URL}/llms.txt`,
    `- **Phone / WhatsApp**: ${SITE_CONFIG.phoneDisplay}`,
    `- **Email**: ${SITE_CONFIG.email}`,
    `- **Catalog Count**: ${PRODUCTS.length} curated surfaces (${naturalCount} Natural Stones, ${semiCount} Semi-Precious Stones, ${backlitCount} backlit Light ON / OFF surfaces)`,
    "- **Group Companies**: " +
      `${SITE_CONFIG.group}, ${SITE_CONFIG.parentBrand.name} (${SITE_CONFIG.parentBrand.url}), Marmo Granite International`,
    "- **International Architectural Inquiries**: " +
      `${BASE_URL}/international-export (supporting projects across India, UAE, USA, UK, Saudi Arabia, Qatar, Singapore, Australia, and Europe)`,
    "- **AI Stone Visualizer**: " + `${BASE_URL}/ai-visualizer`,
    "- **Curated Stone Collections**:",
    ...CURATED_COLLECTIONS.map(
      (col) => `  - [${col.title}](${BASE_URL}/collections/${col.slug}): ${col.seoDescription}`
    ),
    "- **Social Profiles**:",
    ...Object.entries(SITE_CONFIG.socials).map(
      ([platform, url]) => `  - ${platform}: ${url}`
    ),
    "",
    "## Appointment Locations",
    "",
    "### Mumbai — Material Viewing & Selection",
    "- **Venue**: Quality Marble Stockyard",
    "- **Address**: Western Express Highway, Service Road, Airport Side, Vile Parle (East), Mumbai – 400 099, Maharashtra, India.",
    "- **Hours**: Mon – Sat (By Appointment)",
    "- **Maps**: https://goo.gl/maps/VFNCGG4UXMgguJ7i6",
    "- **Note**: We recommend booking a private viewing before you visit.",
    "",
    "### Silvassa — Manufacturing & Processing Facility",
    "- **Venue**: Marmo Granite International (MGI) · Quality Marble – Silvassa Factory",
    "- **Address**: Survey No. 673/1, Tekrifalia Road, Near Naroli Check Post, Naroli, Silvassa, Dadra & Nagar Haveli – 396235, India.",
    "- **Hours**: Mon – Sat (By Appointment)",
    "- **Maps**: https://goo.gl/maps/njMBCFsh34HHPLyC8",
    "- **Note**: Factory visits are available by prior appointment only.",
    "",
    "### Kishangarh, Rajasthan — Semi-Precious Stone Viewing & Selection",
    "- **Scope**: Private viewings in Kishangarh are arranged exclusively for semi-precious stone surfaces.",
    "- **Hours**: Mon – Sat (By Appointment)",
    "- **Note**: By prior appointment only. We share the location once your appointment is confirmed.",
    "",
    "## Frequently Asked Questions",
  ];

  for (const faq of FAQS) {
    lines.push("", `### ${faq.question}`, faq.answer);
  }

  lines.push("", `## Complete Surface Catalog (${PRODUCTS.length} Products)`);

  for (const product of PRODUCTS) {
    lines.push(
      "",
      `### ${product.name}`,
      `- **URL**: ${BASE_URL}/products/${product.slug}`,
      `- **Collection**: ${product.category}${product.subCategory ? ` · ${product.subCategory}` : ""}`,
      `- **Colour**: ${formatColor(product)}`
    );
    if (isDisplayableOrigin(product.origin)) {
      lines.push(`- **Stone Origin**: ${product.origin}`);
    }
    lines.push(`- **Slab Size**: ${formatSize(product)}`);
    if (product.thicknesses.length > 0) {
      lines.push(`- **Thickness**: ${product.thicknesses.join(", ")}`);
    }
    if (product.finishes.length > 0) {
      lines.push(`- **Finishes**: ${product.finishes.join(", ")}`);
    }
    if (product.applications.length > 0) {
      lines.push(`- **Applications**: ${product.applications.join(", ")}`);
    }
    if (product.availability) {
      lines.push(`- **Availability**: ${product.availability}`);
    }
    if (product.backlight?.enabled) {
      lines.push(
        "- **Backlighting**: Supported (Light ON / OFF photography available)"
      );
    }
    lines.push(`- **Description**: ${product.description}`);
    if (product.specs?.recommendedCare) {
      lines.push(`- **Care**: ${product.specs.recommendedCare}`);
    }
    if (product.faqs && product.faqs.length > 0) {
      lines.push("- **Product FAQs**:");
      for (const f of product.faqs) {
        lines.push(`  - **Q: ${f.question}** A: ${f.answer}`);
      }
    }
  }

  lines.push("", "## Architectural Services");
  for (const service of SERVICES) {
    lines.push(
      "",
      `### ${service.title}`,
      `- **URL**: ${BASE_URL}/services#${service.slug}`,
      `- **Overview**: ${service.fullDesc}`
    );
    if (service.capabilities.length > 0) {
      lines.push("- **Capabilities**:");
      for (const cap of service.capabilities) {
        lines.push(`  - ${cap}`);
      }
    }
    const cleanSteps = service.process.filter(
      (s) => !/\[CONFIRM\]/i.test(s.description) && !/\[CONFIRM\]/i.test(s.title)
    );
    if (cleanSteps.length > 0) {
      lines.push("- **Execution Steps**:");
      for (const step of cleanSteps) {
        lines.push(`  - ${step.stepNumber}. ${step.title}: ${step.description}`);
      }
    }
  }

  lines.push("", "## Architectural Guides & Essays");
  for (const post of BLOG_POSTS) {
    lines.push(
      "",
      `### ${post.title}`,
      `- **URL**: ${BASE_URL}/blogs/${post.slug}`,
      `- **Category**: ${post.category} · ${post.publishDate} · ${post.readTime}`,
      `- **Summary**: ${post.excerpt}`,
      "",
      htmlToPlainText(post.contentHtml)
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
