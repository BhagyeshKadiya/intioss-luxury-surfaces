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
 * Smart Edge-Aware Magic-Wand Segmentation.
 * Performs flood-fill from normalized click coordinates bounded by RGB color similarity and Sobel edges.
 */
export function smartWandSegment(
  imageData: ImageData,
  normX: number,
  normY: number,
  colorTolerance = 36,
  edgeBarrier = 115
): { mask: Uint8ClampedArray; quad: PerspectiveQuad; coverageRatio: number } {
  const { width: w, height: h, data } = imageData;
  const sx = Math.min(w - 1, Math.max(0, Math.round(normX * w)));
  const sy = Math.min(h - 1, Math.max(0, Math.round(normY * h)));

  const edges = computeSobelMagnitude(data, w, h);
  const mask = new Uint8ClampedArray(w * h);
  const visited = new Uint8Array(w * h);

  // Local 3x3 average seed color for noise immunity
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let samples = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = Math.min(w - 1, Math.max(0, sx + dx));
      const ny = Math.min(h - 1, Math.max(0, sy + dy));
      const p = (ny * w + nx) * 4;
      sr += data[p];
      sg += data[p + 1];
      sb += data[p + 2];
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

  const maxDistSq = colorTolerance * colorTolerance * 3;
  let selectedCount = 0;

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    selectedCount++;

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
      const dr = data[p] - sr;
      const dg = data[p + 1] - sg;
      const db = data[p + 2] - sb;
      const distSq = dr * dr + dg * dg + db * db;

      // Also verify smooth step-to-step gradient from current pixel
      const cp = idx * 4;
      const stepDist =
        Math.abs(data[p] - data[cp]) +
        Math.abs(data[p + 1] - data[cp + 1]) +
        Math.abs(data[p + 2] - data[cp + 2]);

      if (distSq <= maxDistSq && stepDist < colorTolerance * 2.2) {
        mask[nIdx] = 255;
        queue[tail++] = nIdx;
      }
    }
  }

  // Smooth internal pinholes (quick 3x3 majority fill)
  const cleaned = new Uint8ClampedArray(mask);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (mask[i] === 0) {
        const neighborsOn =
          (mask[i - 1] > 127 ? 1 : 0) +
          (mask[i + 1] > 127 ? 1 : 0) +
          (mask[i - w] > 127 ? 1 : 0) +
          (mask[i + w] > 127 ? 1 : 0);
        if (neighborsOn >= 3) cleaned[i] = 255;
      }
    }
  }

  return {
    mask: cleaned,
    quad: computeQuadFromMask(cleaned, w, h),
    coverageRatio: selectedCount / (w * h),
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
  const w = imageData.width;
  const h = imageData.height;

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
    const floorSeeds: [number, number][] = [
      [0.5, 0.84],
      [0.35, 0.82],
      [0.65, 0.82],
    ];
    let bestFloor: ReturnType<typeof smartWandSegment> | null = null;
    for (const [sx, sy] of floorSeeds) {
      const probe = smartWandSegment(imageData, sx, sy, 38, 120);
      if (
        probe.coverageRatio >= 0.04 &&
        probe.coverageRatio <= 0.68 &&
        !isSkyLikeRegion(imageData, probe.mask) &&
        (!bestFloor || probe.coverageRatio > bestFloor.coverageRatio)
      ) {
        bestFloor = probe;
      }
    }
    if (bestFloor) {
      candidates.push({
        id: `surf-auto-floor-${Date.now()}`,
        label: "Detected Floor Plane",
        surfaceType: "Floor",
        application:
          targetApplication && /floor|bathroom|staircase/i.test(targetApplication)
            ? targetApplication
            : "Flooring",
        mask: bestFloor.mask,
        quad: bestFloor.quad,
        polygon: [...bestFloor.quad],
        confidence: Number(Math.min(0.92, 0.45 + bestFloor.coverageRatio * 1.4).toFixed(2)),
      });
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
