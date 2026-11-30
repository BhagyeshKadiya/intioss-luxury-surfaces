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
 * Solves projective / bilinear UV subdivision onto a 4-point architectural perspective quad.
 * Subdivides the quad into a 16x16 textured triangle grid to render accurate perspective convergence
 * on floors, ceilings, kitchen islands, and tilted tables.
 */
export function drawPerspectiveQuad(
  srcCanvas: HTMLCanvasElement,
  dstCtx: CanvasRenderingContext2D,
  quad: PerspectiveQuad,
  dstW: number,
  dstH: number
): void {
  const [tl, tr, br, bl] = quad.map((p) => ({ x: p.x * dstW, y: p.y * dstH }));
  const N = 16;
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;

  const lerpPt = (u: number, v: number): Point2D => {
    const topX = tl.x + (tr.x - tl.x) * u;
    const topY = tl.y + (tr.y - tl.y) * u;
    const botX = bl.x + (br.x - bl.x) * u;
    const botY = bl.y + (br.y - bl.y) * u;
    return {
      x: topX + (botX - topX) * v,
      y: topY + (botY - topY) * v,
    };
  };

  const drawTexturedTri = (
    p0: Point2D,
    p1: Point2D,
    p2: Point2D,
    uv0: Point2D,
    uv1: Point2D,
    uv2: Point2D
  ) => {
    dstCtx.save();
    dstCtx.beginPath();
    dstCtx.moveTo(p0.x, p0.y);
    dstCtx.lineTo(p1.x, p1.y);
    dstCtx.lineTo(p2.x, p2.y);
    dstCtx.closePath();
    dstCtx.clip();

    const u0 = uv0.x * sw;
    const v0 = uv0.y * sh;
    const u1 = uv1.x * sw;
    const v1 = uv1.y * sh;
    const u2 = uv2.x * sw;
    const v2 = uv2.y * sh;

    const denom = u0 * (v2 - v1) - u1 * v2 + u2 * v1 + (u1 - u2) * v0;
    if (Math.abs(denom) < 1e-6) {
      dstCtx.restore();
      return;
    }

    const a = (p0.x * (v2 - v1) - p1.x * v2 + p2.x * v1 + (p1.x - p2.x) * v0) / denom;
    const b = (p0.y * (v2 - v1) - p1.y * v2 + p2.y * v1 + (p1.y - p2.y) * v0) / denom;
    const c = (p0.x * (u1 - u2) + p1.x * u2 - p2.x * u1 + (p2.x - p1.x) * u0) / denom;
    const d = (p0.y * (u1 - u2) + p1.y * u2 - p2.y * u1 + (p2.y - p1.y) * u0) / denom;
    const e =
      (p0.x * (u2 * v1 - u1 * v2) + p1.x * (u0 * v2 - u2 * v0) + p2.x * (u1 * v0 - u0 * v1)) /
      denom;
    const f =
      (p0.y * (u2 * v1 - u1 * v2) + p1.y * (u0 * v2 - u2 * v0) + p2.y * (u1 * v0 - u0 * v1)) /
      denom;

    dstCtx.transform(a, b, c, d, e, f);
    dstCtx.drawImage(srcCanvas, 0, 0);
    dstCtx.restore();
  };

  // Pre-fill destination with tiled stone pattern so wide architectural polygon wings outside the core perspective quad never turn black
  const bgPat = dstCtx.createPattern(srcCanvas, "repeat");
  if (bgPat) {
    dstCtx.save();
    dstCtx.fillStyle = bgPat;
    dstCtx.fillRect(0, 0, dstW, dstH);
    dstCtx.restore();
  }

  for (let iy = -2; iy < N + 2; iy++) {
    const v0 = iy / N;
    const v1 = (iy + 1) / N;
    const wv0 = ((v0 % 1) + 1) % 1;
    const wv1 = ((v1 % 1) + 1) % 1;
    for (let ix = -4; ix < N + 4; ix++) {
      const u0 = ix / N;
      const u1 = (ix + 1) / N;
      const wu0 = ((u0 % 1) + 1) % 1;
      const wu1 = ((u1 % 1) + 1) % 1;

      const p00 = lerpPt(u0, v0);
      const p10 = lerpPt(u1, v0);
      const p11 = lerpPt(u1, v1);
      const p01 = lerpPt(u0, v1);

      const suv0 = { x: wu0, y: wv0 };
      const suv1 = { x: wu1 > wu0 ? wu1 : 1, y: wv0 };
      const suv2 = { x: wu1 > wu0 ? wu1 : 1, y: wv1 > wv0 ? wv1 : 1 };
      const suv3 = { x: wu0, y: wv1 > wv0 ? wv1 : 1 };

      drawTexturedTri(p00, p10, p11, suv0, suv1, suv2);
      drawTexturedTri(p00, p11, p01, suv0, suv2, suv3);
    }
  }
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
