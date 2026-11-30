import { PerspectiveQuad, Point2D, SurfaceType, VisualizerApplicationType } from "../types";

function computeSobelMagnitude(data: Uint8ClampedArray, w: number, h: number): Float32Array {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    gray[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  }

  const mag = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -gray[i - w - 1] +
        gray[i - w + 1] -
        2 * gray[i - 1] +
        2 * gray[i + 1] -
        gray[i + w - 1] +
        gray[i + w + 1];
      const gy =
        -gray[i - w - 1] -
        2 * gray[i - w] -
        gray[i - w + 1] +
        gray[i + w - 1] +
        2 * gray[i + w] +
        gray[i + w + 1];
      mag[i] = Math.hypot(gx, gy);
    }
  }
  return mag;
}

/**
 * Separable box blur on RGBA buffer so internal marble veins, grout lines, and micro-texture
 * are smoothed into the dominant architectural plane before edge/region growing.
 */
function boxBlurRGBA(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number
): Uint8ClampedArray {
  if (radius < 1) return data;
  const total = w * h;
  const temp = new Uint8ClampedArray(total * 4);
  const out = new Uint8ClampedArray(total * 4);

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    const row = y * w;
    for (let x = 0; x < Math.min(radius, w); x++) {
      const p = (row + x) * 4;
      sr += data[p]; sg += data[p + 1]; sb += data[p + 2]; cnt++;
    }
    for (let x = 0; x < w; x++) {
      const ax = x + radius;
      if (ax < w) {
        const p = (row + ax) * 4;
        sr += data[p]; sg += data[p + 1]; sb += data[p + 2]; cnt++;
      }
      const rx = x - radius - 1;
      if (rx >= 0) {
        const p = (row + rx) * 4;
        sr -= data[p]; sg -= data[p + 1]; sb -= data[p + 2]; cnt--;
      }
      const o = (row + x) * 4;
      temp[o] = Math.round(sr / cnt);
      temp[o + 1] = Math.round(sg / cnt);
      temp[o + 2] = Math.round(sb / cnt);
      temp[o + 3] = 255;
    }
  }

  // Vertical pass
  for (let x = 0; x < w; x++) {
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (let y = 0; y < Math.min(radius, h); y++) {
      const p = (y * w + x) * 4;
      sr += temp[p]; sg += temp[p + 1]; sb += temp[p + 2]; cnt++;
    }
    for (let y = 0; y < h; y++) {
      const ay = y + radius;
      if (ay < h) {
        const p = (ay * w + x) * 4;
        sr += temp[p]; sg += temp[p + 1]; sb += temp[p + 2]; cnt++;
      }
      const ry = y - radius - 1;
      if (ry >= 0) {
        const p = (ry * w + x) * 4;
        sr -= temp[p]; sg -= temp[p + 1]; sb -= temp[p + 2]; cnt--;
      }
      const o = (y * w + x) * 4;
      out[o] = Math.round(sr / cnt);
      out[o + 1] = Math.round(sg / cnt);
      out[o + 2] = Math.round(sb / cnt);
      out[o + 3] = 255;
    }
  }

  return out;
}

/**
 * Morphological closing (dilate then erode) to bridge marble veins and tile grout lines.
 */
function morphCloseMask(
  mask: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number
): Uint8ClampedArray {
  if (radius < 1) return mask;
  const dilated = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let on = 0;
      for (let dy = -radius; dy <= radius && !on; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          if (nx >= 0 && nx < w && mask[ny * w + nx] > 127) {
            on = 255;
            break;
          }
        }
      }
      dilated[y * w + x] = on;
    }
  }

  const closed = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let on = 255;
      for (let dy = -radius; dy <= radius && on; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) { on = 0; break; }
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w || dilated[ny * w + nx] <= 127) {
            on = 0;
            break;
          }
        }
      }
      closed[y * w + x] = on;
    }
  }
  return closed;
}

/**
 * Fills small enclosed interior holes (caused by dark marble veins or bright reflections)
 * while preserving large foreground objects (sofas, tables, planters, fire pits) and exterior regions.
 */
