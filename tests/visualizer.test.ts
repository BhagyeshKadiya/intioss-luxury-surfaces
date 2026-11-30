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
import { rasterizePolygonMask, computeQuadFromMask } from "../lib/visualizer/cv/segmentation";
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
