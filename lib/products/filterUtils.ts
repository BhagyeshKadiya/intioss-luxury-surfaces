import Fuse, { FuseOptionKey } from "fuse.js";
import { StoneProduct } from "@/lib/types";
import { FilterState } from "@/components/products/ProductFilters";

export const BACKLIT_READY_LABEL = "Backlit Ready";

const COLOR_SYNONYMS: Record<string, string[]> = {
  "gold-yellow": ["gold-yellow", "gold", "yellow", "golden", "amber"],
  gold: ["gold-yellow", "gold", "yellow", "golden", "amber"],
  orange: ["orange", "amber", "terracotta", "peach", "rust", "burnt sienna"],
  multi: ["multi", "multi color", "multicolor", "multicolour", "multi-color"],
  "multi color": ["multi", "multi color", "multicolor", "multicolour", "multi-color"],
  multicolor: ["multi", "multi color", "multicolor", "multicolour", "multi-color"],
  multicolour: ["multi", "multi color", "multicolor", "multicolour", "multi-color"],
  ivory: ["ivory", "cream", "off-white"],
  charcoal: ["charcoal", "dark grey", "dark gray"],
  grey: ["grey", "gray", "silver"],
  gray: ["grey", "gray", "silver"],
};

const SEARCH_SYNONYM_GROUPS: string[][] = [
  ["grey", "gray", "silver"],
  ["gold", "golden", "yellow", "gold-yellow", "amber"],
  ["multi", "multicolor", "multicolour", "multi-color"],
  ["ivory", "cream", "off-white", "offwhite"],
  ["arctic", "artic"],
  ["quartzite", "quartzine"],
  ["backlit", "backlight", "translucent", "illuminated"],
  ["countertop", "countertops", "worktop", "worktops", "counter"],
  ["bathroom", "bath", "vanity"],
  ["flooring", "floor", "floors"],
  ["cladding", "wall", "facade"],
  ["tabletop", "table", "dining"],
  ["bookmatch", "bookmatched", "book-match", "book-matched"],
  ["semiprecious", "semi-precious"],
  ["paunazo", "paonazzo"],
  ["italy", "italian"],
  ["turkey", "turkish"],
  ["brazil", "brazilian"],
  ["greece", "greek"],
  ["india", "indian"],
  ["spain", "spanish"],
  ["china", "chinese"],
  ["vietnam", "vietnamese"],
  ["iran", "iranian", "persian"],
];

const SEARCH_SYNONYM_MAP: Map<string, string[]> = (() => {
  const map = new Map<string, string[]>();
  for (const group of SEARCH_SYNONYM_GROUPS) {
    for (const term of group) {
      map.set(term, group);
    }
  }
  return map;
})();

const SEARCH_STOP_WORDS = new Set(["for", "in", "the", "of", "a", "an", "with", "and"]);

