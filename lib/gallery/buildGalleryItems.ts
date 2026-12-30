import { StoneProduct } from "@/lib/types";

export type GalleryCategory =
  | "All"
  | "Flooring"
  | "Kitchen"
  | "Bath"
  | "Table Tops"
  | "Wall Cladding"
  | "Bars & Hospitality"
  | "Slabs";

export type GalleryMaterialFilter = "All" | "Natural Stones" | "Semi-Precious Stones";

export interface GalleryItem {
  id: string;
  category: Exclude<GalleryCategory, "All">;
  materialGroup: "Natural Stones" | "Semi-Precious Stones";
  subCategory: string;
  colorFamily: string;
  title: string;
  stoneUsed: string;
  location: string;
  projectType: string;
  image: string;
  productSlug?: string;
  dimensions?: string;
  isBacklit?: boolean;
  isSlab?: boolean;
}

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  "All",
  "Flooring",
  "Kitchen",
  "Bath",
  "Table Tops",
  "Wall Cladding",
  "Bars & Hospitality",
  "Slabs",
];

export const GALLERY_MATERIAL_FILTERS: { id: GalleryMaterialFilter; label: string }[] = [
  { id: "All", label: "All Surfaces" },
  { id: "Natural Stones", label: "Natural Stones" },
  { id: "Semi-Precious Stones", label: "Semi-Precious" },
];

function classifyImage(
  imagePath: string,
  galleryTitle?: string
): { category: Exclude<GalleryCategory, "All">; isSlab: boolean; isExterior: boolean } {
  const titleLower = (galleryTitle || "").trim().toLowerCase();
  const pathLower = imagePath.toLowerCase();
  const combined = `${titleLower} ${pathLower}`;
  const isExterior = pathLower.includes("exterior");

  if (titleLower === "slab" || pathLower.includes("-slab")) {
    return { category: "Slabs", isSlab: true, isExterior: false };
  }

  if (titleLower) {
    if (/floor|flooring/.test(titleLower)) {
      return { category: "Flooring", isSlab: false, isExterior };
    }
    if (/kitchen|island|countertop|breakfast|patisserie/.test(titleLower)) {
      return { category: "Kitchen", isSlab: false, isExterior };
    }
    if (/bath|vanity|spa relaxation|spa lounge/.test(titleLower)) {
      return { category: "Bath", isSlab: false, isExterior };
    }
    if (
      /\bbar\b|reception|counter|check-in|dj booth|display|showcase|cabinetry|cabinet|banquette|wine|perfume|cosmetics|watch|jewellery|leather|podium|host stand|cocktail/.test(
        titleLower
      )
    ) {
      return { category: "Bars & Hospitality", isSlab: false, isExterior };
    }
    if (/table|desk|console|credenza|tabletop|plinth|\bstand\b|stands/.test(titleLower)) {
      return { category: "Table Tops", isSlab: false, isExterior };
    }
    if (
      /cladding|wall|headboard|backdrop|partition|divider|surround|panel|inlay|alcove|shrine|niche|door|piers|art|fitting|entrance/.test(
        titleLower
      )
    ) {
      return { category: "Wall Cladding", isSlab: false, isExterior };
    }
  }

  if (combined.includes("flooring") || combined.includes("floor")) {
    return { category: "Flooring", isSlab: false, isExterior };
  }
  if (
    combined.includes("kitchen") ||
    combined.includes("island") ||
    combined.includes("countertop")
  ) {
    return { category: "Kitchen", isSlab: false, isExterior };
  }
  if (
    combined.includes("bath") ||
    combined.includes("vanity") ||
    combined.includes("spa")
  ) {
    return { category: "Bath", isSlab: false, isExterior };
  }
  if (
    /\bbar\b|reception|counter|check-in|display|showcase|cabinet|wine|cocktail|boutique/.test(
      combined
    )
  ) {
    return { category: "Bars & Hospitality", isSlab: false, isExterior };
  }
  if (
    combined.includes("table") ||
    combined.includes("dining") ||
    combined.includes("desk") ||
    combined.includes("console") ||
    combined.includes("plinth")
  ) {
    return { category: "Table Tops", isSlab: false, isExterior };
  }
  return { category: "Wall Cladding", isSlab: false, isExterior };
}

