"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Sparkles, Send, X, ArrowRight, ExternalLink, Layers } from "lucide-react";
import { CatalogStoneExtended, VisualizerApplicationType } from "@/lib/visualizer/types";

interface RecommendationItem {
  stone: CatalogStoneExtended;
  score: number;
  reason: string;
}

interface AssistantToolsDrawerProps {
  isOpen: boolean;
  application: VisualizerApplicationType;
  currentStoneName?: string;
  onApplyStone: (slug: string) => void;
  onOpenBookmatch: () => void;
  onEnquireStone: (slug: string) => void;
  onClose: () => void;
}

const DESIGN_PROMPTS = [
  "Recommend stone for my living room flooring",
  "Which quartzite should I consider for my kitchen countertop?",
  "Suggest a dramatic bookmatched feature wall material",
  "Show me luxury beige or golden marble options",
  "Which stones are best suited for spa bathrooms?",
];

export function AssistantToolsDrawer({
  isOpen,
  application,
  currentStoneName,
  onApplyStone,
  onOpenBookmatch,
  onEnquireStone,
  onClose,
}: AssistantToolsDrawerProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const askAssistant = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean) return;
    setLoading(true);
    try {
      const res = await fetch("/api/visualizer/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: clean }),
      });
      const data = await res.json();
      setAnswer(data.answer);
      setRecommendations(data.recommendations || []);
      setNotice(data.verificationNotice || null);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[91] bg-black/60 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="INTIOSS AI Design Tools and Stone Assistant"
    >
      <div className="bg-[#F8F5F0] w-full max-w-lg h-full flex flex-col border-l border-[#DEB92D]/50 shadow-2xl">
        <div className="bg-[#35121E] text-white px-5 py-4 flex items-center justify-between border-b border-[#DEB92D]/40 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#DEB92D]" />
            <div>
              <h2 className="font-marcellus text-lg">AI Tools &amp; Stone Advisor</h2>
              <span className="text-[10px] font-montserrat text-[#DEB92D] uppercase tracking-wider">
                Grounded in Verified INTIOSS Catalog Only
              </span>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close AI Tools" className="text-white/80 hover:text-[#DEB92D] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-5 text-xs">
          {/* Quick AI Design Actions */}
          <div className="bg-white border border-[#E3DED7] p-4 space-y-2.5">
            <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#5A1D2F] font-semibold block">
              Architectural Recommendations ({application})
            </span>
            <p className="text-[11px] text-[#585858]">
              Select a query below—no room change is applied automatically until you choose &ldquo;Apply to My Space&rdquo;.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DESIGN_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setQuery(p);
                    void askAssistant(p);
                  }}
                  className="text-left px-2.5 py-1.5 bg-[#F8F5F0] hover:bg-[#35121E] hover:text-white border border-[#E3DED7] text-[11px] font-poppins transition-colors cursor-pointer"
                >
                  {p}
                </button>
              ))}
              {currentStoneName && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenBookmatch();
                    onClose();
                  }}
                  className="text-left px-2.5 py-1.5 bg-[#DEB92D]/20 border border-[#DEB92D] text-[#35121E] text-[11px] font-montserrat font-semibold cursor-pointer"
                >
                  <Layers className="w-3 h-3 inline mr-1" />
                  Suggest Bookmatch for {currentStoneName}
                </button>
              )}
            </div>
          </div>

          {/* Search / Question Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askAssistant(query);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about marble, quartzite, bookmatching, countertops..."
              className="flex-1 bg-white border border-[#E3DED7] px-3 py-2.5 text-xs focus:outline-none focus:border-[#5A1D2F]"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-[#5A1D2F] hover:bg-[#35121E] text-white px-4 py-2.5 border border-[#DEB92D] cursor-pointer"
              aria-label="Ask Assistant"
            >
              <Send className="w-4 h-4 text-[#DEB92D]" />
            </button>
          </form>

          {/* Response */}
          {loading && (
            <div className="p-4 bg-white border border-[#E3DED7] text-center font-montserrat text-[#585858]">
              Querying verified INTIOSS slab inventory...
            </div>
          )}

          {answer && !loading && (
            <div className="space-y-3">
              <div className="bg-white border-l-2 border-[#DEB92D] p-4 border border-[#E3DED7] space-y-2">
                <p className="font-poppins text-xs text-[#252525] leading-relaxed">{answer}</p>
                {notice && (
                  <p className="text-[10px] font-poppins text-[#585858] pt-1 border-t border-[#E3DED7]">
                    {notice}
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                {recommendations.map((rec) => (
                  <div key={rec.stone.id} className="bg-white border border-[#E3DED7] p-3 flex gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={rec.stone.primaryImage}
                      alt={rec.stone.name}
                      className="w-20 h-20 object-cover border border-[#E3DED7] shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#5A1D2F] font-semibold block">
                        {rec.stone.subCategory || rec.stone.category} · {rec.stone.origin}
                      </span>
                      <h4 className="font-marcellus text-sm text-[#252525] truncate">
                        {rec.stone.name}
                      </h4>
                      <p className="text-[11px] font-poppins text-[#585858]">{rec.reason}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyStone(rec.stone.slug);
                            onClose();
                          }}
                          className="px-2.5 py-1 text-[10px] font-montserrat uppercase bg-[#5A1D2F] text-white border border-[#DEB92D] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Apply to My Space</span>
                          <ArrowRight className="w-2.5 h-2.5" />
                        </button>
                        <Link
                          href={`/products/${rec.stone.slug}`}
                          target="_blank"
                          className="px-2.5 py-1 text-[10px] font-montserrat uppercase border border-[#E3DED7] text-[#252525] inline-flex items-center gap-1"
                        >
                          <span>View Product</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            onEnquireStone(rec.stone.slug);
                            onClose();
                          }}
                          className="px-2.5 py-1 text-[10px] font-montserrat uppercase border border-[#E3DED7] text-[#5A1D2F] cursor-pointer"
                        >
                          Enquire
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
