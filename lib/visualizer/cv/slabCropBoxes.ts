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
 * Visually verified inner pure-stone crop rectangles for all 106 catalog slab photographs (61 Natural Stones + 45 Semi-Precious Stones).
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
  "/images/stones/white-travertine/white-travertine-slab.webp": { x: 0.11, y: 0.085, w: 0.78, h: 0.735 },
  "/images/stones/white-travertine-ils-9345/white-travertine-ils-9345-slab.webp": { x: 0.11, y: 0.29, w: 0.78, h: 0.44 },
  "/images/stones/winter-forest/winter-forest-slab.webp": { x: 0.125, y: 0.125, w: 0.74, h: 0.7 },
  "/images/stones/covelano-bianco-10110/covelano-bianco-10110-slab.webp": { x: 0.095, y: 0.125, w: 0.805, h: 0.72 },
  "/images/stones/covelano-bianco-10167/covelano-bianco-10167-slab.webp": { x: 0.095, y: 0.125, w: 0.805, h: 0.72 },
  "/images/stones/crystal-quartz-11288/crystal-quartz-11288-slab.webp": { x: 0.12, y: 0.13, w: 0.76, h: 0.715 },
  "/images/stones/danish-creama-3488/danish-creama-3488-slab.webp": { x: 0.15, y: 0.15, w: 0.695, h: 0.665 },
  "/images/stones/golden-sunrise-9071/golden-sunrise-9071-slab.webp": { x: 0.11, y: 0.125, w: 0.775, h: 0.715 },
  "/images/stones/kopen-hegan-a-9816/kopen-hegan-a-9816-slab.webp": { x: 0.12, y: 0.125, w: 0.755, h: 0.715 },
  "/images/stones/semi-precious/african-rose-quartz/african-rose-quartz-01-slab-off.webp": { x: 0.065, y: 0.288, w: 0.872, h: 0.357 },
  "/images/stones/semi-precious/african-rose-quartz/african-rose-quartz-01-slab-on.webp": { x: 0.067, y: 0.288, w: 0.87, h: 0.357 },
  "/images/stones/semi-precious/crystal-quartz/crystal-quartz-01-slab-off.webp": { x: 0.068, y: 0.252, w: 0.87, h: 0.393 },
  "/images/stones/semi-precious/crystal-quartz/crystal-quartz-01-slab-on.webp": { x: 0.07, y: 0.253, w: 0.865, h: 0.392 },
  "/images/stones/semi-precious/emerald-quartz/emerald-quartz-01-slab-off.webp": { x: 0.06, y: 0.268, w: 0.885, h: 0.377 },
  "/images/stones/semi-precious/emerald-quartz/emerald-quartz-01-slab-on.webp": { x: 0.06, y: 0.268, w: 0.885, h: 0.377 },
  "/images/stones/semi-precious/hematite-crystal/hematite-crystal-01-slab-off.webp": { x: 0.058, y: 0.247, w: 0.89, h: 0.398 },
  "/images/stones/semi-precious/hematite-crystal/hematite-crystal-01-slab-on.webp": { x: 0.06, y: 0.248, w: 0.888, h: 0.397 },
  "/images/stones/semi-precious/rose-quartz-light/rose-quartz-light-01-slab.webp": { x: 0.06, y: 0.233, w: 0.883, h: 0.412 },
  "/images/stones/semi-precious/smoky-quartz/smoky-quartz-01-slab.webp": { x: 0.055, y: 0.278, w: 0.888, h: 0.367 },
  "/images/stones/semi-precious/white-quartz/white-quartz-01-slab.webp": { x: 0.05, y: 0.247, w: 0.9, h: 0.398 },
  "/images/stones/semi-precious/amazonite/amazonite-01-slab.webp": { x: 0.065, y: 0.242, w: 0.873, h: 0.403 },
  "/images/stones/semi-precious/amethyst/amethyst-01-slab-off.webp": { x: 0.065, y: 0.247, w: 0.872, h: 0.398 },
  "/images/stones/semi-precious/amethyst/amethyst-01-slab-on.webp": { x: 0.067, y: 0.247, w: 0.868, h: 0.398 },
  "/images/stones/semi-precious/apatite/apatite-01-slab.webp": { x: 0.068, y: 0.27, w: 0.865, h: 0.375 },
  "/images/stones/semi-precious/black-obsidian-with-golden/black-obsidian-with-golden-01-slab.webp": { x: 0.262, y: 0.05, w: 0.492, h: 0.76 },
  "/images/stones/semi-precious/malachite-flower/malachite-flower-01-slab.webp": { x: 0.068, y: 0.23, w: 0.872, h: 0.415 },
  "/images/stones/semi-precious/sodalite/sodalite-01-slab.webp": { x: 0.063, y: 0.257, w: 0.873, h: 0.388 },
  "/images/stones/semi-precious/green-aventurine/green-aventurine-01-slab.webp": { x: 0.068, y: 0.337, w: 0.868, h: 0.308 },
  "/images/stones/semi-precious/lapis-lazuli/lapis-lazuli-01-slab.webp": { x: 0.063, y: 0.297, w: 0.877, h: 0.348 },
  "/images/stones/semi-precious/malachite/malachite-01-slab.webp": { x: 0.067, y: 0.245, w: 0.872, h: 0.4 },
  "/images/stones/semi-precious/red-carnelian/red-carnelian-01-slab.webp": { x: 0.063, y: 0.258, w: 0.875, h: 0.387 },
  "/images/stones/semi-precious/septaria/septaria-01-slab.webp": { x: 0.065, y: 0.25, w: 0.875, h: 0.395 },
  "/images/stones/semi-precious/brazilian-crystal-agate/brazilian-crystal-agate-01-slab.webp": { x: 0.062, y: 0.278, w: 0.875, h: 0.367 },
  "/images/stones/semi-precious/brown-agate/brown-agate-01-slab.webp": { x: 0.063, y: 0.248, w: 0.875, h: 0.397 },
  "/images/stones/semi-precious/crystal-agate/crystal-agate-01-slab.webp": { x: 0.073, y: 0.258, w: 0.858, h: 0.387 },
  "/images/stones/semi-precious/earth-agate/earth-agate-01-slab-off.webp": { x: 0.063, y: 0.268, w: 0.882, h: 0.377 },
  "/images/stones/semi-precious/earth-agate/earth-agate-01-slab-on.webp": { x: 0.065, y: 0.268, w: 0.878, h: 0.377 },
  "/images/stones/semi-precious/grey-agate/grey-agate-01-slab.webp": { x: 0.07, y: 0.252, w: 0.873, h: 0.393 },
  "/images/stones/semi-precious/indian-blue-agate/indian-blue-agate-01-slab-illustrative.webp": { x: 0.065, y: 0.23, w: 0.867, h: 0.415 },
  "/images/stones/semi-precious/moss-agate/moss-agate-01-slab.webp": { x: 0.067, y: 0.253, w: 0.868, h: 0.392 },
  "/images/stones/semi-precious/natural-black-agate/natural-black-agate-01-slab-off-illustrative.webp": { x: 0.057, y: 0.26, w: 0.887, h: 0.385 },
  "/images/stones/semi-precious/natural-black-agate/natural-black-agate-01-slab-on.webp": { x: 0.058, y: 0.26, w: 0.883, h: 0.385 },
  "/images/stones/semi-precious/ruby-agate/ruby-agate-01-slab-off-illustrative.webp": { x: 0.072, y: 0.255, w: 0.858, h: 0.39 },
  "/images/stones/semi-precious/ruby-agate/ruby-agate-01-slab-on.webp": { x: 0.073, y: 0.255, w: 0.858, h: 0.39 },
  "/images/stones/semi-precious/desert-jasper/desert-jasper-01-slab.webp": { x: 0.083, y: 0.268, w: 0.842, h: 0.377 },
  "/images/stones/semi-precious/fancy-jasper/fancy-jasper-01-slab.webp": { x: 0.077, y: 0.23, w: 0.85, h: 0.415 },
  "/images/stones/semi-precious/hematite-strip-jasper/hematite-strip-jasper-01-slab.webp": { x: 0.267, y: 0.05, w: 0.47, h: 0.76 },
  "/images/stones/semi-precious/jamaican-jasper/jamaican-jasper-01-slab.webp": { x: 0.077, y: 0.233, w: 0.848, h: 0.412 },
  "/images/stones/semi-precious/mookaite-jasper/mookaite-jasper-01-slab.webp": { x: 0.077, y: 0.23, w: 0.848, h: 0.415 },
  "/images/stones/semi-precious/ocean-jasper/ocean-jasper-01-slab.webp": { x: 0.272, y: 0.05, w: 0.465, h: 0.76 },
  "/images/stones/semi-precious/red-jasper/red-jasper-01-slab.webp": { x: 0.068, y: 0.253, w: 0.87, h: 0.392 },
  "/images/stones/semi-precious/black-mother-of-pearl/black-mother-of-pearl-01-slab.webp": { x: 0.058, y: 0.243, w: 0.89, h: 0.402 },
  "/images/stones/semi-precious/super-white-mother-of-pearl/super-white-mother-of-pearl-01-slab.webp": { x: 0.058, y: 0.252, w: 0.883, h: 0.393 },
  "/images/stones/semi-precious/white-mother-of-pearl/white-mother-of-pearl-01-slab.webp": { x: 0.068, y: 0.278, w: 0.877, h: 0.367 },
  "/images/stones/semi-precious/blue-tiger-eye/blue-tiger-eye-01-slab.webp": { x: 0.058, y: 0.258, w: 0.887, h: 0.387 },
  "/images/stones/semi-precious/golden-tiger-eye/golden-tiger-eye-01-slab.webp": { x: 0.072, y: 0.273, w: 0.858, h: 0.372 },
  "/images/stones/semi-precious/red-tiger-eye/red-tiger-eye-01-slab.webp": { x: 0.26, y: 0.05, w: 0.487, h: 0.76 },
  "/images/stones/semi-precious/wild-tiger-eye/wild-tiger-eye-01-slab.webp": { x: 0.077, y: 0.23, w: 0.852, h: 0.415 },
  "/images/stones/semi-precious/black-petrified-wood-retro/black-petrified-wood-retro-01-slab.webp": { x: 0.06, y: 0.243, w: 0.887, h: 0.402 },
  "/images/stones/semi-precious/black-petrified-wood-round/black-petrified-wood-round-01-slab.webp": { x: 0.068, y: 0.25, w: 0.872, h: 0.395 },
  "/images/stones/semi-precious/brown-petrified-wood-retro/brown-petrified-wood-retro-01-slab.webp": { x: 0.062, y: 0.293, w: 0.877, h: 0.352 },
  "/images/stones/semi-precious/brown-petrified-wood-round/brown-petrified-wood-round-01-slab.webp": { x: 0.067, y: 0.278, w: 0.872, h: 0.367 },
  "/images/stones/alaska-beige-ils-172/alaska-beige-ils-172-slab.webp": { x: 0.19, y: 0.145, w: 0.67, h: 0.675 },
  "/images/stones/alaska-beige-ils-173/alaska-beige-ils-173-slab.webp": { x: 0.145, y: 0.175, w: 0.705, h: 0.645 },
  "/images/stones/alaska-beige-ils-181/alaska-beige-ils-181-slab.webp": { x: 0.115, y: 0.24, w: 0.77, h: 0.565 },
  "/images/stones/alaska-beige-ils-184/alaska-beige-ils-184-slab.webp": { x: 0.115, y: 0.24, w: 0.77, h: 0.565 },
  "/images/stones/alaska-beige-ils-186/alaska-beige-ils-186-slab.webp": { x: 0.145, y: 0.205, w: 0.7, h: 0.605 },
  "/images/stones/alaska-beige-ils-25371/alaska-beige-ils-25371-slab.webp": { x: 0.23, y: 0.145, w: 0.55, h: 0.675 },
  "/images/stones/alaska-beige-ils-25383/alaska-beige-ils-25383-slab.webp": { x: 0.22, y: 0.15, w: 0.555, h: 0.675 },
  "/images/stones/alaska-beige-ils-25401/alaska-beige-ils-25401-slab.webp": { x: 0.145, y: 0.23, w: 0.7, h: 0.575 },
  "/images/stones/alaska-beige-ils-329/alaska-beige-ils-329-slab.webp": { x: 0.205, y: 0.16, w: 0.605, h: 0.665 },
  "/images/stones/alaska-beige-ils-824/alaska-beige-ils-824-slab.webp": { x: 0.115, y: 0.175, w: 0.75, h: 0.65 },
  "/images/stones/alaska-beige-ils-8764/alaska-beige-ils-8764-slab.webp": { x: 0.18, y: 0.16, w: 0.65, h: 0.66 },
  "/images/stones/alaska-beige-ils-3928/alaska-beige-ils-3928-slab.webp": { x: 0.23, y: 0.155, w: 0.545, h: 0.665 },
  "/images/stones/artic-quartz-10247/artic-quartz-10247-slab.webp": { x: 0.115, y: 0.14, w: 0.765, h: 0.685 },
  "/images/stones/bianco-lassa-white-ils-29/bianco-lassa-white-ils-29-slab.webp": { x: 0.115, y: 0.2, w: 0.765, h: 0.625 },
  "/images/stones/blue-azul-3555/blue-azul-3555-slab.webp": { x: 0.135, y: 0.325, w: 0.75, h: 0.455 },
  "/images/stones/burberry-beige-sh-22233/burberry-beige-sh-22233-slab.webp": { x: 0.145, y: 0.155, w: 0.71, h: 0.67 },
  "/images/stones/burberry-exotica-3421/burberry-exotica-3421-slab.webp": { x: 0.12, y: 0.165, w: 0.735, h: 0.66 },
  "/images/stones/burberry-ultima-ks-86/burberry-ultima-ks-86-slab.webp": { x: 0.165, y: 0.155, w: 0.67, h: 0.665 },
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
