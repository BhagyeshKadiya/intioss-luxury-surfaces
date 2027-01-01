import { MetadataRoute } from "next";

const DISALLOWED_PATHS = [
  "/api/",
  "/admin/",
  "/ai-visualizer/dev/",
  "/ai-visualizer/upload/",
  "/ai-visualizer/studio/",
  "/ai-visualizer/shared/",
];

const ALLOWED_PATHS = ["/", "/llms.txt", "/llms-full.txt"];

const AI_AND_SEARCH_BOTS = [
  "Googlebot",
  "Google-Extended",
  "GoogleOther",
  "Bingbot",
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "Applebot",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "Meta-ExternalFetcher",
  "DuckAssistBot",
  "YouBot",
  "Amazonbot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ALLOWED_PATHS,
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: AI_AND_SEARCH_BOTS,
        allow: ALLOWED_PATHS,
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: "https://intioss.com/sitemap.xml",
    host: "https://intioss.com",
  };
}
