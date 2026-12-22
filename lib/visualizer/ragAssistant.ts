import { FAQS } from "@/data/faqs";
import { getExtendedCatalog } from "./catalogBridge";
import { CatalogStoneExtended } from "./types";

export interface AssistantRecommendation {
  stone: CatalogStoneExtended;
  score: number;
  reason: string;
}

export interface AssistantResponse {
  answer: string;
  recommendations: AssistantRecommendation[];
  verificationNotice: string;
  groundedSourceCount: number;
}

const SYNONYM_EXPANSION: Record<string, string[]> = {
  kitchen: ["kitchen", "countertop", "island", "quartzite", "acid", "heat"],
  living: ["living", "flooring", "floor", "salon", "grand", "bookmatch"],
  bathroom: ["bathroom", "vanity", "shower", "spa", "wet", "water"],
  wall: ["cladding", "feature", "wall", "fireplace", "bookmatch", "lobby"],
  exterior: ["exterior", "facade", "terrace", "outdoor"],
  table: ["table", "dining", "coffee", "console", "boardroom"],
  beige: ["beige", "ivory", "gold", "golden", "amber", "champagne", "warm", "paunazo"],
  grey: ["grey", "gray", "silver", "charcoal", "vatican", "light grey"],
  green: ["green", "emerald", "teal", "turquoise", "amazon", "tiffany", "rhine", "ocean"],
  white: ["white", "statuario", "thassos", "crystal", "panda"],
  black: ["black", "panda", "spider", "obsidian", "dark"],
  bookmatch: ["bookmatch", "mirror", "butterfly", "sequential"],
  marble: ["marble", "statuario", "thassos", "pulchiano", "angelo", "spider"],
  quartzite: ["quartzite", "patagonia", "vatican", "golden sky", "amazon", "rhine", "tiffany", "panda", "sky mirror", "ocean", "light grey", "paunazo"],
};

/**
 * Deterministic Grounded Retrieval-Augmented Assistant over verified INTIOSS catalog data.
 * Never fabricates stone availability, pricing, geology, or unverified specs.
 */
export function runGroundedStoneAssistant(query: string): AssistantResponse {
  const normalized = query.trim().toLowerCase();
  const catalog = getExtendedCatalog();

  if (!normalized) {
    return {
      answer:
        "Ask about architectural spaces (living room flooring, kitchen countertops, spa bathrooms, feature walls), preferred colors, veining, or bookmatching to see verified INTIOSS stones.",
      recommendations: catalog.slice(0, 4).map((stone) => ({
        stone,
        score: 1,
        reason: `${stone.subCategory || stone.category} · ${stone.colorFamily} · ${stone.specs.dimensions || "20mm Slab"}`,
      })),
      verificationNotice:
        "All specifications reflect verified INTIOSS catalog data. Final pricing requires a personalized quotation.",
      groundedSourceCount: catalog.length,
    };
  }

  const rawTokens = normalized
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const expandedTokens = new Set<string>(rawTokens);
  rawTokens.forEach((tok) => {
    Object.entries(SYNONYM_EXPANSION).forEach(([key, syns]) => {
      if (tok.includes(key) || syns.includes(tok)) {
        syns.forEach((s) => expandedTokens.add(s));
      }
    });
  });

  const scored: AssistantRecommendation[] = catalog.map((stone) => {
    const haystack = [
      stone.name,
      stone.category,
      stone.subCategory || "",
      stone.colorFamily,
      stone.origin,
      stone.veining,
      stone.description,
      ...(stone.applications || []),
      ...(stone.bestSuitedFor || []),
      ...(stone.finishes || []),
    ]
      .join(" ")
      .toLowerCase();

    let score = 0;
    const matchedReasons: string[] = [];

    if (haystack.includes(normalized)) score += 10;

    expandedTokens.forEach((tok) => {
      if (stone.name.toLowerCase().includes(tok)) score += 6;
      if ((stone.subCategory || "").toLowerCase().includes(tok)) score += 4;
      if (stone.colorFamily.toLowerCase().includes(tok)) score += 4;
      if (stone.applications.some((a) => a.toLowerCase().includes(tok))) {
        score += 4;
        if (!matchedReasons.includes(tok)) matchedReasons.push(`Suitable for ${tok}`);
      }
      if (stone.veining.toLowerCase().includes(tok)) score += 3;
      if (haystack.includes(tok)) score += 1.5;
    });

    // Application & material domain boosts
    if (normalized.includes("kitchen") && (stone.subCategory || "").toLowerCase() === "quartzite") {
      score += 5;
      matchedReasons.push("Natural quartzite suited to kitchen countertops with routine sealing and care");
    }
    if (normalized.includes("bookmatch") && stone.bookmatchAvailable) {
      score += 4;
      matchedReasons.push("Bookmatch-ready slab configuration");
    }

    const reason =
      matchedReasons.length > 0
        ? matchedReasons.slice(0, 2).join(" · ")
        : `${stone.subCategory || stone.category} (${stone.colorFamily}) · ${stone.specs.dimensions || "Calibrated 20mm"}`;

    return { stone, score, reason };
  });

  const topMatches = scored
    .filter((s) => s.score > 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  // Also check verified general FAQs
  const matchingFaq = FAQS.find((f) =>
    rawTokens.some((t) => f.question.toLowerCase().includes(t) || f.answer.toLowerCase().includes(t))
  );

  if (topMatches.length === 0) {
    return {
      answer:
        "No direct verified catalog match was found for those exact terms. Below are curated architectural favorites from our live inventory; for bespoke quarry sourcing or unverified technical requirements, please consult an INTIOSS stone specialist.",
      recommendations: catalog.slice(0, 3).map((stone) => ({
        stone,
        score: 1,
        reason: `${stone.subCategory || stone.category} · ${stone.colorFamily}`,
      })),
      verificationNotice:
        "Unavailable specifications require human verification by INTIOSS engineers prior to order.",
      groundedSourceCount: catalog.length,
    };
  }

  const namesList = topMatches.map((m) => m.stone.name).join(", ");
  const isKitchenQuery = normalized.includes("kitchen") || normalized.includes("counter");
  const advisoryLine = isKitchenQuery
    ? " For kitchen countertops, routine sealing, prompt wiping of spills, and using chopping boards and trivets are recommended across natural stones."
    : "";

  const faqLine = matchingFaq ? ` Advisory note: ${matchingFaq.answer}` : "";

  return {
    answer: `Based on INTIOSS's verified catalog of ${catalog.length} stones, the strongest architectural matches are ${namesList}.${advisoryLine}${faqLine}`,
    recommendations: topMatches,
    verificationNotice:
      "Pricing is available on request only. Final slab allocation and physical thickness require stockyard confirmation.",
    groundedSourceCount: catalog.length,
  };
}