function fillEnclosedHoles(
  mask: Uint8ClampedArray,
  w: number,
  h: number,
  maxHoleRatio = 0.03
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(mask);
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  const maxHolePixels = Math.round(w * h * maxHoleRatio);

  for (let i = 0; i < w * h; i++) {
    if (out[i] > 127 || visited[i]) continue;

    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    visited[i] = 1;
    let touchesTopOrSideWall = false;

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      if (y === 0 || (y < h * 0.65 && (x === 0 || x === w - 1))) {
        touchesTopOrSideWall = true;
      }

      const n0 = x > 0 ? idx - 1 : -1;
      const n1 = x < w - 1 ? idx + 1 : -1;
      const n2 = y > 0 ? idx - w : -1;
      const n3 = y < h - 1 ? idx + w : -1;

      if (n0 >= 0 && !visited[n0] && out[n0] <= 127) { visited[n0] = 1; queue[tail++] = n0; }
      if (n1 >= 0 && !visited[n1] && out[n1] <= 127) { visited[n1] = 1; queue[tail++] = n1; }
      if (n2 >= 0 && !visited[n2] && out[n2] <= 127) { visited[n2] = 1; queue[tail++] = n2; }
      if (n3 >= 0 && !visited[n3] && out[n3] <= 127) { visited[n3] = 1; queue[tail++] = n3; }
    }

    if (!touchesTopOrSideWall && tail <= maxHolePixels) {
      for (let k = 0; k < tail; k++) {
        out[queue[k]] = 255;
      }
    }
  }

  return out;
}

function fillPolygonValue(
  polygon: Point2D[],
  w: number,
  h: number,
  mask: Uint8ClampedArray,
  val: number
) {
  if (polygon.length < 3) return;
  const pts = polygon.map((p) => ({ x: p.x * w, y: p.y * h }));
  const ys = pts.map((p) => p.y);
  const minY = Math.max(0, Math.floor(Math.min(...ys)));
  const maxY = Math.min(h - 1, Math.ceil(Math.max(...ys)));

  for (let y = minY; y <= maxY; y++) {
    const intersections: number[] = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const yi = pts[i].y;
      const yj = pts[j].y;
      const xi = pts[i].x;
      const xj = pts[j].x;
      if ((yi <= y && y < yj) || (yj <= y && y < yi)) {
        const xInt = xi + ((y - yi) * (xj - xi)) / (yj - yi);
        intersections.push(xInt);
      }
    }
    intersections.sort((a, b) => a - b);
    for (let k = 0; k < intersections.length - 1; k += 2) {
      const xStart = Math.max(0, Math.ceil(intersections[k]));
      const xEnd = Math.min(w - 1, Math.floor(intersections[k + 1]));
      const rowOff = y * w;
      for (let x = xStart; x <= xEnd; x++) {
        mask[rowOff + x] = val;
      }
    }
  }
}

/**
 * Rasterizes normalized 0..1 polygon points into a Uint8ClampedArray mask (0..255),
 * subtracts optional furniture/fixture hole polygons, and applies gentle edge feathering.
 */
export function rasterizePolygonMask(
  polygon: Point2D[],
  w: number,
  h: number,
  excludePolygons?: Point2D[][],
  feather = true
): Uint8ClampedArray {
  const mask = new Uint8ClampedArray(w * h);
  fillPolygonValue(polygon, w, h, mask, 255);

  if (excludePolygons && excludePolygons.length > 0) {
    for (const hole of excludePolygons) {
      fillPolygonValue(hole, w, h, mask, 0);
    }
  }

  if (!feather || w < 16 || h < 16) return mask;

  // Apply gentle 1px boundary feathering ONLY at mask edges so interior stays opaque (255)
  const out = new Uint8ClampedArray(mask);
  for (let y = 1; y < h - 1; y++) {
    const r = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = r + x;
      const n0 = mask[idx - 1];
      const n1 = mask[idx + 1];
      const n2 = mask[idx - w];
      const n3 = mask[idx + w];
      if (n0 !== mask[idx] || n1 !== mask[idx] || n2 !== mask[idx] || n3 !== mask[idx]) {
        const avg = Math.round(
          (mask[idx] * 2 +
            n0 +
            n1 +
            n2 +
            n3 +
            mask[idx - w - 1] +
            mask[idx - w + 1] +
            mask[idx + w - 1] +
            mask[idx + w + 1]) /
            10
        );
        out[idx] = avg;
      }
    }
  }
  return out;
}