export const KNOWN_ORIGIN_COUNTRIES = [
  "Italy",
  "Brazil",
  "Turkey",
  "Greece",
  "India",
  "Spain",
  "Portugal",
  "Iran",
  "China",
  "Vietnam",
  "Egypt",
  "Oman",
  "Madagascar",
  "Namibia",
  "Norway",
  "South Africa",
  "Mexico",
  "Pakistan",
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compactText(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalizeUnits(s: string): string {
  return s.replace(/(\d+)\s+mm\b/gi, "$1mm");
}

function normalizeThickness(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, "");
}

function hasWholeWord(text: string, term: string): boolean {
  if (!term) return false;
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}([^a-z0-9]|$)`, "i").test(text);
}

/**
 * Exclude placeholder origin strings like "Exotic Quarry" from user-facing filters and search.
 */
export function isDisplayableOrigin(origin?: string): boolean {
  return Boolean(origin && origin.trim().length > 0 && !/exotic quarry/i.test(origin));
}

/**
 * Normalize raw quarry strings into clean country/origin facet labels.
 */
export function extractOriginLabel(rawOrigin?: string): string {
  if (!isDisplayableOrigin(rawOrigin)) return "";
  const trimmed = rawOrigin!.trim();
  const lower = trimmed.toLowerCase();

  if (lower.includes("apuan alps")) {
    return "Italy";
  }

  for (const country of KNOWN_ORIGIN_COUNTRIES) {
    if (lower.includes(country.toLowerCase())) {
      return country;
    }
  }

  const parts = trimmed.split(",");
  if (parts.length > 1) {
    return parts[parts.length - 1].trim();
  }
  return trimmed;
}

/**
 * Accurate color matching against product.colorFamily (with synonyms)
 * and exact whole-word color in product.name — never loose description substring matching.
 */
export function matchesColorFilter(product: StoneProduct, colorFilter: string): boolean {
  const query = colorFilter.trim().toLowerCase();
  if (!query) return true;

  const prodColor = (product.colorFamily || "").trim().toLowerCase();
  const synonyms = COLOR_SYNONYMS[query] || [query];

  if (
    synonyms.some(
      (syn) => prodColor === syn || prodColor.includes(syn) || (prodColor && syn.includes(prodColor))
    )
  ) {
    return true;
  }

  const prodName = product.name.toLowerCase();
  return synonyms.some((syn) => new RegExp(`\\b${escapeRegExp(syn)}\\b`, "i").test(prodName));
}

export function matchesCategoryFilter(product: StoneProduct, category: string): boolean {
  return product.category === category || product.subCategory === category;
}

export function matchesSubCategoryFilter(product: StoneProduct, sub: string): boolean {
  const s = sub.toLowerCase().replace(/[\s-]/g, "");
  const prodSub = (product.subCategory || "").toLowerCase().replace(/[\s-]/g, "");
  if (!s) return true;
  if (prodSub.length > 0) {
    return prodSub === s;
  }
  const prodName = product.name.toLowerCase().replace(/[\s-]/g, "");
  return prodName.includes(s);
}

export function matchesApplicationFilter(product: StoneProduct, filterApp: string): boolean {
  const q = filterApp.trim().toLowerCase();
  if (!q) return true;

  return product.applications.some((a) => {
    const al = a.trim().toLowerCase();
    if (al === q) return true;

    // Prevent "Flooring" from cross-matching "Exterior Flooring"
    if (q === "flooring") {
      return al.includes("flooring") && !al.includes("exterior");
    }
    if (q === "exterior flooring") {
      return al.includes("exterior flooring");
    }

    // Prevent interior and exterior wall cladding from cross-matching each other
    if (q === "wall cladding — interior" || q === "wall cladding - interior") {
      return (
        (al.includes("wall cladding") && !al.includes("exterior")) ||
        al.includes("interior wall")
      );
    }
    if (q === "wall cladding — exterior" || q === "wall cladding - exterior") {
      return (
        (al.includes("wall cladding") && al.includes("exterior")) ||
        al.includes("exterior wall")
      );
    }

    return al.includes(q) || q.includes(al);
  });
}

export function matchesOriginFilter(product: StoneProduct, originFilter: string): boolean {
  if (!isDisplayableOrigin(product.origin)) return false;
  const q = originFilter.trim().toLowerCase();
  if (!q) return true;
  const label = extractOriginLabel(product.origin).toLowerCase();
  return label === q || product.origin.toLowerCase().includes(q);
}

export function matchesFinishFilter(product: StoneProduct, finishFilter: string): boolean {
  const q = finishFilter.trim().toLowerCase();
  return product.finishes.some((f) => f.trim().toLowerCase() === q);
}

export function matchesThicknessFilter(product: StoneProduct, thicknessFilter: string): boolean {
  const q = normalizeThickness(thicknessFilter);
  if (!q) return true;
  return (product.thicknesses || []).some((t) => normalizeThickness(t) === q);
}

export function matchesVeiningFilter(product: StoneProduct, veiningFilter: string): boolean {
  return (product.veining || "").trim().toLowerCase() === veiningFilter.trim().toLowerCase();
}

export function matchesAvailabilityFilter(
  product: StoneProduct,
  availabilityFilter: string
): boolean {
  const q = availabilityFilter.trim().toLowerCase();
  if (!q) return true;
  if (q === BACKLIT_READY_LABEL.toLowerCase()) {
    return Boolean(product.backlight?.enabled);
  }
  return (product.availability || "").trim().toLowerCase() === q;
}

interface IndexedProduct {
  product: StoneProduct;
  index: number;
  name: string;
  compactName: string;
  slug: string;
  id: string;
  structuredPrimary: string; // subCategory, category, colorFamily, colorDisplay
  structuredMeta: string; // origin, thicknesses, finishes, veining, backlight, dimensions
  applicationsText: string; // applications, bestSuitedFor
  description: string;
  allText: string;
  compactAll: string;
}

const INDEX_CACHE = new WeakMap<StoneProduct[], IndexedProduct[]>();

function getIndexedProducts(products: StoneProduct[]): IndexedProduct[] {
  const cached = INDEX_CACHE.get(products);
  if (cached) return cached;

  const built: IndexedProduct[] = products.map((product, index) => {
    const name = normalizeUnits(product.name.toLowerCase());
    const slug = product.slug.toLowerCase();
    const id = product.id.toLowerCase();
    const displayOrigin = isDisplayableOrigin(product.origin)
      ? `${extractOriginLabel(product.origin)} ${product.origin}`
      : "";
    const thicknessesText = (product.thicknesses || [])
      .flatMap((t) => [t, normalizeThickness(t)])
      .join(" ");
    const backlightText = product.backlight?.enabled
      ? "backlit backlight translucent light on illuminated"
      : "";
    const colorDisplay = (product.colorDisplay || "").toLowerCase();
    const bestSuitedFor = (product.bestSuitedFor || []).join(" ").toLowerCase();

    const structuredPrimary = normalizeUnits(
      [product.subCategory || "", product.category, product.colorFamily, colorDisplay]
        .join(" ")
        .toLowerCase()
    );
    const structuredMeta = normalizeUnits(
      [
        displayOrigin,
        thicknessesText,
        product.specs?.dimensions || "",
        (product.finishes || []).join(" "),
        product.veining || "",
        backlightText,
      ]
        .join(" ")
        .toLowerCase()
    );
    const applicationsText = normalizeUnits(
      [(product.applications || []).join(" "), bestSuitedFor].join(" ").toLowerCase()
    );
    const description = normalizeUnits((product.description || "").toLowerCase());

    const allText = `${name} ${slug} ${id} ${structuredPrimary} ${structuredMeta} ${applicationsText} ${description}`;
    return {
      product,
      index,
      name,
      compactName: compactText(`${product.name} ${product.slug} ${product.id}`),
      slug,
      id,
      structuredPrimary,
      structuredMeta,
      applicationsText,
      description,
      allText,
      compactAll: compactText(`${product.name} ${product.slug} ${product.id} ${thicknessesText}`),
    };
  });

  INDEX_CACHE.set(products, built);
  return built;
}

function getTokenVariants(token: string): string[] {
  const variants = new Set<string>([token]);
  const group = SEARCH_SYNONYM_MAP.get(token);
  if (group) {
    for (const syn of group) {
      variants.add(syn);
    }
  }
  return Array.from(variants);
}

function tokenizeQuery(rawQuery: string): string[] {
  const normalized = normalizeUnits(rawQuery.trim().toLowerCase());
  if (!normalized) return [];

  const rawTokens = normalized
    .split(/[\s/,|&]+/)
    .map((t) => t.replace(/^[^a-z0-9-]+|[^a-z0-9-]+$/g, ""))
    .filter(Boolean);

  if (rawTokens.length <= 1) return rawTokens;
  const meaningful = rawTokens.filter((t) => !SEARCH_STOP_WORDS.has(t));
  return meaningful.length > 0 ? meaningful : rawTokens;
}

const WORD_PREFIX_REGEX_CACHE = new Map<string, RegExp>();

function getWordPrefixRegex(term: string): RegExp {
  let re = WORD_PREFIX_REGEX_CACHE.get(term);
  if (!re) {
    re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(term)}`);
    WORD_PREFIX_REGEX_CACHE.set(term, re);
  }
  return re;
}

