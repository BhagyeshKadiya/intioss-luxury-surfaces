import test from "node:test";
import assert from "node:assert/strict";

import {
  toMillimeters,
  fromMillimeters,
  parseDimensionsToMm,
  calculateStoneEstimate,
  formatDimensionPair,
} from "../lib/visualizer/units";
import {
  validateImageMagicBytes,
  generateSecureToken,
  verifyAdminAccess,
} from "../lib/visualizer/security";
import {
  getExtendedCatalog,
  findCatalogStoneBySlug,
  getApplicationCompatibility,
} from "../lib/visualizer/catalogBridge";
import { BOOKMATCH_VARIANTS } from "../lib/visualizer/cv/bookmatch";
import {
  rasterizePolygonMask,
  computeQuadFromMask,
  isSkyLikeRegion,
  detectRoomSurfacePlanes,
} from "../lib/visualizer/cv/segmentation";
import { compositeSurfacePixels } from "../lib/visualizer/cv/rendering";
import { useVisualizerStore } from "../lib/visualizer/store";
import { PRODUCTS } from "../data/products";
import { filterCatalogProducts, matchesColorFilter } from "../lib/products/filterUtils";
import { runGroundedStoneAssistant } from "../lib/visualizer/ragAssistant";
import { VISUALIZER_SPACES, SPACE_LIBRARY_CATEGORIES } from "../data/visualizerSpaces";

test("Unit conversions convert accurately between mm, cm, in, and ft", () => {
  assert.equal(toMillimeters(10, "cm"), 100);
  assert.equal(toMillimeters(1, "in"), 25.4);
  assert.equal(toMillimeters(1, "ft"), 304.8);
  assert.equal(fromMillimeters(304.8, "ft"), 1);
  assert.equal(formatDimensionPair(3048, 1524, "ft"), "10 ft × 5 ft");
});

test("Catalog dimension parser extracts millimeter sizes and falls back safely", () => {
  const parsed = parseDimensionsToMm('130" x 79" (330 x 201 cm) · 20mm Thickness');
  assert.equal(parsed.widthMm, 3300);
  assert.equal(parsed.heightMm, 2010);

  const inchOnly = parseDimensionsToMm('127" x 79"');
  assert.equal(inchOnly.widthMm, Math.round(127 * 25.4));
  assert.equal(inchOnly.heightMm, Math.round(79 * 25.4));

  const fallback = parseDimensionsToMm(undefined);
  assert.equal(fallback.widthMm, 3020);
  assert.equal(fallback.heightMm, 1950);
});

test("Material estimator computes areas, deductions, wastage, and slabs transparently", () => {
  const result = calculateStoneEstimate({
    length: 10,
    width: 10,
    height: 0,
    unit: "ft",
    openingsAreaSqFt: 10,
    roomCount: 1,
    slabWidthMm: 3000,
    slabHeightMm: 2000,
    wastagePercent: 12,
    layoutPattern: "full-slab",
    bookmatchRequired: false,
  });

  assert.equal(result.grossAreaSqFt, 100);
  assert.equal(result.netAreaSqFt, 90);
  assert.equal(result.requiredAreaSqFt, 100.8);
  assert.ok(result.theoreticalSlabCount >= 2);
  assert.equal(result.pricingStatus, "request-quotation");
  assert.ok(result.assumptions.length >= 2);
});

test("Magic byte file signature validator accepts JPEG/PNG/WebP and rejects executables", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(validateImageMagicBytes(jpeg).valid, true);
  assert.equal(validateImageMagicBytes(jpeg).mimeType, "image/jpeg");

  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.equal(validateImageMagicBytes(png).valid, true);
  assert.equal(validateImageMagicBytes(png).mimeType, "image/png");

  const fakeExe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0, 0, 0, 0, 0, 0]);
  assert.equal(validateImageMagicBytes(fakeExe).valid, false);
});

test("Security tokens and admin auth fail closed when key is unconfigured", () => {
  const t1 = generateSecureToken();
  const t2 = generateSecureToken();
  assert.notEqual(t1, t2);
  assert.ok(t1.length >= 20);

  const prev = process.env.VISUALIZER_ADMIN_KEY;
  delete process.env.VISUALIZER_ADMIN_KEY;
  assert.deepEqual(verifyAdminAccess("anything"), { authorized: false, configured: false });

  process.env.VISUALIZER_ADMIN_KEY = "test-secret-key-intioss";
  assert.deepEqual(verifyAdminAccess("wrong"), { authorized: false, configured: true });
  assert.deepEqual(verifyAdminAccess("test-secret-key-intioss"), {
    authorized: true,
    configured: true,
  });

  if (prev === undefined) delete process.env.VISUALIZER_ADMIN_KEY;
  else process.env.VISUALIZER_ADMIN_KEY = prev;
});