/** Computes a bounding quad around active mask pixels for perspective projection */
export function computeQuadFromMask(mask: Uint8ClampedArray, w: number, h: number): PerspectiveQuad {
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  let count = 0;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (mask[row + x] > 127) {
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (count === 0) {
    return [
      { x: 0.15, y: 0.2 },
      { x: 0.85, y: 0.2 },
      { x: 0.85, y: 0.8 },
      { x: 0.15, y: 0.8 },
    ];
  }

  // Sample top row left/right & bottom row left/right to estimate slight perspective trapezoid
  const findSpanAtY = (targetY: number) => {
    const yClamped = Math.min(h - 1, Math.max(0, Math.round(targetY)));
    let l = maxX;
    let r = minX;
    for (let x = minX; x <= maxX; x++) {
      if (mask[yClamped * w + x] > 127) {
        if (x < l) l = x;
        if (x > r) r = x;
      }
    }
    return l <= r ? { l, r } : { l: minX, r: maxX };
  };

  const spanTop = findSpanAtY(minY + (maxY - minY) * 0.08);
  const spanBot = findSpanAtY(minY + (maxY - minY) * 0.92);

  return [
    { x: spanTop.l / w, y: minY / h },
    { x: spanTop.r / w, y: minY / h },
    { x: spanBot.r / w, y: maxY / h },
    { x: spanBot.l / w, y: maxY / h },
  ];
}

/**
 * Downsamples an ImageData to maxDim on its longest side for ultra-fast CV segmentation (~20ms),
 * and upsamples a binary mask back to (dstW, dstH) with 1px boundary feathering.
 */
function downsampleImageData(imageData: ImageData, maxDim = 320): ImageData {
  const { width: w, height: h, data } = imageData;
  if (Math.max(w, h) <= maxDim) return imageData;
  const scale = maxDim / Math.max(w, h);
  const dw = Math.max(16, Math.round(w * scale));
  const dh = Math.max(16, Math.round(h * scale));
  const out = new Uint8ClampedArray(dw * dh * 4);
  for (let y = 0; y < dh; y++) {
    const sy = Math.min(h - 1, Math.floor((y / dh) * h));
    for (let x = 0; x < dw; x++) {
      const sx = Math.min(w - 1, Math.floor((x / dw) * w));
      const si = (sy * w + sx) * 4;
      const di = (y * dw + x) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = 255;
    }
  }
  return { width: dw, height: dh, data: out } as ImageData;
}

function upsampleMask(
  srcMask: Uint8ClampedArray,
  sw: number,
  sh: number,
  dw: number,
  dh: number
): Uint8ClampedArray {
  if (sw === dw && sh === dh) return srcMask;
  const out = new Uint8ClampedArray(dw * dh);
  for (let y = 0; y < dh; y++) {
    const fy = (y / dh) * (sh - 1);
    const y0 = Math.floor(fy);
    const y1 = Math.min(sh - 1, y0 + 1);
    const wy = fy - y0;
    for (let x = 0; x < dw; x++) {
      const fx = (x / dw) * (sw - 1);
      const x0 = Math.floor(fx);
      const x1 = Math.min(sw - 1, x0 + 1);
      const wx = fx - x0;
      const v =
        srcMask[y0 * sw + x0] * (1 - wx) * (1 - wy) +
        srcMask[y0 * sw + x1] * wx * (1 - wy) +
        srcMask[y1 * sw + x0] * (1 - wx) * wy +
        srcMask[y1 * sw + x1] * wx * wy;
      // Keep interior crisp (255) and only feather transitions
      out[y * dw + x] = v >= 200 ? 255 : v <= 55 ? 0 : Math.round(v);
    }
  }
  return out;
}

/**
 * Texture-Invariant Edge-Aware Surface Segmentation.
 * Runs at <= 320px working resolution for <20ms responsiveness, smooths internal marble veins
 * before edge/region growing, closes vein gaps, fills enclosed holes, and upsamples cleanly.
 */
export function smartWandSegment(
  imageData: ImageData,
  normX: number,
  normY: number,
  colorTolerance = 42,
  edgeBarrier = 115
): { mask: Uint8ClampedArray; quad: PerspectiveQuad; coverageRatio: number } {
  const { width: origW, height: origH } = imageData;
  const work = downsampleImageData(imageData, 320);
  const { width: w, height: h, data } = work;

  const sx = Math.min(w - 1, Math.max(0, Math.round(normX * w)));
  const sy = Math.min(h - 1, Math.max(0, Math.round(normY * h)));

  const blurRadius = Math.max(2, Math.round(Math.min(w, h) * 0.012));
  const smoothed = boxBlurRGBA(data, w, h, blurRadius);
  const edges = computeSobelMagnitude(smoothed, w, h);
  const mask = new Uint8ClampedArray(w * h);
  const visited = new Uint8Array(w * h);

  // Local 3x3 average seed color on smoothed buffer
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let samples = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = Math.min(w - 1, Math.max(0, sx + dx));
      const ny = Math.min(h - 1, Math.max(0, sy + dy));
      const p = (ny * w + nx) * 4;
      sr += smoothed[p];
      sg += smoothed[p + 1];
      sb += smoothed[p + 2];
      samples++;
    }
  }
  sr /= samples;
  sg /= samples;
  sb /= samples;

  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const seedIdx = sy * w + sx;
  queue[tail++] = seedIdx;
  visited[seedIdx] = 1;
  mask[seedIdx] = 255;

  const maxDistSq = colorTolerance * colorTolerance * 3.4;

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;

    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x < w - 1 ? idx + 1 : -1,
      y > 0 ? idx - w : -1,
      y < h - 1 ? idx + w : -1,
    ];

    for (let k = 0; k < 4; k++) {
      const nIdx = neighbors[k];
      if (nIdx < 0 || visited[nIdx]) continue;
      visited[nIdx] = 1;

      if (edges[nIdx] > edgeBarrier) continue;

      const p = nIdx * 4;
      const dr = smoothed[p] - sr;
      const dg = smoothed[p + 1] - sg;
      const db = smoothed[p + 2] - sb;
      const distSq = dr * dr + dg * dg + db * db;

      const cp = idx * 4;
      const stepDist =
        Math.abs(smoothed[p] - smoothed[cp]) +
        Math.abs(smoothed[p + 1] - smoothed[cp + 1]) +
        Math.abs(smoothed[p + 2] - smoothed[cp + 2]);

      if (distSq <= maxDistSq && stepDist < colorTolerance * 2.4) {
        mask[nIdx] = 255;
        queue[tail++] = nIdx;
      }
    }
  }

  // Bridge vein gaps and fill enclosed vein/reflection holes
  const closeRadius = Math.max(1, Math.round(Math.min(w, h) * 0.008));
  const closed = morphCloseMask(mask, w, h, closeRadius);
  const cleanedWork = fillEnclosedHoles(closed, w, h, 0.025);

  let finalCount = 0;
  for (let i = 0; i < cleanedWork.length; i++) {
    if (cleanedWork[i] > 127) finalCount++;
  }

  const fullMask = upsampleMask(cleanedWork, w, h, origW, origH);

  return {
    mask: fullMask,
    quad: computeQuadFromMask(cleanedWork, w, h),
    coverageRatio: finalCount / (w * h),
  };
}