function buildNaturalStoneCopy(
  product: StoneProduct,
  category: Exclude<GalleryCategory, "All">,
  isExterior: boolean
): { title: string; location: string; projectType: string } {
  switch (category) {
    case "Flooring":
      return isExterior
        ? {
            title: `${product.name} Exterior Flooring`,
            location: "Covered Terrace & Verandah",
            projectType: "Exterior Flooring",
          }
        : {
            title: `${product.name} Interior Flooring`,
            location: "Residential & Architectural Interior",
            projectType: "Interior Flooring",
          };
    case "Kitchen":
      return {
        title: `${product.name} Kitchen & Island`,
        location: "Kitchen & Dining Space",
        projectType: "Kitchen Countertop & Island",
      };
    case "Bath":
      return {
        title: `${product.name} Bathroom & Vanity`,
        location: "Bathroom & Ensuite",
        projectType: "Vanity & Bath Cladding",
      };
    case "Table Tops":
      return {
        title: `${product.name} Table Top`,
        location: "Dining & Living Salon",
        projectType: "Custom Table Top",
      };
    case "Slabs":
      return {
        title: `${product.name} Full Slab`,
        location: "INTIOSS Slab Archive",
        projectType: product.specs?.dimensions || "Natural Stone Slab",
      };
    case "Bars & Hospitality":
      return {
        title: `${product.name} Hospitality Surface`,
        location: "Boutique & Lounge Interior",
        projectType: "Counter & Display Surface",
      };
    default:
      return isExterior
        ? {
            title: `${product.name} Exterior Cladding`,
            location: "Architectural Facade & Terrace",
            projectType: "Exterior Wall Cladding",
          }
        : {
            title: `${product.name} Interior Wall Cladding`,
            location: "Living & Feature Wall",
            projectType: "Interior Feature Wall",
          };
  }
}