function tokenMatchesText(text: string, variant: string): boolean {
  if (!variant || !text) return false;
  if (/\d/.test(variant)) {
    return text.includes(variant);
  }
  if (getWordPrefixRegex(variant).test(text)) return true;
  if (variant.includes("-")) {
    return getWordPrefixRegex(variant.replace(/-/g, " ")).test(text);
  }
  return false;
}

const CATALOG_FUSE_KEYS: FuseOptionKey<StoneProduct>[] = [
  { name: "name", weight: 2.5 },
  { name: "slug", weight: 2.0 },
  { name: "subCategory", weight: 1.6 },
  { name: "colorFamily", weight: 1.4 },
  { name: "colorDisplay", weight: 1.3 },
  {
    name: "origin",
    weight: 1.2,
    getFn: (product: StoneProduct) =>
      isDisplayableOrigin(product.origin)
        ? `${extractOriginLabel(product.origin)} ${product.origin}`
        : "",
  },
  { name: "applications", weight: 1.2 },
  { name: "bestSuitedFor", weight: 1.0 },
  { name: "thicknesses", weight: 1.0 },
  { name: "finishes", weight: 1.0 },
  { name: "veining", weight: 1.0 },
  { name: "category", weight: 1.0 },
  { name: "description", weight: 0.4 },
];