/** Paint/erase brush onto raster mask */
export function applyBrushToMask(
  mask: Uint8ClampedArray,
  w: number,
  h: number,
  normX: number,
  normY: number,
  radiusPx: number,
  mode: "add" | "erase"
): Uint8ClampedArray {
  const next = new Uint8ClampedArray(mask);
  const cx = Math.round(normX * w);
  const cy = Math.round(normY * h);
  const r2 = radiusPx * radiusPx;
  const val = mode === "add" ? 255 : 0;

  const yMin = Math.max(0, cy - radiusPx);
  const yMax = Math.min(h - 1, cy + radiusPx);
  const xMin = Math.max(0, cx - radiusPx);
  const xMax = Math.min(w - 1, cx + radiusPx);

  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        next[y * w + x] = val;
      }
    }
  }
  return next;
}

/** Dilates (expands) or erodes (shrinks) a binary mask by 2px radius */
export function morphMask(
  mask: Uint8ClampedArray,
  w: number,
  h: number,
  op: "dilate" | "erode"
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(mask.length);
  const radius = 2;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let result = op === "dilate" ? 0 : 255;
      for (let dy = -radius; dy <= radius; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const v = mask[ny * w + nx];
          if (op === "dilate" && v > 127) {
            result = 255;
            break;
          }
          if (op === "erode" && v <= 127) {
            result = 0;
            break;
          }
        }
        if ((op === "dilate" && result === 255) || (op === "erode" && result === 0)) {
          break;
        }
      }
      out[y * w + x] = result;
    }
  }
  return out;
}

