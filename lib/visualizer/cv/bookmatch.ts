import { BookmatchConfig, BookmatchVariantId } from "../types";
import { getVerifiedSlabCropBox } from "./slabCropBoxes";

export interface BookmatchVariantMeta {
  id: BookmatchVariantId;
  label: string;
  description: string;
  leftFlipH: boolean;
  leftFlipV: boolean;
  leftRotate90?: boolean;
  rightFlipH: boolean;
  rightFlipV: boolean;
  rightRotate90?: boolean;
  swapSlabs?: boolean;
}

/** 16 geometrically distinct two-slab bookmatch configurations */
export const BOOKMATCH_VARIANTS: BookmatchVariantMeta[] = [
  { id: "standard-lr", label: "Classic Open Book (L|R)", description: "Original left, horizontally mirrored right", leftFlipH: false, leftFlipV: false, rightFlipH: true, rightFlipV: false },
  { id: "reverse-lr", label: "Reverse Open Book (R|L)", description: "Mirrored left, original right", leftFlipH: true, leftFlipV: false, rightFlipH: false, rightFlipV: false },
  { id: "mirrored-tb", label: "Inverted Book (V-Flip)", description: "Both panels vertically inverted, L|R mirrored", leftFlipH: false, leftFlipV: true, rightFlipH: true, rightFlipV: true },
  { id: "reverse-tb", label: "Inverted Reverse", description: "Inverted V-axis with reversed seam", leftFlipH: true, leftFlipV: true, rightFlipH: false, rightFlipV: true },
  { id: "flip-both-lr", label: "Cross Symmetry A", description: "Original left vs 180-deg rotated right", leftFlipH: false, leftFlipV: false, rightFlipH: true, rightFlipV: true },
  { id: "rotated-180-mirror", label: "Cross Symmetry B", description: "180-deg rotated left vs original right", leftFlipH: true, leftFlipV: true, rightFlipH: false, rightFlipV: false },
  { id: "diagonal-book", label: "Diagonal Counter-Book", description: "Horizontally mirrored left vs vertically flipped right", leftFlipH: true, leftFlipV: false, rightFlipH: false, rightFlipV: true },
  { id: "vertical-split-lr", label: "Inverted Seam Fold", description: "Vertical fold seam along left-right center", leftFlipH: false, leftFlipV: true, rightFlipH: true, rightFlipV: false },
  { id: "chevron-up", label: "Chevron Peak", description: "Slabs rotated 90° forming upward diagonal peak", leftFlipH: false, leftFlipV: false, leftRotate90: true, rightFlipH: true, rightFlipV: false, rightRotate90: true },
  { id: "chevron-down", label: "Chevron Valley", description: "Slabs rotated 90° forming downward V-valley", leftFlipH: false, leftFlipV: true, leftRotate90: true, rightFlipH: true, rightFlipV: true, rightRotate90: true },
  { id: "butterfly-center", label: "Symmetric Butterfly", description: "Swapped halves uniting outer veins at center", leftFlipH: false, leftFlipV: false, rightFlipH: true, rightFlipV: false, swapSlabs: true },
  { id: "reverse-butterfly-split", label: "Outer Wing Spread", description: "Central veins flared toward outer edges", leftFlipH: true, leftFlipV: false, rightFlipH: false, rightFlipV: false, swapSlabs: true },
  { id: "quarter-turn-cw", label: "Rotated 90° Asymmetric A", description: "Left rotated 90°, right straight mirror", leftFlipH: false, leftFlipV: false, leftRotate90: true, rightFlipH: true, rightFlipV: false },
  { id: "quarter-turn-ccw", label: "Rotated 90° Asymmetric B", description: "Left straight, right rotated 90° mirrored", leftFlipH: false, leftFlipV: false, rightFlipH: true, rightFlipV: false, rightRotate90: true },
  { id: "open-vein-spread", label: "Twin Vertical Mirror", description: "Identical orientation vertical book-flow", leftFlipH: false, leftFlipV: false, rightFlipH: false, rightFlipV: true },
  { id: "closed-vein-converge", label: "Opposing Twin Mirror", description: "Mirrored left vs opposite twin flip", leftFlipH: true, leftFlipV: false, rightFlipH: true, rightFlipV: true },
];

const slabCropCache = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