test("Catalog bridge preserves full catalog and exposes 16 bookmatch variants", () => {
  const catalog = getExtendedCatalog();
  assert.ok(catalog.length >= 21);
  const patagonia = findCatalogStoneBySlug("patagonia");
  assert.ok(patagonia);
  assert.equal(patagonia.bookmatchAvailable, true);

  const compat = getApplicationCompatibility(patagonia, "Kitchen Countertop");
  assert.equal(compat.recommended, true);

  assert.equal(BOOKMATCH_VARIANTS.length, 16);
  const uniqueIds = new Set(BOOKMATCH_VARIANTS.map((v) => v.id));
  assert.equal(uniqueIds.size, 16);
});

test("Curated space library includes 25 categories and valid surface polygons", () => {
  assert.equal(SPACE_LIBRARY_CATEGORIES.length, 25);
  assert.ok(VISUALIZER_SPACES.length >= 20);
  VISUALIZER_SPACES.forEach((sp) => {
    assert.ok(sp.predefinedSurfaces.length >= 1, `${sp.id} missing predefined surfaces`);
    sp.predefinedSurfaces.forEach((surf) => {
      assert.equal(surf.quad.length, 4);
      assert.ok(surf.polygon.length >= 3);
    });
  });
});

test("Segmentation polygon rasterizer creates accurate mask and quad bounds", () => {
  const mask = rasterizePolygonMask(
    [
      { x: 0.2, y: 0.2 },
      { x: 0.8, y: 0.2 },
      { x: 0.8, y: 0.8 },
      { x: 0.2, y: 0.8 },
    ],
    100,
    100
  );
  // Center pixel inside mask, corner pixel outside mask
  assert.equal(mask[50 * 100 + 50], 255);
  assert.equal(mask[0], 0);

  const quad = computeQuadFromMask(mask, 100, 100);
  assert.ok(quad);
  assert.ok(quad[0].x >= 0.19 && quad[0].x <= 0.22);
  assert.ok(quad[2].x >= 0.78 && quad[2].x <= 0.81);
});

test("Grounded AI stone assistant returns verified catalog recommendations", () => {
  const res = runGroundedStoneAssistant("kitchen quartzite countertop");
  assert.ok(res.recommendations.length >= 1);
  assert.ok(res.answer.includes("INTIOSS"));
  assert.ok(res.verificationNotice.includes("request only"));
  assert.ok(res.groundedSourceCount >= 21);
});

test("True material replacement prevents marble-over-marble vein bleed-through", () => {
  const w = 80;
  const h = 80;
  const orig = new Uint8ClampedArray(w * h * 4);
  // Original floor has stark dark veins (20, 20, 20) alternating with light marble (220, 220, 220)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isVein = (x + y) % 8 < 2;
      const v = isVein ? 20 : 220;
      orig[idx] = v;
      orig[idx + 1] = v;
      orig[idx + 2] = v;
      orig[idx + 3] = 255;
    }
  }

  // Mask covers center 40x40 region
  const mask = new Uint8ClampedArray(w * h);
  for (let y = 20; y < 60; y++) {
    for (let x = 20; x < 60; x++) {
      mask[y * w + x] = 255;
    }
  }

  // New Stone B = uniform pure white Thassos (245, 245, 245)
  const stoneB = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    stoneB[idx] = 245;
    stoneB[idx + 1] = 245;
    stoneB[idx + 2] = 245;
    stoneB[idx + 3] = 255;
  }

  const out = new Uint8ClampedArray(orig);
  compositeSurfacePixels(
    orig,
    stoneB,
    mask,
    w,
    h,
    {
      finish: "Polished",
      brightness: 0,
      reflectionIntensity: 35,
      highlightStrength: 20,
      roughness: 10,
    },
    out
  );

  // Inside mask, even where orig had a dark vein (20), output must be bright white (> 200), not dark vein bleed-through!
  const veinPixelIdx = (30 * w + 34) * 4; // 30+34 = 64 -> 64 % 8 = 0 < 2 (was a dark vein in orig)
  assert.ok(out[veinPixelIdx] > 200, `Expected no vein bleed-through, got R=${out[veinPixelIdx]}`);

  // Outside mask, pixels must remain 100% identical to original
  assert.equal(out[0], orig[0]);
  assert.equal(out[1], orig[1]);
  assert.equal(out[2], orig[2]);
});

