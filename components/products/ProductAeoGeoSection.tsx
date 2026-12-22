"use client";

import React, { useState } from "react";
import { StoneProduct } from "@/lib/types";
import { getProductWhatsAppUrl } from "@/lib/config";
import { Plus, Minus, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ProductAeoGeoSectionProps {
  product: StoneProduct;
}

export function ProductAeoGeoSection({ product }: ProductAeoGeoSectionProps) {
  const faqs = product.faqs || [];
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const materialLabel = product.subCategory || product.category || "Natural Stone";
  const whatsappUrl = getProductWhatsAppUrl(product.name);

  const toggleFaq = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="architectural-faq"
      className="mt-20 pt-16 border-t border-gold/30"
      aria-label="Architectural Advisory and Frequently Asked Questions"
    >
      {/* Section Header */}
      <div className="max-w-3xl mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-gold/15 border border-gold/40 text-[10px] font-montserrat uppercase tracking-[0.25em] text-gold-dark font-semibold mb-3">
          <Sparkles className="w-3 h-3 text-gold" />
          <span>Curatorial Advisory & Material Intelligence</span>
        </div>
        <h2 className="font-marcellus text-2xl sm:text-4xl text-maroon tracking-wide">
          Architectural Advisory & Technical Inquiries
        </h2>
        <p className="font-poppins text-xs sm:text-sm text-stone-600 mt-3 leading-relaxed">
          Plain answers on visible appearance, natural slab variation, day-to-day care, slab sizing, and private viewing for architects, designers, and homeowners.
        </p>
      </div>

      {/* Accordion Q&A List with Semantic Microdata */}
      <div className="divide-y divide-gold/30 border-y border-gold/30">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;

          return (
            <div
              key={idx}
              className="py-5 sm:py-6"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
            >
              <button
                type="button"
                onClick={() => toggleFaq(idx)}
                aria-expanded={isOpen}
                aria-controls={`faq-answer-${idx}`}
                className="w-full flex items-start justify-between gap-4 text-left group focus-visible:outline-none"
              >
                <div className="flex-1 pr-2">
                  <span className="font-montserrat text-[10px] uppercase tracking-wider text-gold-dark font-semibold block mb-1">
                    Question 0{idx + 1} · {product.subCategory || product.category}
                  </span>
                  <h3
                    itemProp="name"
                    className="font-marcellus text-base sm:text-xl text-maroon group-hover:text-gold-dark transition-colors leading-snug"
                  >
                    {faq.question}
                  </h3>
                  
                  {/* Short Answer Snippet (AEO BLUF Extract) */}
                  {faq.shortAnswer && (
                    <p className="mt-2 text-xs font-poppins text-stone-600 italic bg-gold/10 px-3 py-1.5 border-l-2 border-gold inline-block">
                      <strong>Direct Takeaway:</strong> {faq.shortAnswer}
                    </p>
                  )}
                </div>

                <div className="w-8 h-8 rounded-full border border-gold/40 flex items-center justify-center text-maroon hover:text-gold group-hover:border-gold transition-colors shrink-0 mt-1">
                  {isOpen ? (
                    <Minus className="w-4 h-4 stroke-[1.8]" />
                  ) : (
                    <Plus className="w-4 h-4 stroke-[1.8]" />
                  )}
                </div>
              </button>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    id={`faq-answer-${idx}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                    itemScope
                    itemProp="acceptedAnswer"
                    itemType="https://schema.org/Answer"
                  >
                    <div
                      itemProp="text"
                      className="font-poppins text-xs sm:text-sm text-stone-700 pt-4 leading-relaxed max-w-3xl border-t border-gold/15 mt-3"
                    >
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Canonical AI & Search Reference Provenance Card */}
      <div className="mt-8 p-4 sm:p-5 bg-white border border-gold/30 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-montserrat text-[10px] uppercase tracking-widest text-gold-dark font-semibold block">
            Architectural Authority & Provenance
          </span>
          <p className="font-poppins text-stone-600 mt-0.5">
            Verified by <strong>INTIOSS Luxury Surfaces Curatorial Advisory</strong> for high-intent architectural specifications and bespoke residential projects.
          </p>
        </div>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center px-4 py-2 bg-maroon hover:bg-maroon-deep text-ivory font-montserrat uppercase tracking-wider text-[11px] font-medium border border-gold/50 transition-all shrink-0 whitespace-nowrap"
        >
          Consult Stone Specialist
        </a>
      </div>
    </section>
  );
}