export function buildGalleryItems(products: StoneProduct[]): GalleryItem[] {
  const items: GalleryItem[] = [];
  const seenImages = new Set<string>();

  const pushProductImage = (
    product: StoneProduct,
    image: string,
    idx: number,
    baseTitle: string | undefined,
    isBacklit: boolean
  ) => {
    if (!image || seenImages.has(image)) return;
    seenImages.add(image);

    const materialGroup: "Natural Stones" | "Semi-Precious Stones" =
      product.category === "Semi-Precious Stones"
        ? "Semi-Precious Stones"
        : "Natural Stones";

    const { category, isSlab, isExterior } = classifyImage(image, baseTitle);
    const id = `${product.id}-${idx}-${isBacklit ? "on" : "off"}`;

    if (materialGroup === "Semi-Precious Stones") {
      const label = baseTitle || (isSlab ? "Slab" : "Interior Application");
      const modeSuffix = isBacklit ? " (Backlit)" : "";
      items.push({
        id,
        category,
        materialGroup,
        subCategory: product.subCategory || "Semi-Precious",
        colorFamily: product.colorFamily || "Multi",
        title: `${product.name} — ${label}${modeSuffix}`,
        stoneUsed: product.name,
        location: isBacklit ? "Backlit Visualisation" : "Bespoke Made to Order",
        projectType: isSlab ? "Semi-Precious Slab · Order Basis" : label,
        image,
        productSlug: product.slug,
        dimensions: product.specs?.dimensions,
        isBacklit,
        isSlab,
      });
      return;
    }

    const copy = buildNaturalStoneCopy(product, category, isExterior);
    items.push({
      id,
      category,
      materialGroup,
      subCategory: product.subCategory || "Natural Stone",
      colorFamily: product.colorFamily || "Multi",
      title: copy.title,
      stoneUsed: product.name,
      location: copy.location,
      projectType: copy.projectType,
      image,
      productSlug: product.slug,
      dimensions: product.specs?.dimensions,
      isBacklit: false,
      isSlab,
    });
  };

  for (const product of products) {
    const gallery =
      product.galleryImages && product.galleryImages.length > 0
        ? product.galleryImages
        : [product.primaryImage];

    gallery.forEach((img, idx) => {
      const baseTitle = product.galleryTitles?.[img];
      pushProductImage(product, img, idx, baseTitle, false);

      if (product.backlight?.enabled) {
        const onImg = product.backlight.onImages?.[img];
        if (onImg) {
          pushProductImage(product, onImg, idx, baseTitle, true);
        }
      }
    });
  }

  // Specialty architectural installations
  const specialty: GalleryItem[] = [
    {
      id: "spec-emerald-onyx",
      category: "Bars & Hospitality",
      materialGroup: "Natural Stones",
      subCategory: "Onyx",
      colorFamily: "Green",
      title: "Backlit Emerald Onyx Cocktail Bar",
      stoneUsed: "Emerald Green Onyx",
      location: "Mumbai",
      projectType: "Private Executive Lounge",
      image: "/images/stones/emerald-green-onyx.jpg",
      isBacklit: true,
    },
    {
      id: "spec-tiger-eye",
      category: "Wall Cladding",
      materialGroup: "Semi-Precious Stones",
      subCategory: "Tiger Eye",
      colorFamily: "Gold-Yellow",
      title: "Grand Entrance Vestibule Feature Wall",
      stoneUsed: "Tiger Eye Gold Gemstone",
      location: "Kishangarh",
      projectType: "Corporate Headquarters",
      image: "/images/usecases/Intioss_Tiger-Eye_Entrance-Feature-Wall_04.png",
    },
    {
      id: "spec-petrified-wood",
      category: "Table Tops",
      materialGroup: "Semi-Precious Stones",
      subCategory: "Petrified Wood",
      colorFamily: "Brown",
      title: "Fossilised Wood Mosaic Boardroom Table",
      stoneUsed: "Petrified Wood Mosaic 20mm",
      location: "Mumbai",
      projectType: "Family Office Headquarters",
      image: "/images/usecases/Intioss_Petrified-Wood-Mosaic_Dining-Table-Top_04.png",
    },
    {
      id: "spec-patagonia",
      category: "Bars & Hospitality",
      materialGroup: "Natural Stones",
      subCategory: "Quartzite",
      colorFamily: "Multi",
      title: "Luminous Crystalline Quartzite Reception",
      stoneUsed: "Patagonia Quartzite Translucent",
      location: "Silvassa",
      projectType: "Boutique Hotel Atrium",
      image: "/images/stones/patagonia-quartzite.jpg",
      isBacklit: true,
    },
  ];

  for (const item of specialty) {
    if (!seenImages.has(item.image)) {
      seenImages.add(item.image);
      items.push(item);
    }
  }

  return items;
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic diversity-first interleaver so adjacent gallery cards vary
 * across stone identity, use case, color family, sub-category, and material group
 * while keeping SSR and client hydration 100% identical.
 */
export function interleaveGalleryItems(items: GalleryItem[]): GalleryItem[] {
  if (items.length <= 2) return [...items];

  const remaining = [...items].sort((a, b) => stableHash(a.id) - stableHash(b.id));
  const result: GalleryItem[] = [];

  for (let pos = 0; remaining.length > 0; pos++) {
    let bestIdx = 0;
    let bestScore = Infinity;

    const prev1 = result[pos - 1];
    const prev2 = result[pos - 2];
    const prev3 = result[pos - 3];

    const recentSlugs6 = new Set<string>();
    const recentSlugs14 = new Set<string>();
    for (let k = Math.max(0, pos - 14); k < pos; k++) {
      const slug = result[k].productSlug || result[k].stoneUsed;
      if (slug) {
        recentSlugs14.add(slug);
        if (k >= pos - 6) recentSlugs6.add(slug);
      }
    }

    const slabInLast3 =
      Boolean(prev1?.isSlab) || Boolean(prev2?.isSlab) || Boolean(prev3?.isSlab);

    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      let score = ((stableHash(cand.id) % 1000) / 1000) * 3;
      const slug = cand.productSlug || cand.stoneUsed;

      // Keep same stone (and its OFF/ON variants) well separated
      if (recentSlugs6.has(slug)) score += 120;
      else if (recentSlugs14.has(slug)) score += 60;

      // Mix use-case categories across every 3-card row
      if (prev1 && cand.category === prev1.category) score += 50;
      if (prev2 && cand.category === prev2.category) score += 28;
      if (prev3 && cand.category === prev3.category) score += 14;

      // Mix color families so two grey or white photos rarely sit side-by-side
      if (prev1 && cand.colorFamily === prev1.colorFamily) score += 32;
      if (prev2 && cand.colorFamily === prev2.colorFamily) score += 16;

      // Mix sub-categories (Marble, Quartzite, Crystal, Gemstones, Agate, Jasper, etc.)
      if (prev1 && cand.subCategory === prev1.subCategory) score += 22;
      if (prev2 && cand.subCategory === prev2.subCategory) score += 10;

      // Keep Natural Stones and Semi-Precious Stones richly interwoven
      if (
        prev1 &&
        prev2 &&
        prev1.materialGroup === prev2.materialGroup &&
        cand.materialGroup === prev1.materialGroup
      ) {
        score += 36;
      }

      // Open gallery with architectural installations and spread slab shots evenly
      if (cand.isSlab) {
        if (pos < 6) score += 45;
        if (slabInLast3) score += 40;
      }

      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    result.push(remaining.splice(bestIdx, 1)[0]);
  }

  return result;
}
