import { PRODUCTS } from "@/data/products";
import { BLOG_POSTS } from "@/data/blogs";
import { CURATED_COLLECTIONS } from "@/data/collections";

export const dynamic = "force-static";

const BASE_URL = "https://intioss.com";

function toAbsoluteUrl(src: string): string {
  if (/^https?:\/\//i.test(src)) {
    return src;
  }
  const normalized = src.startsWith("/") ? src : `/${src}`;
  return encodeURI(`${BASE_URL}${normalized}`);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function parseBlogDate(dateStr: string): string {
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime())
    ? new Date().toISOString()
    : parsed.toISOString();
}

interface SitemapEntry {
  loc: string;
  lastmod: string;
  changefreq: "weekly" | "monthly";
  priority: string;
  images?: { loc: string; title?: string }[];
}

export function GET() {
  const now = new Date().toISOString();

  const staticEntries: SitemapEntry[] = [
    { loc: `${BASE_URL}`, lastmod: now, changefreq: "weekly", priority: "1.0" },
    { loc: `${BASE_URL}/products`, lastmod: now, changefreq: "weekly", priority: "0.95" },
    { loc: `${BASE_URL}/gallery`, lastmod: now, changefreq: "weekly", priority: "0.85" },
    { loc: `${BASE_URL}/book-match`, lastmod: now, changefreq: "weekly", priority: "0.85" },
    { loc: `${BASE_URL}/services`, lastmod: now, changefreq: "monthly", priority: "0.85" },
    { loc: `${BASE_URL}/contact`, lastmod: now, changefreq: "monthly", priority: "0.85" },
    { loc: `${BASE_URL}/about`, lastmod: now, changefreq: "monthly", priority: "0.8" },
    { loc: `${BASE_URL}/international-export`, lastmod: now, changefreq: "monthly", priority: "0.85" },
    { loc: `${BASE_URL}/ai-visualizer`, lastmod: now, changefreq: "monthly", priority: "0.8" },
    { loc: `${BASE_URL}/blogs`, lastmod: now, changefreq: "weekly", priority: "0.8" },
  ];

  const collectionEntries: SitemapEntry[] = CURATED_COLLECTIONS.map((col) => ({
    loc: `${BASE_URL}/collections/${col.slug}`,
    lastmod: now,
    changefreq: "weekly",
    priority: "0.9",
  }));

  const productEntries: SitemapEntry[] = PRODUCTS.map((product) => {
    const offImages = [
      product.primaryImage,
      ...(product.galleryImages || []),
    ].filter(Boolean);
    const onImageSet = new Set(Object.values(product.backlight?.onImages || {}).filter(Boolean));
    const rawImages = [...offImages, ...Array.from(onImageSet)];
    const material = product.subCategory || product.category;
    const originPart =
      product.origin && !/exotic quarry/i.test(product.origin)
        ? ` (${product.origin})`
        : "";
    const backlitTag = product.backlight?.enabled ? "Backlit " : "";

    const uniqueImages = Array.from(new Set(rawImages)).map((img) => {
      const baseTitle = product.galleryTitles?.[img]
        ? `${product.name} — ${product.galleryTitles[img]}`
        : `${product.name} — ${backlitTag}${material} Slab${originPart}`;
      const lightNote = onImageSet.has(img) ? " (Light ON)" : "";
      return {
        loc: toAbsoluteUrl(img),
        title: `${baseTitle}${lightNote} | INTIOSS`,
      };
    });

    return {
      loc: `${BASE_URL}/products/${product.slug}`,
      lastmod: now,
      changefreq: "monthly",
      priority: "0.9",
      images: uniqueImages,
    };
  });

  const blogEntries: SitemapEntry[] = BLOG_POSTS.map((post) => ({
    loc: `${BASE_URL}/blogs/${post.slug}`,
    lastmod: parseBlogDate(post.publishDate),
    changefreq: "monthly",
    priority: "0.75",
    images: post.coverImage
      ? [{ loc: toAbsoluteUrl(post.coverImage), title: post.title }]
      : undefined,
  }));

  const entries = [...staticEntries, ...collectionEntries, ...productEntries, ...blogEntries];

  const xmlParts: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ];

  for (const entry of entries) {
    xmlParts.push("  <url>");
    xmlParts.push(`    <loc>${escapeXml(entry.loc)}</loc>`);
    xmlParts.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    xmlParts.push(`    <changefreq>${entry.changefreq}</changefreq>`);
    xmlParts.push(`    <priority>${entry.priority}</priority>`);
    if (entry.images) {
      for (const img of entry.images) {
        xmlParts.push("    <image:image>");
        xmlParts.push(`      <image:loc>${escapeXml(img.loc)}</image:loc>`);
        if (img.title) {
          xmlParts.push(`      <image:title>${escapeXml(img.title)}</image:title>`);
        }
        xmlParts.push("    </image:image>");
      }
    }
    xmlParts.push("  </url>");
  }

  xmlParts.push("</urlset>");

  return new Response(xmlParts.join("\n"), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
