import {
  FinishConfig,
  PerspectiveQuad,
  Point2D,
  VisualizerSurface,
} from "../types";
import { createBookmatchTileCanvas } from "./bookmatch";

/**
 * Generates an exact pattern tile canvas preserving authentic INTIOSS slab texture,
 * supporting layout modes, rotation (0..360), scale, offset, and grout joint lines.
 */
export function createPatternCanvas(
  stoneImg: HTMLImageElement,
  surface: VisualizerSurface,
  canvasSize = 1024
): HTMLCanvasElement {
  const { layout, bookmatch } = surface;
  const tileUnit = createBookmatchTileCanvas(stoneImg, bookmatch, 512);

  const out = document.createElement("canvas");
  out.width = canvasSize;
  out.height = canvasSize;
  const ctx = out.getContext("2d");
  if (!ctx) return out;

  // Fill background with grout joint color
  ctx.fillStyle = layout.jointColor || "#D6CEC2";
  ctx.fillRect(0, 0, canvasSize, canvasSize);

  ctx.save();
  ctx.translate(canvasSize / 2, canvasSize / 2);
  ctx.rotate((layout.rotationDeg * Math.PI) / 180);

  const scale = Math.max(0.35, Math.min(2.5, layout.scale || 1));
  ctx.scale(scale, scale);

  const offX = (layout.offsetX || 0) * (canvasSize * 0.4);
  const offY = (layout.offsetY || 0) * (canvasSize * 0.4);
  ctx.translate(offX, offY);

  const span = canvasSize * 1.8;
  const start = -span / 2;

  if (layout.pattern === "full-slab" || layout.pattern === "seamless") {
    const tileW = canvasSize;
    const tileH = canvasSize;
    for (let y = -tileH; y <= tileH; y += tileH) {
      for (let x = -tileW; x <= tileW; x += tileW) {
        if (layout.pattern === "seamless" && (Math.abs(x / tileW) % 2 === 1)) {
          ctx.save();
          ctx.translate(x + tileW, y);
          ctx.scale(-1, 1);
          ctx.drawImage(tileUnit, 0, 0, tileW, tileH);
          ctx.restore();
        } else {
          ctx.drawImage(tileUnit, x, y, tileW, tileH);
        }
      }
    }
    ctx.restore();
    return out;
  }

  // Modular tile / slab layouts
  const jointPx = Math.max(0, Math.min(12, layout.jointWidthMm * 0.7));
  const cols =
    layout.pattern === "large-format"
      ? 2
      : layout.pattern === "vertical-stack"
      ? 4
      : layout.pattern === "horizontal-stack"
      ? 2
      : 3;
  const rows =
    layout.pattern === "large-format"
      ? 2
      : layout.pattern === "horizontal-stack"
      ? 4
      : 3;

  const cellW = canvasSize / cols;
  const cellH = canvasSize / rows;

  if (layout.pattern === "herringbone") {
    const plankW = cellW * 0.9;
    const plankH = cellW * 0.36;
    for (let ry = start; ry < span / 2; ry += plankH * 1.45) {
      for (let rx = start; rx < span / 2; rx += plankW * 1.1) {
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(Math.PI / 4);
        ctx.drawImage(tileUnit, -plankW / 2, -plankH / 2, plankW - jointPx, plankH - jointPx);
        ctx.restore();

        ctx.save();
        ctx.translate(rx + plankW * 0.55, ry + plankH * 0.7);
        ctx.rotate(-Math.PI / 4);
        ctx.drawImage(tileUnit, -plankW / 2, -plankH / 2, plankW - jointPx, plankH - jointPx);
        ctx.restore();
      }
    }
    ctx.restore();
    return out;
  }

  let rowIdx = 0;
  for (let y = start; y < span / 2; y += cellH) {
    let shiftX = 0;
    if (layout.pattern === "brick" || layout.pattern === "half-overlap") {
      shiftX = (rowIdx % 2) * (cellW * 0.5);
    } else if (layout.pattern === "third-overlap") {
      shiftX = ((rowIdx % 3) * cellW) / 3;
    } else if (layout.pattern === "random-stagger") {
      shiftX = ((rowIdx * 0.37) % 1) * cellW;
    }

    for (let x = start - cellW; x < span / 2 + cellW; x += cellW) {
      ctx.drawImage(
        tileUnit,
        x + shiftX + jointPx / 2,
        y + jointPx / 2,
        cellW - jointPx,
        cellH - jointPx
      );
    }
    rowIdx++;
  }

  ctx.restore();
  return out;
}

