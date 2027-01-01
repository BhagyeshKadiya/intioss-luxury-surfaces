import { MetadataRoute } from "next";
import { PRODUCTS } from "@/data/products";
import { BLOG_POSTS } from "@/data/blogs";

const BASE_URL = "https://intioss.com";

function toAbsoluteUrl(src: string): string {
  if (/^https?:\/\//i.test(src)) {
    return src;
  }
  const normalized = src.startsWith("/") ? src : `/${src}`;
  return encodeURI(`${BASE_URL}${normalized}`);
}

function parseBlogDate(dateStr: string): Date {
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: { path: string; priority: number; changeFrequency: "weekly" | "monthly" }[] = [
    { path: "", priority: 1.0, changeFrequency: "weekly" },
    { path: "/products", priority: 0.95, changeFrequency: "weekly" },
    { path: "/gallery", priority: 0.85, changeFrequency: "weekly" },
    { path: "/book-match", priority: 0.85, changeFrequency: "weekly" },
    { path: "/services", priority: 0.85, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.85, changeFrequency: "monthly" },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" },
    { path: "/blogs", priority: 0.8, changeFrequency: "weekly" },
  ];

  const staticPages: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${BASE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const productPages: MetadataRoute.Sitemap = PRODUCTS.map((product) => {
    const rawImages = [
      product.primaryImage,
      ...(product.galleryImages || []),
      ...Object.values(product.backlight?.onImages || {}),
    ].filter(Boolean);

    const uniqueImages = Array.from(new Set(rawImages)).map(toAbsoluteUrl);

    return {
      url: `${BASE_URL}/products/${product.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.9,
      images: uniqueImages,
    };
  });

  const blogPages: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${BASE_URL}/blogs/${post.slug}`,
    lastModified: parseBlogDate(post.publishDate),
    changeFrequency: "monthly" as const,
    priority: 0.75,
    images: post.coverImage ? [toAbsoluteUrl(post.coverImage)] : undefined,
  }));

  return [...staticPages, ...productPages, ...blogPages];
}