/**
 * Shared Fuse.js builder configured for typo-tolerant catalog fallback search.
 */
export function createCatalogFuse(products: StoneProduct[]): Fuse<StoneProduct> {
  return new Fuse(products, {
    keys: CATALOG_FUSE_KEYS,
    ignoreLocation: true,
    threshold: 0.32,
    minMatchCharLength: 2,
  });
}

export function searchCatalogProducts(
  products: StoneProduct[],
  rawQuery: string,
  fuseInstance?: Fuse<StoneProduct>
): StoneProduct[] {
  const normalizedQuery = normalizeUnits(rawQuery.trim().toLowerCase());
  if (!normalizedQuery) return products;

  const compactQuery = compactText(normalizedQuery);
  const tokens = tokenizeQuery(normalizedQuery);
  const indexed = getIndexedProducts(products);

  // Tier 1: Multi-token AND match across structured fields + description, deterministically ranked
  const scored: { product: StoneProduct; score: number; index: number }[] = [];

  for (const item of indexed) {
    let allTokensMatched = true;
    let score = 0;

    // Bonus for exact/prefix/phrase matches
    const hasDigitInQuery = /\d/.test(normalizedQuery);
    if (item.name === normalizedQuery || item.slug === normalizedQuery) {
      score += 1000;
    } else if (item.name.startsWith(normalizedQuery)) {
      score += 500;
    } else if (
      (hasDigitInQuery
        ? item.name.includes(normalizedQuery)
        : getWordPrefixRegex(normalizedQuery).test(item.name)) ||
      (hasDigitInQuery && compactQuery.length >= 2 && item.compactName.includes(compactQuery))
    ) {
      score += 300;
    }

    // Special compact phrase match for lot/dimension/thickness codes (e.g., "ILS 172" -> "ils172")
    const compactPhraseHit =
      hasDigitInQuery && compactQuery.length >= 3 && item.compactAll.includes(compactQuery);

    for (const token of tokens) {
      const variants = getTokenVariants(token);
      const compactTok = compactText(token);
      const hasDigitInTok = /\d/.test(compactTok);
      let matchedThisToken = false;
      let tokenBestScore = 0;

      for (const variant of variants) {
        if (
          tokenMatchesText(item.name, variant) ||
          (variant === token &&
            hasDigitInTok &&
            compactTok.length >= 2 &&
            item.compactName.includes(compactTok))
        ) {
          matchedThisToken = true;
          let pts = 120;
          if (hasWholeWord(item.name, variant)) pts += 40;
          if (pts > tokenBestScore) tokenBestScore = pts;
        }
        if (tokenMatchesText(item.structuredPrimary, variant)) {
          matchedThisToken = true;
          if (75 > tokenBestScore) tokenBestScore = 75;
        }
        if (tokenMatchesText(item.structuredMeta, variant)) {
          matchedThisToken = true;
          if (55 > tokenBestScore) tokenBestScore = 55;
        }
        if (tokenMatchesText(item.applicationsText, variant)) {
          matchedThisToken = true;
          if (40 > tokenBestScore) tokenBestScore = 40;
        }
        if (tokenMatchesText(item.description, variant)) {
          matchedThisToken = true;
          if (12 > tokenBestScore) tokenBestScore = 12;
        }
      }

      if (!matchedThisToken && compactPhraseHit) {
        matchedThisToken = true;
        tokenBestScore = 80;
      }

      if (!matchedThisToken) {
        allTokensMatched = false;
        break;
      }
      score += tokenBestScore;
    }

    if (allTokensMatched) {
      scored.push({ product: item.product, score, index: item.index });
    }
  }

  if (scored.length > 0) {
    scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.index - b.index));
    return scored.map((s) => s.product);
  }

  // Tier 2: Fuse.js typo-tolerant fallback when Tier 1 returns 0 results
  const fuse = fuseInstance || createCatalogFuse(products);
  return fuse.search(normalizedQuery).map((r) => r.item);
}