/**
 * Computes closed-form inverse projective homography matrix mapping normalized destination (x, y in 0..1)
 * back into continuous texture coordinates (u, v) for exact foreshortening and perspective convergence.
 */
function computeInverseHomography(quad: PerspectiveQuad): [
  number, number, number,
  number, number, number,
  number, number, number
] {
  const [p0, p1, p2, p3] = quad;
  const x0 = p0.x, y0 = p0.y;
  const x1 = p1.x, y1 = p1.y;
  const x2 = p2.x, y2 = p2.y;
  const x3 = p3.x, y3 = p3.y;

  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sy = y0 - y1 + y2 - y3;

  const denom = dx1 * dy2 - dx2 * dy1;
  let g = 0;
  let h = 0;
  if (Math.abs(denom) > 1e-8) {
    g = (sx * dy2 - sy * dx2) / denom;
    h = (dx1 * sy - dy1 * sx) / denom;
  }

  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + h * x3;
  const c = x0;
  const d = y1 - y0 + g * y1;
  const e = y3 - y0 + h * y3;
  const f = y0;

  // Exact adjugate inverse H^{-1}
  return [
    e - f * h, c * h - b, b * f - c * e,
    f * g - d, a - c * g, c * d - a * f,
    d * h - e * g, b * g - a * h, a * e - b * d,
  ];
}

/**
 * Renders true projective-foreshortened perspective stone directly onto pixels (only evaluated where mask > 0).
 * Seamlessly wraps pattern tiles and uses bilinear filtering so floors & facades align smoothly with zero black corners.
 */
export function warpPerspectivePixels(
  srcCanvas: HTMLCanvasElement,
  quad: PerspectiveQuad,
  dstW: number,
  dstH: number,
  mask?: Uint8ClampedArray
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(dstW * dstH * 4);
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  const sctx = srcCanvas.getContext("2d");
  if (!sctx || sw === 0 || sh === 0) return out;

  const srcData = sctx.getImageData(0, 0, sw, sh).data;
  const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = computeInverseHomography(quad);

  for (let py = 0; py < dstH; py++) {
    const ny = (py + 0.5) / dstH;
    const rowBase = py * dstW;
    for (let px = 0; px < dstW; px++) {
      const mIdx = rowBase + px;
      if (mask && mask[mIdx] === 0) continue;

      const nx = (px + 0.5) / dstW;
      const wHom = m6 * nx + m7 * ny + m8;
      if (Math.abs(wHom) < 1e-5) continue;

      const uRaw = (m0 * nx + m1 * ny + m2) / wHom;
      const vRaw = (m3 * nx + m4 * ny + m5) / wHom;

      // Seamless tile repeat wrap across unbounded floors/facades
      const u = ((uRaw % 1) + 1) % 1;
      const v = ((vRaw % 1) + 1) % 1;

      const fx = u * (sw - 1);
      const fy = v * (sh - 1);
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const x1 = x0 + 1 < sw ? x0 + 1 : 0;
      const y1 = y0 + 1 < sh ? y0 + 1 : 0;
      const wx = fx - x0;
      const wy = fy - y0;

      const i00 = (y0 * sw + x0) * 4;
      const i10 = (y0 * sw + x1) * 4;
      const i01 = (y1 * sw + x0) * 4;
      const i11 = (y1 * sw + x1) * 4;

      const w00 = (1 - wx) * (1 - wy);
      const w10 = wx * (1 - wy);
      const w01 = (1 - wx) * wy;
      const w11 = wx * wy;

      const oIdx = mIdx * 4;
      out[oIdx] = Math.round(srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11);
      out[oIdx + 1] = Math.round(srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11);
      out[oIdx + 2] = Math.round(srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11);
      out[oIdx + 3] = 255;
    }
  }

  return out;
}