export interface DetectedPlaneCandidate {
  id: string;
  label: string;
  surfaceType: SurfaceType;
  application: VisualizerApplicationType;
  mask: Uint8ClampedArray;
  quad: PerspectiveQuad;
  polygon: Point2D[];
  confidence: number;
}

/**
 * Detects whether a candidate mask in the upper portion of an image is likely sky
 * (e.g. bright blue/cyan or uniform bright overcast touching the top edge) so sky is never labeled as wall.
 */
export function isSkyLikeRegion(
  imageData: ImageData,
  mask: Uint8ClampedArray
): boolean {
  const { width: w, height: h, data } = imageData;
  let maskedCount = 0;
  let skyPixelCount = 0;
  let topEdgeCount = 0;
  let ySum = 0;

  const topLimit = Math.max(2, Math.round(h * 0.04));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (mask[i] <= 127) continue;
      maskedCount++;
      ySum += y;
      if (y < topLimit) topEdgeCount++;

      const p = i * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      const isBlueSky = b > r * 1.07 && b >= g * 0.96 && lum > 130;
      const isOvercastSky = lum > 218 && Math.abs(r - g) < 16 && Math.abs(g - b) < 18;
      if (isBlueSky || isOvercastSky) {
        skyPixelCount++;
      }
    }
  }

  if (maskedCount === 0) return false;
  const avgNormY = ySum / maskedCount / h;
  const skyRatio = skyPixelCount / maskedCount;
  const touchesTop = topEdgeCount > w * 0.03;

  return touchesTop && avgNormY < 0.42 && skyRatio > 0.45;
}

/**
 * Automatic CV Surface Plane Proposal for uploaded rooms.
 * Application-aware seeding with sky rejection and honest confidence scores.
 */
