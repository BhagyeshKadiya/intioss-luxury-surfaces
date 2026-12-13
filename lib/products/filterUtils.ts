import Fuse from "fuse.js";
import { StoneProduct } from "@/lib/types";
import { FilterState } from "@/components/products/ProductFilters";

const COLOR_SYNONYMS: Record<string, string[]> = {
  "gold-yellow": ["gold-yellow", "gold", "yellow", "golden", "amber"],
  gold: ["gold-yellow", "gold", "yellow", "golden", "amber"],
  orange: ["orange", "amber", "terracotta", "peach", "rust", "burnt sienna"],
  multi: ["multi", "multi color", "multicolor", "multi-color"],
  "multi color": ["multi", "multi color", "multicolor", "multi-color"],
  ivory: ["ivory", "cream", "off-white"],
  charcoal: ["charcoal", "dark grey", "dark gray"],
  grey: ["grey", "gray", "silver"],
};

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

  // 1. Direct or synonym match on colorFamily
  if (
    synonyms.some(
      (syn) => prodColor === syn || prodColor.includes(syn) || (prodColor && syn.includes(prodColor))
    )
  ) {
    return true;
  }

  // 2. Whole-word match in product name (e.g., "Amazon Green" -> Green, "Blue Sky" -> Blue)
  const prodName = product.name.toLowerCase();
  return synonyms.some((syn) => new RegExp(`\\b${escapeRegExp(syn)}\\b`, "i").test(prodName));
}

export function matchesCategoryFilter(product: StoneProduct, category: string): boolean {
  return product.category === category || product.subCategory === category;
}

export function matchesSubCategoryFilter(product: StoneProduct, sub: string): boolean {
  const s = sub.toLowerCase().replace(/[\s-]/g, "");
  const prodSub = (product.subCategory || "").toLowerCase().replace(/[\s-]/g, "");
  const prodName = product.name.toLowerCase().replace(/[\s-]/g, "");
  if (!s) return true;
  return (
    (prodSub.length > 0 && (prodSub.includes(s) || s.includes(prodSub))) ||
    prodName.includes(s)
  );
}

export function matchesApplicationFilter(product: StoneProduct, filterApp: string): boolean {
  const q = filterApp.trim().toLowerCase();
  return product.applications.some((a) => {
    const al = a.toLowerCase();
    return al === q || al.includes(q) || q.includes(al);
  });
}

export function matchesOriginFilter(product: StoneProduct, originFilter: string): boolean {
  return product.origin.toLowerCase().includes(originFilter.trim().toLowerCase());
}

export function matchesFinishFilter(product: StoneProduct, finishFilter: string): boolean {
  const q = finishFilter.trim().toLowerCase();
  return product.finishes.some((f) => f.toLowerCase() === q);
}

export function matchesVeiningFilter(product: StoneProduct, veiningFilter: string): boolean {
  return product.veining.toLowerCase() === veiningFilter.trim().toLowerCase();
}

export function searchCatalogProducts(
  products: StoneProduct[],
  rawQuery: string,
  fuseInstance?: Fuse<StoneProduct>
): StoneProduct[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return products;

  // 1. Exact substring matches across key structured fields (highest relevance)
  const directMatches = products.filter((p) => {
    const haystack = [
      p.name,
      p.slug,
      p.category,
      p.subCategory || "",
      p.colorFamily,
      p.origin,
      p.veining,
      p.specs.dimensions,
      ...p.applications,
      ...p.finishes,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  if (directMatches.length > 0) {
    return directMatches;
  }

  // 2. Fallback to Fuse.js fuzzy search for typo tolerance
  const fuse =
    fuseInstance ||
    new Fuse(products, {
      keys: [
        { name: "name", weight: 2 },
        { name: "subCategory", weight: 1.5 },
        { name: "colorFamily", weight: 1.3 },
        { name: "origin", weight: 1.2 },
        { name: "applications", weight: 1.2 },
        { name: "veining", weight: 1 },
        { name: "category", weight: 1 },
        { name: "description", weight: 0.5 },
      ],
      threshold: 0.35,
    });

  return fuse.search(rawQuery).map((r) => r.item);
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

  if (filterState.veining.length > 0) {
    list = list.filter((p) =>
      filterState.veining.some((v) => matchesVeiningFilter(p, v))
    );
  }

  return list;
}
