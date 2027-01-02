import React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BLOG_POSTS } from "@/data/blogs";
import { PRODUCTS } from "@/data/products";
import { getCollectionBySlug } from "@/data/collections";
import { ArrowLeft, ArrowRight, Clock, Calendar, User } from "lucide-react";
import type { Metadata } from "next";

export const dynamicParams = false;

export async function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const post = BLOG_POSTS.find((p) => p.slug === params.slug);
  if (!post) return {};

  const canonicalUrl = `https://intioss.com/blogs/${post.slug}`;
  return {
    title: post.seoTitle || post.title,
    description: post.excerpt,
    ...(post.keywords ? { keywords: post.keywords } : {}),
    alternates: {
      canonical: `/blogs/${post.slug}`,
      languages: {
        "en-IN": canonicalUrl,
        en: canonicalUrl,
        "x-default": canonicalUrl,
      },
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url: `https://intioss.com/blogs/${post.slug}`,
      type: "article",
      publishedTime: post.publishDate,
      authors: [post.author],
      images: [{ url: post.coverImage, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [post.coverImage],
    },
  };
}

export default function BlogPostDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const post = BLOG_POSTS.find((p) => p.slug === params.slug);
  if (!post) notFound();

  const parsedDate = new Date(post.publishDate);
  const isoDate = Number.isNaN(parsedDate.getTime())
    ? post.publishDate
    : parsedDate.toISOString().split("T")[0];
  const absoluteImage = /^https?:\/\//i.test(post.coverImage)
    ? post.coverImage
    : `https://intioss.com${post.coverImage.startsWith("/") ? post.coverImage : `/${post.coverImage}`}`;

  const plainWordCount = post.contentHtml
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;

  const articleSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `https://intioss.com/blogs/${post.slug}#article`,
        headline: post.title,
        description: post.excerpt,
        image: absoluteImage,
        datePublished: isoDate,
        dateModified: isoDate,
        wordCount: plainWordCount,
        articleSection: post.category,
        author: {
          "@type": "Organization",
          name: post.author || "INTIOSS Architectural Advisory",
        },
        publisher: {
          "@id": "https://intioss.com/#organization",
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": `https://intioss.com/blogs/${post.slug}`,
        },
      },
      {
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
            name: "Architectural Journals",
            item: "https://intioss.com/blogs",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.title,
            item: `https://intioss.com/blogs/${post.slug}`,
          },
        ],
      },
      ...(post.faqs && post.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `https://intioss.com/blogs/${post.slug}#faq`,
              mainEntity: post.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  const featuredProducts = (post.relatedProductSlugs || [])
    .map((s) => PRODUCTS.find((p) => p.slug === s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const relatedCollections = (post.relatedCollectionSlugs || [])
    .map((s) => getCollectionBySlug(s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const siblingGuides = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <article className="min-h-screen bg-ivory text-maroon pt-20 md:pt-28 pb-28 md:pb-32 relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        <Link
          href="/blogs"
          className="min-h-[44px] inline-flex items-center gap-2 text-xs font-raleway uppercase tracking-[0.25em] text-grey hover:text-maroon transition-colors mb-6 md:mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Essays</span>
        </Link>

        {/* Category & Title */}
        <div className="mb-8">
          <div className="flex items-center gap-3 text-xs font-raleway uppercase tracking-wider text-maroon font-semibold mb-3">
            <span>{post.category}</span>
            <span>·</span>
            <span>{post.readTime}</span>
          </div>

          <h1 className="font-marcellus text-3xl sm:text-5xl text-maroon leading-tight">
            {post.title}
          </h1>

          <div className="flex items-center gap-6 mt-6 pb-6 border-b border-gold/30 text-xs font-poppins text-grey">
            <span className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-gold" />
              {post.author}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-gold" />
              {post.publishDate}
            </span>
          </div>
        </div>

        {/* Lead Excerpt in EB Garamond */}
        <p className="font-garamond italic text-xl sm:text-2xl text-maroon/90 leading-relaxed mb-10 pb-8 border-b border-gold/20">
          {post.excerpt}
        </p>

        {/* Cover Image */}
        <div className="relative aspect-[16/9] w-full overflow-hidden border border-gold/40 shadow-xl mb-12 bg-stone-100">
          <Image
            src={post.coverImage}
            alt={post.title}
            fill
            priority
            className="object-cover"
          />
        </div>

        {/* Article Body */}
        <div
          className="prose prose-stone max-w-none font-poppins text-sm sm:text-base text-maroon/85 leading-relaxed space-y-6 [&>h2]:font-marcellus [&>h2]:text-2xl [&>h2]:text-maroon [&>h2]:pt-6 [&>h2]:border-t [&>h2]:border-gold/20 [&>h3]:font-marcellus [&>h3]:text-2xl [&>h3]:text-maroon [&>h3]:pt-6 [&>h3]:border-t [&>h3]:border-gold/20 [&>p]:leading-relaxed"
          dangerouslySetInnerHTML={{ __html: post.contentHtml }}
        />

        {/* Native HTML FAQs (100% SSR crawlable for AEO/GEO) */}
        {post.faqs && post.faqs.length > 0 && (
          <section className="mt-14 pt-10 border-t border-gold/25">
            <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep font-normal mb-5">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-stone-200 border-y border-stone-200">
              {post.faqs.map((faq, idx) => (
                <details key={faq.question} open={idx === 0} className="group py-4">
                  <summary className="min-h-[44px] flex items-center justify-between gap-4 cursor-pointer list-none font-marcellus text-base sm:text-lg text-maroon-deep hover:text-maroon transition-colors">
                    <span>{faq.question}</span>
                    <span
                      aria-hidden="true"
                      className="text-gold-dark font-montserrat text-xl leading-none shrink-0 select-none"
                    >
                      <span className="group-open:hidden">+</span>
                      <span className="hidden group-open:inline">−</span>
                    </span>
                  </summary>
                  <p className="mt-3 pr-8 font-jost text-sm text-stone-700 leading-relaxed">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Featured Surfaces (Deep Internal Linking to PDPs) */}
        {featuredProducts.length > 0 && (
          <section className="mt-14 pt-10 border-t border-gold/25">
            <h2 className="font-marcellus text-2xl sm:text-3xl text-maroon-deep font-normal mb-6">
              Featured Surfaces in This Guide
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {featuredProducts.map((prod) => (
                <Link
                  key={prod.id}
                  href={`/products/${prod.slug}`}
                  className="group bg-white border border-gold/30 hover:border-gold transition-colors overflow-hidden block"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100">
                    <Image
                      src={prod.primaryImage}
                      alt={prod.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-3.5">
                    <span className="font-montserrat text-[10px] uppercase tracking-[0.16em] text-stone-600 block">
                      {prod.subCategory || prod.category}
                    </span>
                    <h3 className="font-marcellus text-base text-maroon-deep group-hover:text-maroon mt-0.5 leading-snug">
                      {prod.name}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Related Curated Collections */}
        {relatedCollections.length > 0 && (
          <section className="mt-12 pt-8 border-t border-gold/25">
            <h2 className="font-marcellus text-xl sm:text-2xl text-maroon-deep font-normal mb-4">
              Explore Related Collections
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {relatedCollections.map((col) => (
                <Link
                  key={col.slug}
                  href={`/collections/${col.slug}`}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-maroon hover:text-ivory border border-gold/45 text-maroon text-xs font-montserrat uppercase tracking-[0.14em] font-semibold transition-colors"
                >
                  <span>{col.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-gold-dark" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Related Architectural Guides (Blog-to-Blog Cross-Linking) */}
        {siblingGuides.length > 0 && (
          <section className="mt-12 pt-8 border-t border-gold/25">
            <h2 className="font-marcellus text-xl sm:text-2xl text-maroon-deep font-normal mb-5">
              Related Architectural Guides
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {siblingGuides.map((guide) => (
                <Link
                  key={guide.id}
                  href={`/blogs/${guide.slug}`}
                  className="group bg-white border border-gold/30 hover:border-gold p-4 transition-colors block"
                >
                  <span className="font-montserrat text-[10px] uppercase tracking-[0.16em] text-stone-600 block">
                    {guide.category} · {guide.readTime}
                  </span>
                  <h3 className="font-marcellus text-base text-maroon-deep group-hover:text-maroon mt-1.5 leading-snug">
                    {guide.seoTitle || guide.title}
                  </h3>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Author Bio Box */}
        <div className="mt-16 p-8 bg-white border border-gold/30 flex flex-col sm:flex-row items-center sm:items-start gap-6 shadow-sm">
          <div className="w-16 h-16 rounded-full border border-gold flex items-center justify-center bg-maroon text-gold font-marcellus text-2xl flex-shrink-0">
            I
          </div>
          <div>
            <h4 className="font-marcellus text-lg text-maroon">
              INTIOSS Architectural Advisory
            </h4>
            <p className="font-poppins text-xs text-grey mt-1 leading-relaxed">
              Curated by the engineering and material sourcing teams of Gandhi Civil Decor Group and Quality Marble. For consultations regarding slab testing and humidity engineering, speak with our private concierge.
            </p>
            <div className="mt-4">
              <Link
                href="/contact"
                className="text-xs font-montserrat uppercase tracking-wider text-maroon hover:text-gold underline font-semibold"
              >
                Schedule an Architectural Briefing →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