/**
 * Legacy canvas-context wrapper for drawing perspective-warped stone quad into any 2D context.
 */
export function drawPerspectiveQuad(
  srcCanvas: HTMLCanvasElement,
  dstCtx: CanvasRenderingContext2D,
  quad: PerspectiveQuad,
  dstW: number,
  dstH: number
): void {
  const pixels = warpPerspectivePixels(srcCanvas, quad, dstW, dstH);
  const imgData = dstCtx.createImageData(dstW, dstH);
  imgData.data.set(pixels);
  dstCtx.putImageData(imgData, 0, 0);
}

/**
 * Luminance-preserving scene relighting & architectural preservation compositing.
 * STRICT MATERIAL FIDELITY LOCK: preserves stone's true RGB hue, veins & tonal ratio while applying
 * the room's natural shadows, highlights & selected finish roughness. Never modifies unmasked pixels.
 */
export function compositeSurfacePixels(
  origData: Uint8ClampedArray,
  warpedStoneData: Uint8ClampedArray,
  mask: Uint8ClampedArray,
  w: number,
  h: number,
  finish: FinishConfig,
  outputData: Uint8ClampedArray
): void {
  // Compute mean luminance of original masked area to normalize lighting ratio
  let origLumSum = 0;
  let maskedPixels = 0;
  for (let i = 0; i < w * h; i++) {
    if (mask[i] > 127) {
      const idx = i * 4;
      origLumSum +=
        0.299 * origData[idx] + 0.587 * origData[idx + 1] + 0.114 * origData[idx + 2];
      maskedPixels++;
    }
  }
  const meanOrigLum = maskedPixels > 0 ? Math.max(40, origLumSum / maskedPixels) : 140;

  // Finish lighting multipliers (conservative so stone colors stay true to quarry asset)
  const brightnessDelta = (finish.brightness || 0) * 6.5; // -5..+5 -> -32..+32
  const isHighGloss = finish.finish === "Polished" || finish.finish === "Gloss";
  const specularBoost = isHighGloss
    ? (finish.reflectionIntensity / 100) * 0.18
    : (finish.highlightStrength / 100) * 0.06;
  const matteSoften =
    finish.finish === "Matte" || finish.finish === "Honed" || finish.finish === "Leathered"
      ? 0.96
      : 1.0;

  for (let i = 0; i < w * h; i++) {
    const m = mask[i];
    if (m === 0) continue;

    const idx = i * 4;
    if (warpedStoneData[idx + 3] < 10) continue;
    const alpha = m / 255;

    const or = origData[idx];
    const og = origData[idx + 1];
    const ob = origData[idx + 2];
    const oLum = 0.299 * or + 0.587 * og + 0.114 * ob;

    // Clamped architectural shadow/light multiplier keeps deep shadows and soft light gradients
    const relLightRaw = oLum / meanOrigLum;
    const lightFactor = Math.max(0.45, Math.min(1.38, 0.28 + 0.72 * relLightRaw)) * matteSoften;

    // Subtle specular reflection from room bright highlights onto polished marble
    const highlightMix = oLum > 205 ? ((oLum - 205) / 50) * specularBoost * 255 : 0;

    const sr = warpedStoneData[idx];
    const sg = warpedStoneData[idx + 1];
    const sb = warpedStoneData[idx + 2];

    const rr = Math.min(255, Math.max(0, sr * lightFactor + brightnessDelta + highlightMix));
    const rg = Math.min(255, Math.max(0, sg * lightFactor + brightnessDelta + highlightMix));
    const rb = Math.min(255, Math.max(0, sb * lightFactor + brightnessDelta + highlightMix));

    outputData[idx] = Math.round(or * (1 - alpha) + rr * alpha);
    outputData[idx + 1] = Math.round(og * (1 - alpha) + rg * alpha);
    outputData[idx + 2] = Math.round(ob * (1 - alpha) + rb * alpha);
  }
}
