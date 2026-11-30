import { CatalogStoneExtended } from "../types";

export interface VisualStoneDescriptor {
  meanR: number;
  meanG: number;
  meanB: number;
  stdLum: number;
  veinDensity: number;
  warmth: number;
}

export interface VisualSearchMatch {
  stone: CatalogStoneExtended;
  similarityScore: number; // 0..100
  matchLabel: string;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Extracts perceptual RGB, luminance contrast, warmth & Sobel vein density on Canvas */
export async function extractVisualDescriptor(src: string): Promise<VisualStoneDescriptor> {
  const img = await loadImg(src);
  const size = 96;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { meanR: 128, meanG: 128, meanB: 128, stdLum: 20, veinDensity: 0.2, warmth: 0 };
  }
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  const lums = new Float32Array(size * size);

  for (let i = 0; i < size * size; i++) {
    const p = i * 4;
    rSum += data[p];
    gSum += data[p + 1];
    bSum += data[p + 2];
    lums[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }

  const n = size * size;
  const meanR = rSum / n;
  const meanG = gSum / n;
  const meanB = bSum / n;
  const meanLum = 0.299 * meanR + 0.587 * meanG + 0.114 * meanB;

  let varSum = 0;
  for (let i = 0; i < n; i++) {
    const d = lums[i] - meanLum;
    varSum += d * d;
  }
  const stdLum = Math.sqrt(varSum / n);

  // Sobel edge fraction for veining density
  let edgePixels = 0;
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const i = y * size + x;
      const gx = Math.abs(lums[i + 1] - lums[i - 1]);
      const gy = Math.abs(lums[i + size] - lums[i - size]);
      if (gx + gy > 32) edgePixels++;
    }
  }

  return {
    meanR,
    meanG,
    meanB,
    stdLum,
    veinDensity: edgePixels / n,
    warmth: meanR - meanB,
  };
}

/**
 * Visual Embedding / Descriptor Similarity Search across actual INTIOSS slab textures.
 * Clearly distinguishes visual similarity from verified geological identification.
 */
export async function searchCatalogByVisualPhoto(
  uploadedStoneSrc: string,
  catalog: CatalogStoneExtended[]
): Promise<VisualSearchMatch[]> {
  const target = await extractVisualDescriptor(uploadedStoneSrc);

  const descriptors = await Promise.all(
    catalog.map(async (stone) => {
      try {
        const desc = await extractVisualDescriptor(stone.primaryImage);
        return { stone, desc };
      } catch {
        return null;
      }
    })
  );

  const matches: VisualSearchMatch[] = [];
  descriptors.forEach((entry) => {
    if (!entry) return;
    const { stone, desc } = entry;

    const colorDist = Math.hypot(
      target.meanR - desc.meanR,
      target.meanG - desc.meanG,
      target.meanB - desc.meanB
    );
    const contrastDist = Math.abs(target.stdLum - desc.stdLum) * 1.4;
    const veinDist = Math.abs(target.veinDensity - desc.veinDensity) * 180;
    const warmthDist = Math.abs(target.warmth - desc.warmth) * 0.6;

    const totalDist = colorDist + contrastDist + veinDist + warmthDist;
    const score = Math.max(12, Math.min(98, Math.round(100 - totalDist * 0.34)));

    matches.push({
      stone,
      similarityScore: score,
      matchLabel:
        score >= 80
          ? "High Visual Tonal & Vein Match"
          : score >= 62
          ? "Moderate Visual Similarity"
          : "Complementary Undertone",
    });
  });

  return matches.sort((a, b) => b.similarityScore - a.similarityScore);
}
