import { StoneProduct } from "@/lib/types";
import { extractOriginLabel } from "@/lib/products/filterUtils";

export interface CollectionFaq {
  question: string;
  answer: string;
}

export interface CuratedCollection {
  slug: string;
  title: string;
  h1: string;
  eyebrow: string;
  seoTitle: string;
  seoDescription: string;
  intro: string;
  keywords: string[];
  catalogFilterUrl: string;
  relatedSlugs: string[];
  faqs: CollectionFaq[];
  filter: (product: StoneProduct) => boolean;
}

export const CURATED_COLLECTIONS: CuratedCollection[] = [
  {
    slug: "italian-marble",
    title: "Italian Marble",
    h1: "Italian Marble Slabs for Architectural Interiors",
    eyebrow: "Natural Stones · Italy",
    seoTitle: "Italian Marble Slabs in India & Export",
    seoDescription:
      "Explore curated Italian marble slabs sourced from Carrara and Tuscany, including Statuario, Golden Statuario, and Montano Pulchiano. Private viewings in Mumbai and Silvassa.",
    intro:
      "Our Italian marble selection brings together white, gold-veined, and multi-tone lots quarried in Carrara, Tuscany, and Northern Italy. Each lot is photographed as a full slab and may be supplied in consecutive bookmatched pairs where available.",
    keywords: [
      "Italian marble slabs India",
      "Italian marble Mumbai",
      "Carrara Statuario marble slabs",
      "imported Italian marble",
      "bookmatch Italian marble",
    ],
    catalogFilterUrl: "/products?subCategory=Marble&origin=Italy",
    relatedSlugs: ["imported-marble", "statuario-marble", "exotic-quartzite"],
    faqs: [
      {
        question: "Where are INTIOSS Italian marble lots sourced from?",
        answer:
          "Our Italian marble lots list their verified regional origins, including Carrara, Tuscany, and Northern Italy, directly on each individual product specification page.",
      },
      {
        question: "Can Italian marble slabs be viewed in person before selection?",
        answer:
          "Yes. Private slab viewings are arranged by appointment at the Quality Marble Stockyard in Vile Parle (East), Mumbai, and factory visits are available by appointment in Silvassa.",
      },
      {
        question: "Are consecutive bookmatched pairs available?",
        answer:
          "Consecutive slabs from the same block are often available in matched pairs, subject to lot availability. You can preview mirrored 2-slab and 4-slab layouts online in our Book Match Studio.",
      },
    ],
    filter: (p) =>
      (p.subCategory || "").toLowerCase() === "marble" &&
      extractOriginLabel(p.origin) === "Italy",
  },
  {
    slug: "imported-marble",
    title: "Imported Marble",
    h1: "Imported Marble Slabs Collection",
    eyebrow: "Natural Stones · Marble",
    seoTitle: "Imported Marble Slabs — White, Beige & Grey Lots",
    seoDescription:
      "Browse imported marble slabs across white, beige, grey, and multi-tone palettes from Italy, Turkey, and Greece. Full-slab dimensions, thickness details, and Book Match previews.",
    intro:
      "Discover our complete marble archive spanning crisp white Greek and Italian classics, warm Turkish beige lots, and architectural grey marble. Compare slab sizes, thicknesses, finishes, and mirrored bookmatch patterns lot by lot.",
    keywords: [
      "imported marble slabs India",
      "luxury marble slabs Mumbai",
      "white beige grey marble slabs",
      "architectural marble collection",
      "bookmatch marble slabs",
    ],
    catalogFilterUrl: "/products?subCategory=Marble",
    relatedSlugs: ["italian-marble", "alaska-beige-marble", "statuario-marble"],
    faqs: [
      {
        question: "What thicknesses are available in the marble collection?",
        answer:
          "Individual marble lots are catalogued in their actual supplied thickness—typically 16mm, 18mm, or 20mm—noted clearly on each lot page and in the specification table below.",
      },
      {
        question: "How does INTIOSS help architects match veining across rooms?",
        answer:
          "Every marble lot is kept separate by lot number so architects can compare exact photographs, slab dimensions, and 2-slab or 4-slab mirrored layouts in our Book Match Studio before confirming an order.",
      },
      {
        question: "Are finishes other than polished available?",
        answer:
          "Most marble lots are supplied polished, and alternative finishes such as honed or leathered can be discussed with our team on request before ordering.",
      },
    ],
    filter: (p) => (p.subCategory || "").toLowerCase() === "marble",
  },
  {
    slug: "exotic-quartzite",
    title: "Exotic Quartzite",
    h1: "Exotic Quartzite Slabs for Interiors & Surfaces",
    eyebrow: "Natural Stones · Quartzite",
    seoTitle: "Exotic Quartzite Slabs — Brazilian & Architectural Lots",
    seoDescription:
      "Explore natural exotic quartzite slabs including Patagonia, Blue Azul, Artic Quartz, and Super White lots. Full-slab photography, dimensions, and Book Match previews from INTIOSS.",
    intro:
      "Natural quartzite brings expressive mineral veining across emerald greens, glacial blues, warm ambers, and dramatic multi-tone palettes. Browse each lot individually to review dimensions, thickness, origin where disclosed, and bookmatching options.",
    keywords: [
      "exotic quartzite slabs India",
      "Brazilian quartzite Mumbai",
      "quartzite countertop slabs",
      "Patagonia quartzite slab",
      "Blue Azul quartzite",
    ],
    catalogFilterUrl: "/products?subCategory=Quartzite",
    relatedSlugs: ["imported-marble", "italian-marble", "travertine"],
    faqs: [
      {
        question: "Where can natural quartzite slabs be used?",
        answer:
          "Depending on the specific lot and finish, quartzite slabs are commonly specified for feature walls, kitchen islands and countertops, dining tables, flooring, and bathroom vanities.",
      },
      {
        question: "Can I preview quartzite bookmatching before ordering?",
        answer:
          "Yes. Every quartzite lot in our collection can be opened directly in the interactive Book Match Studio to view 2-slab and 4-slab mirrored layouts and export a dry-lay PNG.",
      },
    ],
    filter: (p) => {
      const sub = (p.subCategory || "").toLowerCase();
      return sub === "quartzite" || sub === "quartzine";
    },
  },
  {
    slug: "travertine",
    title: "Travertine",
    h1: "Natural Travertine Slabs for Calm Architectural Spaces",
    eyebrow: "Natural Stones · Travertine",
    seoTitle: "Natural Travertine Slabs in India",
    seoDescription:
      "Curated natural travertine slabs suited for calm interior flooring, wall cladding, bathrooms, and dining tables. View full slabs and arrange a private appointment.",
    intro:
      "Prized for its linear sedimentary bands and understated earthy warmth, natural travertine complements minimalist residences, boutique hospitality suites, and serene spa bathrooms.",
    keywords: [
      "travertine slabs India",
      "white travertine marble Mumbai",
      "travertine wall cladding",
      "travertine dining table slab",
    ],
    catalogFilterUrl: "/products?subCategory=Travertine",
    relatedSlugs: ["imported-marble", "exotic-quartzite", "italian-marble"],
    faqs: [
      {
        question: "How is travertine typically styled in contemporary interiors?",
        answer:
          "Architects frequently specify travertine for serene wall cladding, dining table tops, bathroom surfaces, and understated interior flooring where soft horizontal texture is preferred over dramatic contrast.",
      },
      {
        question: "Can I request honed or filled finishes on travertine?",
        answer:
          "Finish preferences can be discussed with our curatorial team prior to ordering, subject to lot characteristics and processing requirements.",
      },
    ],
    filter: (p) => (p.subCategory || "").toLowerCase() === "travertine",
  },
  {
    slug: "statuario-marble",
    title: "Statuario Marble",
    h1: "Statuario & Golden Statuario Marble Slabs",
    eyebrow: "Curated Selection · Statuario",
    seoTitle: "Statuario & Golden Statuario Marble Slabs",
    seoDescription:
      "Compare every Statuario and Golden Statuario Italian marble lot curated by INTIOSS Luxury Surfaces. Review exact slab photos, vein patterns, dimensions, and Book Match layouts.",
    intro:
      "Statuario is defined by luminous white backgrounds crossed by sculptural grey or warm golden veining. Each lot in our archive—including classic Statuario, Golden Statuario, and numbered Carrara lots—is documented individually so you can select by exact visual character.",
    keywords: [
      "Statuario marble slabs India",
      "Golden Statuario marble Mumbai",
      "Statuario bookmatch marble",
      "Carrara Statuario lots",
    ],
    catalogFilterUrl: "/products?subCategory=Marble&q=Statuario",
    relatedSlugs: ["italian-marble", "imported-marble", "alaska-beige-marble"],
    faqs: [
      {
        question: "Why are multiple Statuario lots listed separately?",
        answer:
          "Because natural marble varies in vein width, movement, and background tone from block to block, each numbered lot is published separately with its own slab photography and dimensions.",
      },
      {
        question: "Can Statuario slabs be previewed as a bookmatched feature wall?",
        answer:
          "Yes. Open any Statuario lot in our Book Match Studio to test 2-slab and 4-slab butterfly and diamond configurations before visiting our Mumbai stockyard.",
      },
    ],
    filter: (p) => /statuario/i.test(p.name),
  },
  {
    slug: "alaska-beige-marble",
    title: "Alaska Beige Marble",
    h1: "Alaska Beige Marble Lots (Individual Lot Archive)",
    eyebrow: "Curated Selection · Turkey",
    seoTitle: "Alaska Beige Marble Slabs — Individual Lots",
    seoDescription:
      "Inspect every individual Alaska Beige Turkish marble lot curated by INTIOSS, each with its own lot number, slab dimensions, 16mm thickness, photography, and Book Match preview.",
    intro:
      "Warm neutral palettes define our Alaska Beige marble series from Turkey. Every numbered lot is listed separately so architects, builders, and homeowners can evaluate exact slab shading, vein flow, and dimensions before scheduling a viewing.",
    keywords: [
      "Alaska Beige marble India",
      "Turkish beige marble slabs",
      "Alaska Beige marble lot numbers",
      "beige marble flooring slabs",
    ],
    catalogFilterUrl: "/products?q=Alaska%20Beige",
    relatedSlugs: ["imported-marble", "italian-marble", "statuario-marble"],
    faqs: [
      {
        question: "Why does INTIOSS keep every Alaska Beige lot separate?",
        answer:
          "Maintaining individual pages for each lot number ensures buyers can inspect the exact slab photograph, dimensions, and thickness of the specific bundle they intend to specify.",
      },
      {
        question: "What thickness are the Alaska Beige lots supplied in?",
        answer:
          "Check the specification table below or each individual lot page for exact slab dimensions and thickness details (commonly 16mm across this series).",
      },
    ],
    filter: (p) => /alaska beige/i.test(p.name),
  },
  {
    slug: "semi-precious-stone-slabs",
    title: "Semi-Precious Stone Slabs",
    h1: "Semi-Precious Stone Slabs Manufacturer & Curator",
    eyebrow: "Semi-Precious Stones · Order Basis",
    seoTitle: "Semi-Precious Stone Slabs India & Export",
    seoDescription:
      "Discover 45 curated semi-precious stone slabs—Agate, Amethyst, Crystal, Jasper, Tiger Eye, Malachite, Lapis Lazuli, Mother of Pearl, and Petrified Wood—crafted to order in India.",
    intro:
      "Crafted on an order basis for bespoke residences, hospitality lounges, yachts, and architectural interiors in India and worldwide, our semi-precious stone collection spans seven gemstone families—including 8 translucent options with interactive Light ON / OFF previews.",
    keywords: [
      "semi precious stone slabs India",
      "semi precious stone slabs manufacturer",
      "gemstone slabs exporter India",
      "luxury semi precious surfaces",
      "backlit gemstone slabs",
    ],
    catalogFilterUrl: "/products?category=Semi-Precious%20Stones",
    relatedSlugs: [
      "backlit-stone-slabs",
      "agate-slabs",
      "amethyst-crystal-slabs",
      "gemstone-slabs",
    ],
    faqs: [
      {
        question: "How are INTIOSS semi-precious stone slabs ordered?",
        answer:
          "All semi-precious stone slabs are crafted to order (order basis) in custom dimensions tailored to your project drawings, furniture piece, or feature wall elevation.",
      },
      {
        question: "Where can I view semi-precious stone slabs in person?",
        answer:
          "INTIOSS arranges private viewings exclusively for semi-precious stone surfaces in Kishangarh, Rajasthan, by prior appointment. Exact location details are shared once your appointment is confirmed.",
      },
      {
        question: "Are all semi-precious stone slabs backlit?",
        answer:
          "No. Select translucent varieties (such as Agate, Amethyst, and Crystal selections marked Backlit Ready) support backlighting, while opaque stones such as Malachite, Tiger Eye, Jasper, and Petrified Wood are viewed under natural or ambient lighting.",
      },
    ],
    filter: (p) => p.category === "Semi-Precious Stones",
  },
  {
    slug: "backlit-stone-slabs",
    title: "Backlit Stone Slabs",
    h1: "Translucent Backlit Semi-Precious Stone Slabs",
    eyebrow: "Light ON / OFF Collection",
    seoTitle: "Backlit Semi-Precious Stone Slabs — Light ON/OFF",
    seoDescription:
      "Compare translucent backlit semi-precious stone slabs with interactive Light ON / OFF previews—including Amethyst, Ruby Agate, Earth Agate, Emerald, and Crystal slabs.",
    intro:
      "Translucent crystalline stones transform under architectural LED backlighting—shifting from rich mineral surfaces in daylight to luminous focal features after dusk. Open any product below to toggle between Light OFF and Light ON slab photography.",
    keywords: [
      "backlit semi precious stone slabs",
      "translucent gemstone wall panels",
      "backlit agate slabs",
      "backlit amethyst slab",
      "illuminated bar counter stone",
    ],
    catalogFilterUrl: "/products?backlit=true",
    relatedSlugs: ["semi-precious-stone-slabs", "agate-slabs", "amethyst-crystal-slabs"],
    faqs: [
      {
        question: "Which INTIOSS stones include interactive Light ON / OFF previews?",
        answer:
          "Our Backlit Ready collection currently includes 8 semi-precious stones featuring dedicated Light OFF and Light ON photography on every product page and inside the Book Match Studio.",
      },
      {
        question: "Where are backlit semi-precious slabs commonly used?",
        answer:
          "Architects specify backlit slabs for feature walls, reception desks, bar counters, vanity backdrops, and bespoke accent panels where integrated lighting can be accessed and maintained.",
      },
    ],
    filter: (p) => Boolean(p.backlight?.enabled),
  },
  {
    slug: "agate-slabs",
    title: "Agate Slabs",
    h1: "Natural Agate Semi-Precious Stone Slabs",
    eyebrow: "Semi-Precious Stones · Agate",
    seoTitle: "Agate Stone Slabs — Backlit & Natural Lots",
    seoDescription:
      "Explore natural Agate semi-precious stone slabs crafted to order, including Earth Agate, Ruby Agate, and Natural Black Agate with Light ON / OFF backlit previews.",
    intro:
      "Characterized by concentric geological banding and crystalline translucency on select varieties, Agate slabs bring sculptural depth to feature walls, bar fronts, powder rooms, and custom furniture.",
    keywords: [
      "agate stone slabs India",
      "backlit agate slabs",
      "black agate slab",
      "ruby agate slab",
      "agate slab manufacturer",
    ],
    catalogFilterUrl: "/products?category=Semi-Precious%20Stones&subCategory=Agate",
    relatedSlugs: ["backlit-stone-slabs", "semi-precious-stone-slabs", "jasper-slabs"],
    faqs: [
      {
        question: "Are Agate slabs made to custom dimensions?",
        answer:
          "Yes. All Agate slabs in our semi-precious collection are produced on an order basis to suit architectural wall panels, bar counters, or table tops.",
      },
      {
        question: "Which Agate slabs support backlighting?",
        answer:
          "Varieties marked Backlit Ready in the specification table below include verified Light OFF and Light ON slab photography.",
      },
    ],
    filter: (p) => (p.subCategory || "").toLowerCase() === "agate",
  },
  {
    slug: "amethyst-crystal-slabs",
    title: "Amethyst & Crystal Slabs",
    h1: "Amethyst & Natural Crystal Semi-Precious Slabs",
    eyebrow: "Semi-Precious Stones · Crystal",
    seoTitle: "Amethyst & Crystal Semi-Precious Stone Slabs",
    seoDescription:
      "Browse Amethyst, African Rose, Crystal, and Emerald semi-precious stone slabs crafted to order, featuring interactive Light ON / OFF backlit photography.",
    intro:
      "Luminous crystalline formations lend dramatic clarity and depth to luxury interiors. Explore our curated crystal family alongside violet Amethyst slabs—several offering interactive Light ON / OFF backlit visualization.",
    keywords: [
      "amethyst stone slabs India",
      "backlit amethyst slab",
      "natural crystal stone slabs",
      "rose crystal backlit slab",
      "emerald backlit slab",
    ],
    catalogFilterUrl: "/products?category=Semi-Precious%20Stones&subCategory=Crystal",
    relatedSlugs: ["backlit-stone-slabs", "semi-precious-stone-slabs", "gemstone-slabs"],
    faqs: [
      {
        question: "Are Amethyst and crystal slabs suitable for backlit feature walls?",
        answer:
          "Select translucent varieties—marked Backlit Ready below—are well suited for architectural backlighting. Use the Light ON / OFF toggle on each product page to compare illuminated and unlit tones.",
      },
      {
        question: "Are sizes fixed or custom?",
        answer:
          "Semi-precious crystal and Amethyst surfaces are prepared on an order basis to align with your architectural drawings and lighting layout.",
      },
    ],
    filter: (p) =>
      (p.subCategory || "").toLowerCase() === "crystal" || p.slug === "amethyst",
  },
  {
    slug: "gemstone-slabs",
    title: "Gemstone Slabs",
    h1: "Rare Semi-Precious Gemstone Slabs",
    eyebrow: "Semi-Precious Stones · Gemstones",
    seoTitle: "Gemstone Slabs — Lapis, Malachite, Amethyst & More",
    seoDescription:
      "Explore semi-precious gemstone slabs including Lapis Lazuli, Malachite, Amethyst, Obsidian, and Labradorite crafted to order for bespoke interiors and export.",
    intro:
      "Our gemstone slab portfolio gathers richly colored mineral specimens—deep royal blues, verdant malachite bands, violet amethyst clusters, and obsidian accents—hand-assembled on an order basis for statement architectural surfaces.",
    keywords: [
      "gemstone slabs India",
      "lapis lazuli slab",
      "malachite stone slab",
      "luxury gemstone surfaces",
      "semi precious gemstone exporter",
    ],
    catalogFilterUrl: "/products?category=Semi-Precious%20Stones&subCategory=Gemstones",
    relatedSlugs: ["semi-precious-stone-slabs", "agate-slabs", "tiger-eye-slabs"],
    faqs: [
      {
        question: "Can gemstone slabs be used for tabletops and powder rooms?",
        answer:
          "Yes. Bespoke dining tables, side consoles, vanity tops, and interior feature walls are common applications for gemstone slabs, produced to custom project dimensions.",
      },
      {
        question: "How does INTIOSS handle color consistency across slabs?",
        answer:
          "Every slab is made from natural mineral pieces, so tone, crystalline pattern, and veining vary organically from piece to piece. Reviewing photos and confirming layouts before fabrication is recommended.",
      },
    ],
    filter: (p) => (p.subCategory || "").toLowerCase() === "gemstones",
  },
  {
    slug: "jasper-slabs",
    title: "Jasper Slabs",
    h1: "Natural Jasper Semi-Precious Stone Slabs",
    eyebrow: "Semi-Precious Stones · Jasper",
    seoTitle: "Jasper Semi-Precious Stone Slabs",
    seoDescription:
      "Explore earthy natural Jasper semi-precious stone slabs curated on an order basis for luxury wall cladding, tabletops, and architectural interiors.",
    intro:
      "Warm desert ochres, terracotta reds, and painterly mineral patterns define our Jasper collection—ideal for organic luxury interiors, executive studies, and bespoke hospitality furniture.",
    keywords: [
      "jasper stone slabs India",
      "desert jasper slab",
      "semi precious jasper countertop",
      "earthy gemstone slabs",
    ],
    catalogFilterUrl: "/products?category=Semi-Precious%20Stones&subCategory=Jasper",
    relatedSlugs: [
      "semi-precious-stone-slabs",
      "tiger-eye-slabs",
      "petrified-wood-mother-of-pearl",
    ],
    faqs: [
      {
        question: "Are Jasper slabs translucent or opaque?",
        answer:
          "The Jasper slabs in our catalog are opaque natural mineral surfaces appreciated for their rich surface color and patterning under ambient or directional lighting.",
      },
    ],
    filter: (p) => (p.subCategory || "").toLowerCase() === "jasper",
  },
  {
    slug: "tiger-eye-slabs",
    title: "Tiger Eye Slabs",
    h1: "Tiger Eye Semi-Precious Stone Slabs",
    eyebrow: "Semi-Precious Stones · Tiger Eye",
    seoTitle: "Tiger Eye Semi-Precious Stone Slabs",
    seoDescription:
      "Discover Golden, Blue, and multi-tone Tiger Eye semi-precious stone slabs crafted to order for bespoke feature walls, consoles, and architectural accents.",
    intro:
      "Recognized for its natural linear chatoyancy and warm metallic luster, Tiger Eye brings distinctive texture to lounges, private bars, dining tables, and boutique commercial interiors.",
    keywords: [
      "tiger eye stone slab India",
      "golden tiger eye slab",
      "blue tiger eye stone surface",
      "tiger eye table top",
    ],
    catalogFilterUrl: "/products?category=Semi-Precious%20Stones&subCategory=Tiger%20Eye",
    relatedSlugs: ["semi-precious-stone-slabs", "gemstone-slabs", "jasper-slabs"],
    faqs: [
      {
        question: "What applications suit Tiger Eye slabs best?",
        answer:
          "Tiger Eye is frequently specified for interior feature walls, bar fronts, powder room vanities, and bespoke table tops crafted on an order basis.",
      },
    ],
    filter: (p) => (p.subCategory || "").toLowerCase() === "tiger eye",
  },
  {
    slug: "petrified-wood-mother-of-pearl",
    title: "Petrified Wood & Mother of Pearl",
    h1: "Petrified Wood & Mother of Pearl Slabs",
    eyebrow: "Semi-Precious Stones · Organic Heritage",
    seoTitle: "Petrified Wood & Mother of Pearl Slabs",
    seoDescription:
      "Curated Petrified Wood and Mother of Pearl luxury surfaces crafted on an order basis for bespoke dining tables, wall accents, and architectural interiors.",
    intro:
      "Combining ancient fossilized timber cross-sections with luminous iridescent shell surfaces, this specialty collection adds unmistakable tactile provenance to bespoke furniture and feature walls.",
    keywords: [
      "petrified wood slabs India",
      "mother of pearl slabs India",
      "petrified wood table top",
      "MOP luxury surface slab",
    ],
    catalogFilterUrl: "/products?category=Semi-Precious%20Stones",
    relatedSlugs: ["semi-precious-stone-slabs", "gemstone-slabs", "agate-slabs"],
    faqs: [
      {
        question: "How are Petrified Wood and Mother of Pearl slabs supplied?",
        answer:
          "Both materials are supplied strictly on an order basis in custom shapes and dimensions suited to table tops, wall cladding, and specialty interior pieces.",
      },
    ],
    filter: (p) => {
      const sub = (p.subCategory || "").toLowerCase();
      return sub === "petrified wood" || sub === "mother of pearl";
    },
  },
];

export function getCollectionBySlug(slug: string): CuratedCollection | undefined {
  return CURATED_COLLECTIONS.find((c) => c.slug === slug);
}

export function getCollectionProducts(
  collection: CuratedCollection,
  products: StoneProduct[]
): StoneProduct[] {
  return products.filter(collection.filter);
}