/**
 * Automatically detects and crops INTIOSS warehouse showroom framing (ceiling lights, rafters,
 * wooden easel blocks, aisle racks, corner notches) when given a full stockyard photograph,
 * while preserving 100% of pure unframed customer stone textures verbatim.
 */
export function extractPureSlabCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const cached = slabCropCache.get(img);
  if (cached) return cached;

  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;

  const probeW = 128;
  const probeH = 128;
  const probe = document.createElement("canvas");
  probe.width = probeW;
  probe.height = probeH;
  const pctx = probe.getContext("2d");

  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  // 1. Authoritative lookup for all verified catalog slab photographs (zero background leakage).
  const verifiedBox = getVerifiedSlabCropBox(img.src || img.getAttribute("src") || "");
  if (verifiedBox) {
    sx = Math.round(iw * verifiedBox.x);
    sy = Math.round(ih * verifiedBox.y);
    sw = Math.max(1, Math.round(iw * verifiedBox.w));
    sh = Math.max(1, Math.round(ih * verifiedBox.h));
  } else if (pctx) {
    // 2. Upgraded 4-sided dynamic fallback heuristic for custom / uncatalogued stockyard photos.
    pctx.drawImage(img, 0, 0, probeW, probeH);
    const data = pctx.getImageData(0, 0, probeW, probeH).data;

    // Inspect top 24% band for warehouse rafters (< 55 lum) + bright fluorescent ceiling fixtures (> 235 lum)
    let roofHits = 0;
    for (let y = 0; y < 22; y++) {
      let darkCount = 0;
      let brightCount = 0;
      for (let x = 8; x < probeW - 8; x++) {
        const idx = (y * probeW + x) * 4;
        const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        if (lum < 58) darkCount++;
        if (lum > 238) brightCount++;
      }
      if (darkCount > 12 && brightCount >= 2) roofHits++;
    }

    const isStockyardUrl = /-slab\.(png|jpg|jpeg|webp)$/i.test(img.src || "");
    if (roofHits >= 2 || isStockyardUrl) {
      const lumAt = (x: number, y: number) => {
        const idx = (y * probeW + x) * 4;
        return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      };

      // Dynamic TOP scan (no hard 0.24 cap so wide/low slabs like ILS-8058 stay completely clean)
      const colXs = [0.22, 0.34, 0.46, 0.54, 0.66, 0.78].map((f) => Math.round(probeW * f));
      let detectedTopRow = 12;
      for (const cx of colXs) {
        for (let y = 4; y <= Math.round(probeH * 0.4); y++) {
          const lum = lumAt(cx, y);
          if (lum < 62 || lum > 240) {
            if (y + 1 > detectedTopRow) detectedTopRow = y + 1;
          } else if (y > 16) {
            break;
          }
        }
      }

      // Compute baseline horizontal stripe energy across slab interior (warehouse racks show repeating vertical stripes)
      let midEnergy = 0;
      let midCnt = 0;
      for (let y = Math.round(probeH * 0.36); y < Math.round(probeH * 0.66); y++) {
        for (let x = Math.round(probeW * 0.35); x < Math.round(probeW * 0.65); x++) {
          midEnergy += Math.abs(lumAt(x + 1, y) - lumAt(x - 1, y));
          midCnt++;
        }
      }
      const stoneEdgeBase = midEnergy / Math.max(1, midCnt);

      const colEnergy = (x: number) => {
        let sum = 0;
        let cnt = 0;
        for (let y = Math.round(probeH * 0.34); y < Math.round(probeH * 0.68); y++) {
          sum += Math.abs(lumAt(Math.min(probeW - 1, x + 1), y) - lumAt(Math.max(0, x - 1), y));
          cnt++;
        }
        return sum / Math.max(1, cnt);
      };

      // Dynamic LEFT scan inward past rack aisles / steel pillars
      let leftCol = Math.round(probeW * 0.12);
      for (let x = 2; x <= Math.round(probeW * 0.28); x++) {
        if (colEnergy(x) > Math.max(12, stoneEdgeBase * 1.85)) {
          leftCol = Math.max(leftCol, x + 2);
        }
      }

      // Dynamic RIGHT scan inward past rack aisles / steel pillars
      let rightCol = Math.round(probeW * 0.88);
      for (let x = probeW - 3; x >= Math.round(probeW * 0.72); x--) {
        if (colEnergy(x) > Math.max(12, stoneEdgeBase * 1.85)) {
          rightCol = Math.min(rightCol, x - 2);
        }
      }

      // Compute concrete floor reference from bottom band and scan upward
      let floorR = 0;
      let floorG = 0;
      let floorB = 0;
      let floorCnt = 0;
      for (let x = 20; x < probeW - 20; x++) {
        const idx = (Math.round(probeH * 0.96) * probeW + x) * 4;
        floorR += data[idx];
        floorG += data[idx + 1];
        floorB += data[idx + 2];
        floorCnt++;
      }
      floorR /= Math.max(1, floorCnt);
      floorG /= Math.max(1, floorCnt);
      floorB /= Math.max(1, floorCnt);

      let minBotRow = Math.round(probeH * 0.84);
      for (let cx = leftCol + 4; cx <= rightCol - 4; cx += 2) {
        let colBot = Math.round(probeH * 0.96);
        for (let y = Math.round(probeH * 0.96); y >= Math.round(probeH * 0.64); y--) {
          const idx = (y * probeW + cx) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const diffFloor =
            Math.abs(r - floorR) + Math.abs(g - floorG) + Math.abs(b - floorB);
          const isWoodBlock = r >= g && r - b >= 8 && lum < 165;
          const isFloorOrShadow =
            (diffFloor < 45 && sat < 22) ||
            (y > Math.round(probeH * 0.68) && lum < 88);
          if (isFloorOrShadow || isWoodBlock) {
            colBot = y;
          } else {
            break;
          }
        }
        if (colBot < minBotRow) minBotRow = colBot;
      }

      const topFrac = Math.min(0.38, Math.max(0.1, (detectedTopRow + 4) / probeH));
      const botFrac = Math.max(topFrac + 0.36, Math.min(0.84, (minBotRow - 5) / probeH));
      const leftFrac = Math.min(0.28, Math.max(0.1, leftCol / probeW + 0.02));
      const rightFrac = Math.max(0.72, Math.min(0.9, rightCol / probeW - 0.02));

      sx = Math.round(iw * leftFrac);
      sy = Math.round(ih * topFrac);
      sw = Math.max(1, Math.round(iw * (rightFrac - leftFrac)));
      sh = Math.max(1, Math.round(ih * (botFrac - topFrac)));
    }
  }

  const out = document.createElement("canvas");
  out.width = sw;
  out.height = sh;
  const octx = out.getContext("2d");
  if (octx) {
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  }
  slabCropCache.set(img, out);
  return out;
}