export function detectRoomSurfacePlanes(
  imageData: ImageData,
  targetApplication?: VisualizerApplicationType
): { candidates: DetectedPlaneCandidate[]; overallConfidence: number } {
  const origW = imageData.width;
  const origH = imageData.height;
  const work = downsampleImageData(imageData, 320);
  const w = work.width;
  const h = work.height;

  const candidates: DetectedPlaneCandidate[] = [];
  const wantsFloor =
    !targetApplication ||
    /floor|bathroom|staircase/i.test(targetApplication);
  const wantsWall =
    !targetApplication ||
    /wall|cladding|facade|fireplace|backsplash|backlit|bathroom/i.test(targetApplication);
  const wantsCounter =
    Boolean(targetApplication && /counter|table|vanity|reception/i.test(targetApplication));

  if (wantsFloor) {
    // Multi-seed horizontal sweep strictly in the lower floor zone (y >= 0.80)
    const floorSeeds: [number, number][] = [
      [0.5, 0.86],
      [0.32, 0.84],
      [0.68, 0.84],
      [0.2, 0.89],
      [0.8, 0.89],
    ];
    const unionMask = new Uint8ClampedArray(w * h);
    let hasAnyFloor = false;
    const minFloorRowLimit = Math.round(h * 0.46);

    for (const [sx, sy] of floorSeeds) {
      const probe = smartWandSegment(work, sx, sy, 44, 125);
      if (
        probe.coverageRatio >= 0.03 &&
        probe.coverageRatio <= 0.65 &&
        !isSkyLikeRegion(work, probe.mask)
      ) {
        // Reject probes that leak high into walls/ceiling (more than 15% above horizon)
        let aboveHorizon = 0;
        let totalOn = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (probe.mask[y * w + x] > 127) {
              totalOn++;
              if (y < minFloorRowLimit) aboveHorizon++;
            }
          }
        }
        if (totalOn > 0 && aboveHorizon / totalOn > 0.15) continue;

        hasAnyFloor = true;
        for (let y = minFloorRowLimit; y < h; y++) {
          const rowOff = y * w;
          for (let x = 0; x < w; x++) {
            if (probe.mask[rowOff + x] > 127) unionMask[rowOff + x] = 255;
          }
        }
      }
    }

    if (hasAnyFloor) {
      const closeR = Math.max(2, Math.round(Math.min(w, h) * 0.01));
      const closed = morphCloseMask(unionMask, w, h, closeR);
      const finalFloorWork = fillEnclosedHoles(closed, w, h, 0.035);

      let floorPixels = 0;
      let minFloorY = h;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (finalFloorWork[y * w + x] > 127) {
            floorPixels++;
            if (y < minFloorY) minFloorY = y;
          }
        }
      }
      const totalCoverage = floorPixels / (w * h);
      const topY = Math.max(0.38, Math.min(0.75, minFloorY / h));
      const floorQuad: PerspectiveQuad = [
        { x: 0.16, y: topY },
        { x: 0.84, y: topY },
        { x: 1.16, y: 1.02 },
        { x: -0.16, y: 1.02 },
      ];

      if (totalCoverage >= 0.05) {
        candidates.push({
          id: `surf-auto-floor-${Date.now()}`,
          label: "Detected Floor Plane",
          surfaceType: "Floor",
          application:
            targetApplication && /floor|bathroom|staircase/i.test(targetApplication)
              ? targetApplication
              : "Flooring",
          mask: upsampleMask(finalFloorWork, w, h, origW, origH),
          quad: floorQuad,
          polygon: [...floorQuad],
          confidence: Number(Math.min(0.95, 0.5 + totalCoverage * 1.3).toFixed(2)),
        });
      }
    }
  }

  if (wantsWall) {
    // Seed at mid-height (0.42-0.48) rather than top (0.28) to avoid sky/ceiling
    const wallSeeds: [number, number][] = [
      [0.32, 0.45],
      [0.68, 0.45],
      [0.5, 0.38],
    ];
    let bestWall: ReturnType<typeof smartWandSegment> | null = null;
    for (const [sx, sy] of wallSeeds) {
      const probe = smartWandSegment(imageData, sx, sy, 34, 110);
      if (
        probe.coverageRatio >= 0.04 &&
        probe.coverageRatio <= 0.65 &&
        !isSkyLikeRegion(imageData, probe.mask) &&
        (!bestWall || probe.coverageRatio > bestWall.coverageRatio)
      ) {
        bestWall = probe;
      }
    }

    if (bestWall) {
      candidates.push({
        id: `surf-auto-wall-${Date.now() + 1}`,
        label: "Detected Architectural Wall",
        surfaceType: "Feature Wall",
        application:
          targetApplication && /wall|cladding|facade|fireplace|backsplash|backlit/i.test(targetApplication)
            ? targetApplication
            : "Wall Cladding — Interior",
        mask: bestWall.mask,
        quad: bestWall.quad,
        polygon: [...bestWall.quad],
        confidence: Number(Math.min(0.9, 0.45 + bestWall.coverageRatio * 1.3).toFixed(2)),
      });
    }
  }

  if (wantsCounter) {
    const counterSeeds: [number, number][] = [
      [0.5, 0.58],
      [0.4, 0.62],
      [0.6, 0.62],
    ];
    let bestCounter: ReturnType<typeof smartWandSegment> | null = null;
    for (const [sx, sy] of counterSeeds) {
      const probe = smartWandSegment(imageData, sx, sy, 34, 115);
      if (
        probe.coverageRatio >= 0.03 &&
        probe.coverageRatio <= 0.55 &&
        !isSkyLikeRegion(imageData, probe.mask) &&
        (!bestCounter || probe.coverageRatio > bestCounter.coverageRatio)
      ) {
        bestCounter = probe;
      }
    }
    if (bestCounter) {
      candidates.push({
        id: `surf-auto-counter-${Date.now() + 2}`,
        label: "Detected Countertop / Table",
        surfaceType: "Kitchen Countertop",
        application: targetApplication || "Kitchen Countertop",
        mask: bestCounter.mask,
        quad: bestCounter.quad,
        polygon: [...bestCounter.quad],
        confidence: Number(Math.min(0.9, 0.45 + bestCounter.coverageRatio * 1.4).toFixed(2)),
      });
    }
  }

  // Filter out unused variables warning if any
  void w;
  void h;

  const avgConf =
    candidates.length > 0
      ? Number(
          (candidates.reduce((acc, c) => acc + c.confidence, 0) / candidates.length).toFixed(2)
        )
      : 0;

  return { candidates, overallConfidence: avgConf };
}