export function filterCatalogProducts(
  products: StoneProduct[],
  filterState: FilterState,
  searchQuery: string,
  fuseInstance?: Fuse<StoneProduct>
): StoneProduct[] {
  let list = searchQuery.trim()
    ? searchCatalogProducts(products, searchQuery, fuseInstance)
    : products;

  if (filterState.category.length > 0) {
    list = list.filter((p) =>
      filterState.category.some((cat) => matchesCategoryFilter(p, cat))
    );
  }

  if (filterState.subCategory.length > 0) {
    list = list.filter((p) =>
      filterState.subCategory.some((sub) => matchesSubCategoryFilter(p, sub))
    );
  }

  if (filterState.colorFamily.length > 0) {
    list = list.filter((p) =>
      filterState.colorFamily.some((c) => matchesColorFilter(p, c))
    );
  }

  if (filterState.origin.length > 0) {
    list = list.filter((p) =>
      filterState.origin.some((o) => matchesOriginFilter(p, o))
    );
  }

  if (filterState.finishes.length > 0) {
    list = list.filter((p) =>
      filterState.finishes.some((f) => matchesFinishFilter(p, f))
    );
  }

  if (filterState.applications.length > 0) {
    list = list.filter((p) =>
      filterState.applications.some((app) => matchesApplicationFilter(p, app))
    );
  }

  if (filterState.thicknesses.length > 0) {
    list = list.filter((p) =>
      filterState.thicknesses.some((t) => matchesThicknessFilter(p, t))
    );
  }

  if (filterState.veining.length > 0) {
    list = list.filter((p) =>
      filterState.veining.some((v) => matchesVeiningFilter(p, v))
    );
  }

  if (filterState.availability.length > 0) {
    list = list.filter((p) =>
      filterState.availability.some((a) => matchesAvailabilityFilter(p, a))
    );
  }

  return list;
}

export interface FacetOption {
  label: string;
  count: number;
}

export interface CatalogFacetCounts {
  allColorTotal: number;
  allCategoryTotal: number;
  color: Record<string, number>;
  category: Record<string, number>;
  subCategory: Record<string, number>;
  applications: Record<string, number>;
  finishes: Record<string, number>;
  origin: Record<string, number>;
  thicknesses: Record<string, number>;
  veining: Record<string, number>;
  availability: Record<string, number>;
}

export interface CatalogFacetOptionsInput {
  colorNames: string[];
  categoryIds: string[];
  subCategories: string[];
  applications: string[];
  finishes: string[];
  origins: string[];
  thicknesses: string[];
  patterns: string[];
}

export function getCatalogOriginOptions(products: StoneProduct[]): string[] {
  const counts = new Map<string, number>();
  for (const p of products) {
    const label = extractOriginLabel(p.origin);
    if (label) counts.set(label, (counts.get(label) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0])))
    .map(([label]) => label);
}

export function getCatalogFinishOptions(products: StoneProduct[]): string[] {
  const counts = new Map<string, number>();
  for (const p of products) {
    for (const fin of p.finishes || []) {
      const clean = String(fin).trim();
      if (clean) counts.set(clean, (counts.get(clean) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0])))
    .map(([label]) => label);
}