function drawTransformedPanel(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  opts: { flipH?: boolean; flipV?: boolean; rotate90?: boolean }
) {
  ctx.save();
  ctx.translate(dx + dw / 2, dy + dh / 2);
  ctx.scale(opts.flipH ? -1 : 1, opts.flipV ? -1 : 1);
  if (opts.rotate90) {
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, -dh / 2, -dw / 2, dh, dw);
  } else {
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  }
  ctx.restore();
}

/**
 * Generates an authoritative Bookmatch tile canvas directly from the real INTIOSS slab texture.
 * Never fabricates or smoothes natural stone veins.
 */
export function createBookmatchTileCanvas(
  img: HTMLImageElement,
  bookmatch: BookmatchConfig,
  tileSize = 1024
): HTMLCanvasElement {
  const slabSrc = extractPureSlabCanvas(img);
  const canvas = document.createElement("canvas");
  canvas.width = tileSize;
  canvas.height = tileSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const variant =
    BOOKMATCH_VARIANTS.find((v) => v.id === bookmatch.variantId) || BOOKMATCH_VARIANTS[0];

  const half = tileSize / 2;
  const seamPx = 1;

  if (!bookmatch.enabled || bookmatch.mode === "none") {
    ctx.drawImage(slabSrc, 0, 0, tileSize, tileSize);
    return canvas;
  }

  if (bookmatch.mode === "2-slab-h") {
    const leftOpts = variant.swapSlabs
      ? { flipH: variant.rightFlipH, flipV: variant.rightFlipV, rotate90: variant.rightRotate90 }
      : { flipH: variant.leftFlipH, flipV: variant.leftFlipV, rotate90: variant.leftRotate90 };
    const rightOpts = variant.swapSlabs
      ? { flipH: variant.leftFlipH, flipV: variant.leftFlipV, rotate90: variant.leftRotate90 }
      : { flipH: variant.rightFlipH, flipV: variant.rightFlipV, rotate90: variant.rightRotate90 };

    drawTransformedPanel(ctx, slabSrc, 0, 0, half, tileSize, {
      flipH: Boolean(leftOpts.flipH) !== bookmatch.flipHorizontal,
      flipV: Boolean(leftOpts.flipV) !== bookmatch.flipVertical,
      rotate90: leftOpts.rotate90,
    });
    drawTransformedPanel(ctx, slabSrc, half, 0, half, tileSize, {
      flipH: Boolean(rightOpts.flipH) !== bookmatch.flipHorizontal,
      flipV: Boolean(rightOpts.flipV) !== bookmatch.flipVertical,
      rotate90: rightOpts.rotate90,
    });
    ctx.fillStyle = "rgba(40, 32, 28, 0.25)";
    ctx.fillRect(half - seamPx / 2, 0, seamPx, tileSize);
    return canvas;
  }

  if (bookmatch.mode === "2-slab-v") {
    drawTransformedPanel(ctx, slabSrc, 0, 0, tileSize, half, {
      flipH: bookmatch.flipHorizontal,
      flipV: bookmatch.flipVertical,
    });
    drawTransformedPanel(ctx, slabSrc, 0, half, tileSize, half, {
      flipH: bookmatch.flipHorizontal,
      flipV: !bookmatch.flipVertical,
    });
    ctx.fillStyle = "rgba(40, 32, 28, 0.25)";
    ctx.fillRect(0, half - seamPx / 2, tileSize, seamPx);
    return canvas;
  }

  // 4-Slab Quadrant modes (5 distinct, mathematically seamless mirror matrices)
  type QuadSpec = { x: number; y: number; fh: boolean; fv: boolean; rot: boolean };
  let quads: QuadSpec[];

  switch (bookmatch.mode) {
    case "4-slab-reverse-butterfly":
      // Top-right corner of the slab meets at the center
      quads = [
        { x: 0, y: 0, fh: false, fv: true, rot: false },
        { x: half, y: 0, fh: true, fv: true, rot: false },
        { x: 0, y: half, fh: false, fv: false, rot: false },
        { x: half, y: half, fh: true, fv: false, rot: false },
      ];
      break;
    case "4-slab-open-book":
      // Bottom-left corner of the slab meets at the center
      quads = [
        { x: 0, y: 0, fh: true, fv: false, rot: false },
        { x: half, y: 0, fh: false, fv: false, rot: false },
        { x: 0, y: half, fh: true, fv: true, rot: false },
        { x: half, y: half, fh: false, fv: true, rot: false },
      ];
      break;
    case "4-slab-diamond":
      // Top-left corner of the slab meets at the center
      quads = [
        { x: 0, y: 0, fh: true, fv: true, rot: false },
        { x: half, y: 0, fh: false, fv: true, rot: false },
        { x: 0, y: half, fh: true, fv: false, rot: false },
        { x: half, y: half, fh: false, fv: false, rot: false },
      ];
      break;
    case "4-slab-cross-book":
      // All four slabs rotated 90° and mirrored across both vertical & horizontal cross seams
      quads = [
        { x: 0, y: 0, fh: false, fv: false, rot: true },
        { x: half, y: 0, fh: true, fv: false, rot: true },
        { x: 0, y: half, fh: false, fv: true, rot: true },
        { x: half, y: half, fh: true, fv: true, rot: true },
      ];
      break;
    case "4-slab-butterfly":
    default:
      // Bottom-right corner of the slab meets at the center
      quads = [
        { x: 0, y: 0, fh: false, fv: false, rot: false },
        { x: half, y: 0, fh: true, fv: false, rot: false },
        { x: 0, y: half, fh: false, fv: true, rot: false },
        { x: half, y: half, fh: true, fv: true, rot: false },
      ];
      break;
  }

  quads.forEach((q, idx) => {
    const ordered = quads[bookmatch.slabOrder?.[idx] ?? idx] || q;
    drawTransformedPanel(ctx, slabSrc, q.x, q.y, half, half, {
      flipH: ordered.fh !== bookmatch.flipHorizontal,
      flipV: ordered.fv !== bookmatch.flipVertical,
      rotate90: ordered.rot,
    });
  });

  ctx.fillStyle = "rgba(40, 32, 28, 0.22)";
  ctx.fillRect(half - 0.5, 0, 1, tileSize);
  ctx.fillRect(0, half - 0.5, tileSize, 1);

  return canvas;
}