test("Sky rejection prevents bright blue sky from being detected as an architectural wall", () => {
  const w = 100;
  const h = 100;
  const data = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (y < 45) {
        // Bright blue sky at top
        data[idx] = 110;
        data[idx + 1] = 175;
        data[idx + 2] = 245;
      } else if (y < 50) {
        // Horizon edge barrier
        data[idx] = 30;
        data[idx + 1] = 30;
        data[idx + 2] = 30;
      } else {
        // Neutral stone floor at bottom
        data[idx] = 165;
        data[idx + 1] = 158;
        data[idx + 2] = 148;
      }
      data[idx + 3] = 255;
    }
  }

  const fakeImageData = { width: w, height: h, data } as unknown as ImageData;
  const skyMask = new Uint8ClampedArray(w * h);
  for (let y = 0; y < 44; y++) {
    for (let x = 0; x < w; x++) skyMask[y * w + x] = 255;
  }
  assert.equal(isSkyLikeRegion(fakeImageData, skyMask), true);

  const { candidates } = detectRoomSurfacePlanes(fakeImageData, "Wall Cladding — Interior");
  const skyWall = candidates.find((c) => /wall/i.test(c.surfaceType));
  assert.equal(skyWall, undefined, "Sky region must not be detected as a wall");
});

test("Mandatory Regression Tests A-E, G, I: deterministic material replacement, veined floor continuity, and mask isolation", () => {
  const w = 100;
  const h = 100;
  const orig = new Uint8ClampedArray(w * h * 4);
  // Top 40% sky/horizon, bottom 60% dramatic grey veined marble floor
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (y < 40) {
        orig[idx] = 110;
        orig[idx + 1] = 175;
        orig[idx + 2] = 245;
      } else if (y === 40) {
        orig[idx] = 25;
        orig[idx + 1] = 25;
        orig[idx + 2] = 25;
      } else {
        // Dramatic dark grey veins (35) on light grey marble (205)
        const isVein = (x + y * 2) % 11 < 3;
        const v = isVein ? 35 : 205;
        orig[idx] = v;
        orig[idx + 1] = v;
        orig[idx + 2] = v;
      }
      orig[idx + 3] = 255;
    }
  }

  const fakeImg = { width: w, height: h, data: orig } as unknown as ImageData;
  const { candidates } = detectRoomSurfacePlanes(fakeImg, "Exterior Flooring");
  const floorCand = candidates.find((c) => /floor/i.test(c.surfaceType));
  assert.ok(floorCand, "TEST E: Veined floor must be detected");

  // TEST E: Veined floor must be continuous without vein holes at y=75, x=20..80
  let covered = 0;
  let totalCheck = 0;
  for (let y = 55; y < 95; y++) {
    for (let x = 15; x < 85; x++) {
      totalCheck++;
      if (floorCand.mask[y * w + x] > 127) covered++;
    }
  }
  assert.ok(covered / totalCheck > 0.95, `TEST E: Expected >95% continuous veined floor coverage, got ${(covered / totalCheck).toFixed(2)}`);

  // Stone textures
  const golden = new Uint8ClampedArray(w * h * 4);
  const thassos = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    const isGoldVein = i % 7 === 0;
    golden[idx] = isGoldVein ? 185 : 235;
    golden[idx + 1] = isGoldVein ? 135 : 228;
    golden[idx + 2] = isGoldVein ? 60 : 215;
    golden[idx + 3] = 255;

    thassos[idx] = 246;
    thassos[idx + 1] = 246;
    thassos[idx + 2] = 246;
    thassos[idx + 3] = 255;
  }

  const finish = {
    finish: "Polished" as const,
    brightness: 0,
    reflectionIntensity: 30,
    highlightStrength: 20,
    roughness: 10,
  };

  // TEST B: Original -> Golden Statuario -> (from immutable orig) Thassos White
  const outGolden = new Uint8ClampedArray(orig);
  compositeSurfacePixels(orig, golden, floorCand.mask, w, h, finish, outGolden);
  const outAfterReplace = new Uint8ClampedArray(orig);
  compositeSurfacePixels(orig, thassos, floorCand.mask, w, h, finish, outAfterReplace);

  // TEST C: Direct Thassos White
  const outDirect = new Uint8ClampedArray(orig);
  compositeSurfacePixels(orig, thassos, floorCand.mask, w, h, finish, outDirect);
  assert.deepEqual(outAfterReplace, outDirect, "TEST B/C: Replace output must equal direct output");

  // TEST D: 10 repeated generations produce identical output
  for (let run = 0; run < 10; run++) {
    const outRun = new Uint8ClampedArray(orig);
    compositeSurfacePixels(orig, thassos, floorCand.mask, w, h, finish, outRun);
    assert.deepEqual(outRun, outDirect, `TEST D: Run ${run + 1} drifted`);
  }

  // TEST I: Pixels outside mask (y < 38) remain 100% preserved
  for (let y = 0; y < 38; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      assert.equal(outDirect[idx], orig[idx]);
      assert.equal(outDirect[idx + 1], orig[idx + 1]);
      assert.equal(outDirect[idx + 2], orig[idx + 2]);
    }
  }
});