export function getCatalogThicknessOptions(products: StoneProduct[]): string[] {
  const set = new Set<string>();
  for (const p of products) {
    for (const t of p.thicknesses || []) {
      const clean = String(t).trim();
      if (clean) set.add(clean);
    }
  }
  return Array.from(set).sort((a, b) => {
    const aNum = /^(\d+)/.exec(a);
    const bNum = /^(\d+)/.exec(b);
    if (aNum && bNum) return Number(bNum[1]) - Number(aNum[1]);
    if (aNum) return -1;
    if (bNum) return 1;
    return a.localeCompare(b);
  });
}

export function getCatalogPatternOptions(products: StoneProduct[]): string[] {
  const counts = new Map<string, number>();
  for (const p of products) {
    const pat = (p.veining || "").trim();
    if (pat) counts.set(pat, (counts.get(pat) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0])))
    .map(([label]) => label);
}

/**
 * Compute disjunctive faceted counts for every catalog filter dimension.
 * Each dimension counts against products matching the search query + all OTHER active filters.
 */
export function computeCatalogFacetCounts(
  allProducts: StoneProduct[],
  filterState: FilterState,
  searchQuery: string,
  fuseInstance: Fuse<StoneProduct> | undefined,
  options: CatalogFacetOptionsInput
): CatalogFacetCounts {
  const baseSearched = searchQuery.trim()
    ? searchCatalogProducts(allProducts, searchQuery, fuseInstance)
    : allProducts;

  const forColor = filterCatalogProducts(baseSearched, { ...filterState, colorFamily: [] }, "");
  const forCategory = filterCatalogProducts(
    baseSearched,
    { ...filterState, category: [], subCategory: [] },
    ""
  );
  const forSubCategory = filterCatalogProducts(
    baseSearched,
    { ...filterState, subCategory: [] },
    ""
  );
  const forApplications = filterCatalogProducts(
    baseSearched,
    { ...filterState, applications: [] },
    ""
  );
  const forFinishes = filterCatalogProducts(baseSearched, { ...filterState, finishes: [] }, "");
  const forOrigin = filterCatalogProducts(baseSearched, { ...filterState, origin: [] }, "");
  const forThicknesses = filterCatalogProducts(
    baseSearched,
    { ...filterState, thicknesses: [] },
    ""
  );
  const forVeining = filterCatalogProducts(baseSearched, { ...filterState, veining: [] }, "");
  const forAvailability = filterCatalogProducts(
    baseSearched,
    { ...filterState, availability: [] },
    ""
  );

  const color: Record<string, number> = {};
  for (const name of options.colorNames) {
    color[name] = forColor.filter((p) => matchesColorFilter(p, name)).length;
  }

  const category: Record<string, number> = {};
  for (const id of options.categoryIds) {
    category[id] = forCategory.filter((p) => matchesCategoryFilter(p, id)).length;
  }

  const subCategory: Record<string, number> = {};
  for (const sub of options.subCategories) {
    subCategory[sub] = forSubCategory.filter((p) => matchesSubCategoryFilter(p, sub)).length;
  }

  const applications: Record<string, number> = {};
  for (const app of options.applications) {
    applications[app] = forApplications.filter((p) => matchesApplicationFilter(p, app)).length;
  }

  const finishes: Record<string, number> = {};
  for (const fin of options.finishes) {
    finishes[fin] = forFinishes.filter((p) => matchesFinishFilter(p, fin)).length;
  }

  const origin: Record<string, number> = {};
  for (const ori of options.origins) {
    origin[ori] = forOrigin.filter((p) => matchesOriginFilter(p, ori)).length;
  }

  const thicknesses: Record<string, number> = {};
  for (const t of options.thicknesses) {
    thicknesses[t] = forThicknesses.filter((p) => matchesThicknessFilter(p, t)).length;
  }

  const veining: Record<string, number> = {};
  for (const pat of options.patterns) {
    veining[pat] = forVeining.filter((p) => matchesVeiningFilter(p, pat)).length;
  }

  const availability: Record<string, number> = {
    [BACKLIT_READY_LABEL]: forAvailability.filter((p) =>
      matchesAvailabilityFilter(p, BACKLIT_READY_LABEL)
    ).length,
  };

  return {
    allColorTotal: forColor.length,
    allCategoryTotal: forCategory.length,
    color,
    category,
    subCategory,
    applications,
    finishes,
    origin,
    thicknesses,
    veining,
    availability,
  };
}
