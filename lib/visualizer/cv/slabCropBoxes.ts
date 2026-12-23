export interface NormalizedCropBox {
  /** Left offset as fraction of natural width (0..1) */
  x: number;
  /** Top offset as fraction of natural height (0..1) */
  y: number;
  /** Crop width as fraction of natural width (0..1) */
  w: number;
  /** Crop height as fraction of natural height (0..1) */
  h: number;
}

/**
 * Visually verified inner pure-stone crop rectangles for all 46 catalog slab photographs.
 * Removes warehouse ceiling trusses, LED lights, side slab racks, steel pillars, concrete floor,
 * timber support blocks, tilted corners, corner notches, and top-edge lot stickers so every
 * 2-slab and 4-slab Book Match render is 100% natural stone edge-to-edge.
 */
export const SLAB_CROP_BOXES: Record<string, NormalizedCropBox> = {
  "/images/stones/paunazo/paunazo-slab.png": { x: 0.08, y: 0.09, w: 0.815, h: 0.765 },
  "/images/stones/thassos/thassos-slab.png": { x: 0.095, y: 0.145, w: 0.77, h: 0.625 },
  "/images/stones/golden-statuario/golden-statuario-slab.png": { x: 0.085, y: 0.085, w: 0.825, h: 0.79 },
  "/images/stones/statuario/statuario-slab.png": { x: 0.09, y: 0.095, w: 0.82, h: 0.78 },
  "/images/stones/statuario-rb4384/statuario-rb4384-slab.png": { x: 0.1, y: 0.1, w: 0.8, h: 0.77 },
  "/images/stones/statuario-rb599a/statuario-rb599a-slab.png": { x: 0.1, y: 0.12, w: 0.8, h: 0.74 },
  "/images/stones/super-spider/super-spider-slab.png": { x: 0.085, y: 0.135, w: 0.825, h: 0.72 },
  "/images/stones/montano-pulchiano/montano-pulchiano-slab.png": { x: 0.085, y: 0.14, w: 0.825, h: 0.715 },
  "/images/stones/montano-pulchiano-86978/montano-pulchiano-86978-slab.png": { x: 0.09, y: 0.15, w: 0.82, h: 0.705 },
  "/images/stones/michael-angelo/michael-angelo-slab.png": { x: 0.1, y: 0.125, w: 0.8, h: 0.74 },
  "/images/stones/white-crystal-quartz/white-crystal-quartz-slab.png": { x: 0.1, y: 0.13, w: 0.8, h: 0.735 },
  "/images/stones/light-grey-quartzite/light-grey-quartzite-slab.png": { x: 0.1, y: 0.12, w: 0.8, h: 0.755 },
  "/images/stones/patagonia/patagonia-slab.png": { x: 0.08, y: 0.145, w: 0.835, h: 0.71 },
  "/images/stones/tiffany-green/tiffany-green-slab.png": { x: 0.08, y: 0.125, w: 0.835, h: 0.73 },
  "/images/stones/panda-white/panda-white-slab.png": { x: 0.085, y: 0.13, w: 0.825, h: 0.72 },
  "/images/stones/golden-sky/golden-sky-slab.png": { x: 0.085, y: 0.135, w: 0.825, h: 0.72 },
  "/images/stones/vatican-grey/vatican-grey-slab.png": { x: 0.09, y: 0.135, w: 0.815, h: 0.72 },
  "/images/stones/sky-mirror/sky-mirror-slab.png": { x: 0.085, y: 0.14, w: 0.825, h: 0.71 },
  "/images/stones/rhine-green/rhine-green-slab.png": { x: 0.09, y: 0.135, w: 0.815, h: 0.72 },
  "/images/stones/ocean-waves/ocean-waves-slab.png": { x: 0.085, y: 0.14, w: 0.825, h: 0.71 },
  "/images/stones/amazon-green/amazon-green-slab.png": { x: 0.09, y: 0.14, w: 0.815, h: 0.71 },
  "/images/stones/opera-grey-kr-99/opera-grey-kr-99-slab.webp": { x: 0.22, y: 0.15, w: 0.545, h: 0.64 },
  "/images/stones/panda-white-6904/panda-white-6904-slab.webp": { x: 0.165, y: 0.16, w: 0.69, h: 0.66 },
  "/images/stones/pentagonia-gold-di-149/pentagonia-gold-di-149-slab.webp": { x: 0.115, y: 0.15, w: 0.76, h: 0.675 },
  "/images/stones/premium-grey-ils-369/premium-grey-ils-369-slab.webp": { x: 0.155, y: 0.15, w: 0.69, h: 0.655 },
  "/images/stones/premium-grey-ils-800/premium-grey-ils-800-slab.webp": { x: 0.11, y: 0.13, w: 0.78, h: 0.67 },
  "/images/stones/rosso-patagonia-1872/rosso-patagonia-1872-slab.webp": { x: 0.11, y: 0.155, w: 0.77, h: 0.67 },
  "/images/stones/sienna-grey-ils-903/sienna-grey-ils-903-slab.webp": { x: 0.195, y: 0.18, w: 0.59, h: 0.595 },
  "/images/stones/super-white-9237/super-white-9237-slab.webp": { x: 0.105, y: 0.145, w: 0.78, h: 0.68 },
  "/images/stones/vienna-grey-ils-8058/vienna-grey-ils-8058-slab.webp": { x: 0.14, y: 0.295, w: 0.72, h: 0.46 },
  "/images/stones/vienna-grey-ils-8060/vienna-grey-ils-8060-slab.webp": { x: 0.135, y: 0.17, w: 0.71, h: 0.62 },
  "/images/stones/vienna-grey-ils-8061/vienna-grey-ils-8061-slab.webp": { x: 0.17, y: 0.16, w: 0.65, h: 0.625 },
  "/images/stones/vienna-grey-ils-8062/vienna-grey-ils-8062-slab.webp": { x: 0.188, y: 0.145, w: 0.624, h: 0.645 },
  "/images/stones/vienna-grey-ils-8063/vienna-grey-ils-8063-slab.webp": { x: 0.12, y: 0.1, w: 0.76, h: 0.715 },
  "/images/stones/vienna-white-7797/vienna-white-7797-slab.webp": { x: 0.145, y: 0.22, w: 0.7, h: 0.53 },
  "/images/stones/white-travertine/white-travertine-slab.webp": { x: 0.11, y: 0.085, w: 0.78, h: 0.735 },
  "/images/stones/white-travertine-ils-9345/white-travertine-ils-9345-slab.webp": { x: 0.11, y: 0.29, w: 0.78, h: 0.44 },
  "/images/stones/winter-forest/winter-forest-slab.webp": { x: 0.125, y: 0.125, w: 0.74, h: 0.7 },
  "/images/stones/covelano-bianco-10110/covelano-bianco-10110-slab.webp": { x: 0.095, y: 0.125, w: 0.805, h: 0.72 },
  "/images/stones/covelano-bianco-10167/covelano-bianco-10167-slab.webp": { x: 0.095, y: 0.125, w: 0.805, h: 0.72 },
  "/images/stones/crystal-quartz-11288/crystal-quartz-11288-slab.webp": { x: 0.12, y: 0.13, w: 0.76, h: 0.715 },
  "/images/stones/danish-creama-3488/danish-creama-3488-slab.webp": { x: 0.15, y: 0.15, w: 0.695, h: 0.665 },
  "/images/stones/golden-sunrise-9071/golden-sunrise-9071-slab.webp": { x: 0.11, y: 0.125, w: 0.775, h: 0.715 },
  "/images/stones/iceberg-ils-2573/iceberg-ils-2573-slab.webp": { x: 0.17, y: 0.155, w: 0.66, h: 0.64 },
  "/images/stones/kopen-hegan-a-9816/kopen-hegan-a-9816-slab.webp": { x: 0.12, y: 0.125, w: 0.755, h: 0.715 },
  "/images/stones/michael-angelo-ils-pn-422/michael-angelo-ils-pn-422-slab.webp": { x: 0.168, y: 0.155, w: 0.656, h: 0.645 },
};

/**
 * Looks up a verified crop box regardless of origin or query string (e.g. `/_next/image?url=...`).
 */
export function getVerifiedSlabCropBox(src: string): NormalizedCropBox | null {
  if (!src) return null;
  let candidate = src;
  try {
    const parsed = new URL(src, "https://intioss.local");
    const nextImgUrl = parsed.searchParams.get("url");
    candidate = nextImgUrl ? decodeURIComponent(nextImgUrl) : parsed.pathname;
  } catch {
    candidate = src.split("?")[0];
  }
  if (SLAB_CROP_BOXES[candidate]) return SLAB_CROP_BOXES[candidate];
  const match = Object.keys(SLAB_CROP_BOXES).find((key) => candidate.endsWith(key));
  return match ? SLAB_CROP_BOXES[match] : null;
}