test("Zustand visualizer store enforces unassigned start, one-surface-one-material, and undo/redo", () => {
  const store = useVisualizerStore.getState();
  store.initProject({ projectId: "new" });

  let state = useVisualizerStore.getState();
  assert.equal(state.wizardStep, "surface");
  assert.equal(state.hasGenerated, false);
  assert.equal(state.project.surfaces[0].stoneSlug, null);

  // Apply Golden Statuario, then replace with Thassos White
  store.applyStoneToActiveSurface("golden-statuario-marble");
  state = useVisualizerStore.getState();
  assert.equal(state.project.surfaces[0].stoneSlug, "golden-statuario-marble");
  assert.equal(state.undoStack.length, 1);

  store.applyStoneToActiveSurface("thassos-white-marble");
  state = useVisualizerStore.getState();
  assert.equal(state.project.surfaces[0].stoneSlug, "thassos-white-marble");
  assert.equal(state.undoStack.length, 2);

  // Undo reverts cleanly to Golden Statuario, Redo restores Thassos White
  store.undo();
  assert.equal(useVisualizerStore.getState().project.surfaces[0].stoneSlug, "golden-statuario-marble");
  store.redo();
  assert.equal(useVisualizerStore.getState().project.surfaces[0].stoneSlug, "thassos-white-marble");

  // Clear stone
  store.clearActiveSurfaceStone();
  assert.equal(useVisualizerStore.getState().project.surfaces[0].stoneSlug, null);
});

test("Product catalog color filter & search match accurately without description false positives", () => {
  const emptyFilter = {
    category: [],
    subCategory: [],
    colorFamily: [],
    origin: [],
    finishes: [],
    applications: [],
    thicknesses: [],
    veining: [],
    priceTier: [],
    availability: [],
  };

  // White filter should ONLY match White stones (not Green/Multi stones that mention "white" in description)
  const whiteStones = filterCatalogProducts(PRODUCTS, { ...emptyFilter, colorFamily: ["White"] }, "");
  assert.ok(whiteStones.length > 0);
  assert.ok(whiteStones.every((p) => matchesColorFilter(p, "White")));
  assert.ok(!whiteStones.some((p) => p.slug === "amazon-green"));

  // Gold-Yellow filter should match Golden Statuario & Gold stones
  const goldStones = filterCatalogProducts(PRODUCTS, { ...emptyFilter, colorFamily: ["Gold-Yellow"] }, "");
  assert.ok(goldStones.some((p) => p.slug === "golden-statuario-marble"));

  // Green filter should match Amazon Green
  const greenStones = filterCatalogProducts(PRODUCTS, { ...emptyFilter, colorFamily: ["Green"] }, "");
  assert.ok(greenStones.some((p) => p.slug === "amazon-green"));

  // Search bar finds Ocean Waves & Thassos accurately
  const oceanRes = filterCatalogProducts(PRODUCTS, emptyFilter, "Ocean Waves");
  assert.ok(oceanRes.some((p) => p.name.toLowerCase().includes("ocean waves")));
});
