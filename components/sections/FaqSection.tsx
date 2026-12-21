"use client";

import React, { useState } from "react";
import { FAQS } from "@/data/faqs";
import { Plus, Minus } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { HexagonBackground } from "@/components/brand/HexagonBackground";
import { IntiossHexagon } from "@/components/brand/IntiossHexagon";

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section className="relative py-20 sm:py-28 bg-[#FAF7F2] text-maroon-deep overflow-hidden border-t border-b border-gold/30">
      {/* Luxury Animated Hexagon Background in Light Theme */}
      <HexagonBackground
        theme="light"
        intensity="subtle"
        showPattern={true}
        showFloating={true}
      />

      {/* Subtle warm ambient glows (desktop only for mobile GPU smoothness) */}
      <div className="hidden md:block absolute inset-0 pointer-events-none opacity-50">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-gold/10 rounded-full blur-[140px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-maroon/5 rounded-full blur-[140px]" />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-10 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 mb-3 sm:mb-3.5 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-white/80 border border-gold/50 shadow-xs backdrop-blur-md max-w-full">
            <span className="w-1.5 h-1.5 rounded-full bg-maroon animate-pulse shrink-0" />
            <IntiossHexagon size={14} useVector={true} enablePrismaticGlint={true} />
            <span className="font-montserrat text-[9.5px] sm:text-[11px] uppercase tracking-[0.1em] sm:tracking-[0.25em] text-maroon-deep font-bold text-center whitespace-normal sm:whitespace-nowrap">
              INTIOSS Advisory • Guidance & Standards
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-maroon animate-pulse shrink-0" />
          </div>

          <h2 className="font-marcellus text-[1.6rem] leading-[1.2] tracking-[0.01em] sm:text-[clamp(1.35rem,3.6vw,3.25rem)] sm:tracking-wide sm:whitespace-nowrap text-balance text-maroon-deep">
            Frequently Asked Questions
          </h2>
        </div>

        {/* Accordion List with Hairline Dividers */}
        <div className="divide-y divide-[#DDB62B]/30 bg-white/90 rounded-2xl px-4 sm:px-8 py-3 border border-[#DDB62B]/40 shadow-xl backdrop-blur-md">
          {FAQS.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div key={faq.id} className="py-4 sm:py-6">
                <button
                  type="button"
                  id={`faq-trigger-${faq.id}`}
                  aria-controls={`faq-panel-${faq.id}`}
                  onClick={() => toggleItem(faq.id)}
                  aria-expanded={isOpen}
                  className="w-full min-h-[44px] flex items-center justify-between gap-4 text-left group focus-visible:outline-none py-1 cursor-pointer"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
                    <span className="font-montserrat text-[10px] sm:text-[11px] uppercase tracking-wider text-maroon font-bold px-2 py-0.5 rounded bg-maroon/5 border border-gold/40">
                      {faq.category}
                    </span>
                    <h3 className="font-marcellus text-base sm:text-xl text-maroon-deep group-hover:text-maroon transition-colors leading-snug">
                      {faq.question}
                    </h3>
                  </div>

                  {/* Gold Plus / Minus Icon */}
                  <div className="w-8 h-8 rounded-full border border-gold/50 bg-[#FAF7F2] flex items-center justify-center text-maroon-deep group-hover:border-maroon group-hover:bg-maroon group-hover:text-gold transition-all flex-shrink-0 active:scale-90 shadow-xs">
                    {isOpen ? (
                      <Minus className="w-4 h-4 stroke-[2]" />
                    ) : (
                      <Plus className="w-4 h-4 stroke-[2]" />
                    )}
                  </div>
                </button>

                {/* Animated Answer Drawer */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      id={`faq-panel-${faq.id}`}
                      role="region"
                      aria-labelledby={`faq-trigger-${faq.id}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="font-jost text-[15px] sm:text-sm text-stone-700 pt-3 sm:pt-4 leading-relaxed pr-2 sm:pr-8">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
