import { jsPDF } from "jspdf";
import { EstimateResult, VisualizerProject } from "./types";
import { findCatalogStoneBySlug } from "./catalogBridge";
import { SITE_CONFIG } from "@/lib/config";

interface LoadedImg {
  dataUrl: string;
  width: number;
  height: number;
}

function loadImg(src: string): Promise<LoadedImg | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = img.width > 1200 ? 1200 / img.width : 1;
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve({
        dataUrl: canvas.toDataURL("image/jpeg", 0.88),
        width: canvas.width,
        height: canvas.height,
      });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generates an official INTIOSS AI Visualizer Project Specification PDF
 * preserving original logo artwork, space comparison, selected stone specs,
 * quantity estimate, and clear visualization disclaimer.
 */
export async function exportVisualizerProjectPdf(params: {
  project: VisualizerProject;
  modifiedDataUrl: string;
  estimate?: EstimateResult | null;
}): Promise<void> {
  const { project, modifiedDataUrl, estimate } = params;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const mx = 14;
  const cw = pageW - mx * 2;

  const MAROON_DEEP: [number, number, number] = [48, 12, 22];
  const GOLD: [number, number, number] = [221, 182, 43];
  const IVORY: [number, number, number] = [250, 247, 242];
  const DARK: [number, number, number] = [37, 37, 37];
  const MUTED: [number, number, number] = [88, 88, 88];

  const [logoImg, origImg, modImg] = await Promise.all([
    loadImg("/brand-logo.png"),
    loadImg(project.spaceImageUrl),
    loadImg(modifiedDataUrl),
  ]);

  const drawChrome = (pageNum: number, total: number) => {
    doc.setFillColor(...MAROON_DEEP);
    doc.rect(0, 0, pageW, 18, "F");
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.6);
    doc.line(0, 18, pageW, 18);

    if (logoImg) {
      const lh = 10;
      const lw = Math.min(34, (logoImg.width / logoImg.height) * lh);
      doc.setFillColor(...IVORY);
      doc.roundedRect(mx, 3.5, lw + 4, 11, 1.5, 1.5, "F");
      doc.addImage(logoImg.dataUrl, "JPEG", mx + 2, 4, lw, lh);
    }

    doc.setTextColor(...GOLD);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text("INTIOSS AI VISUALIZER STUDIO · SPECIFICATION DOSSIER", pageW - mx, 8.5, {
      align: "right",
    });
    doc.setTextColor(235, 228, 220);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(project.name.toUpperCase(), pageW - mx, 13.5, { align: "right" });

    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.4);
    doc.line(mx, pageH - 14, pageW - mx, pageH - 14);
    doc.setTextColor(...MUTED);
    doc.setFontSize(7);
    doc.text(
      `INTIOSS Luxury Surfaces · ${SITE_CONFIG.phoneDisplay} · ${SITE_CONFIG.email} · https://intioss.com/ai-visualizer`,
      mx,
      pageH - 8.5
    );
    doc.text(`Page ${pageNum} of ${total}`, pageW - mx, pageH - 8.5, { align: "right" });
  };

  // PAGE 1: Visualization Showcase (Modified + Original Before/After)
  doc.setFillColor(...IVORY);
  doc.rect(0, 0, pageW, pageH, "F");

  let y = 26;
  doc.setTextColor(...MAROON_DEEP);
  doc.setFont("times", "bold");
  doc.setFontSize(20);
  doc.text(project.name, mx, y);
  y += 5;

  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    `Primary Application: ${project.application}  ·  Surfaces Configured: ${project.surfaces.length}  ·  Generated: ${new Date().toLocaleDateString()}`,
    mx,
    y
  );
  y += 6;

  // Modified Visualization Hero
  if (modImg) {
    const maxH = 104;
    const ratio = modImg.width / modImg.height;
    let dw = cw;
    let dh = dw / ratio;
    if (dh > maxH) {
      dh = maxH;
      dw = dh * ratio;
    }
    const dx = mx + (cw - dw) / 2;
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.rect(dx - 0.5, y - 0.5, dw + 1, dh + 1);
    doc.addImage(modImg.dataUrl, "JPEG", dx, y, dw, dh);
    y += dh + 4;
    doc.setTextColor(...MAROON_DEEP);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text("MODIFIED ARCHITECTURAL VISUALIZATION", pageW / 2, y, { align: "center" });
    y += 7;
  }

  // Original Space Reference Side
  if (origImg && y < pageH - 75) {
    const maxOrigH = 55;
    const r = origImg.width / origImg.height;
    let dw = 92;
    let dh = dw / r;
    if (dh > maxOrigH) {
      dh = maxOrigH;
      dw = dh * r;
    }
    doc.setDrawColor(200, 195, 188);
    doc.rect(mx, y, dw, dh);
    doc.addImage(origImg.dataUrl, "JPEG", mx, y, dw, dh);

    const summaryX = mx + dw + 6;
    const summaryW = cw - dw - 6;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...GOLD);
    doc.rect(summaryX, y, summaryW, dh, "FD");
    doc.setTextColor(...MAROON_DEEP);
    doc.setFont("times", "bold");
    doc.setFontSize(11);
    doc.text("Original Space & Surfaces", summaryX + 4, y + 7);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...DARK);
    let sy = y + 13;
    project.surfaces.slice(0, 5).forEach((s) => {
      const stone = findCatalogStoneBySlug(s.stoneSlug);
      const txt = `• ${s.label}: ${stone ? stone.name : "Original"} (${s.finish.finish}, ${s.layout.pattern})`;
      const lines = doc.splitTextToSize(txt, summaryW - 8);
      doc.text(lines, summaryX + 4, sy);
      sy += lines.length * 3.8 + 1.5;
    });
  }

  // PAGE 2: Selected Stone Technical Specs, Estimate & Disclaimer
  doc.addPage();
  doc.setFillColor(...IVORY);
  doc.rect(0, 0, pageW, pageH, "F");

  y = 26;
  doc.setTextColor(...MAROON_DEEP);
  doc.setFont("times", "bold");
  doc.setFontSize(15);
  doc.text("Selected INTIOSS Materials & Specifications", mx, y);
  y += 7;

  const uniqueSlugs = Array.from(
    new Set(project.surfaces.map((s) => s.stoneSlug).filter((x): x is string => Boolean(x)))
  );

  for (const slug of uniqueSlugs.slice(0, 3)) {
    const stone = findCatalogStoneBySlug(slug);
    const matchingSurface = project.surfaces.find((s) => s.stoneSlug === slug);
    if (!stone) continue;

    const thumb = await loadImg(stone.primaryImage);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...GOLD);
    doc.rect(mx, y, cw, 38, "FD");

    if (thumb) {
      doc.addImage(thumb.dataUrl, "JPEG", mx + 3, y + 3, 46, 32);
    }

    const tx = mx + 53;
    doc.setTextColor(...MAROON_DEEP);
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.text(stone.name, tx, y + 8);

    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(
      `Collection: ${stone.subCategory || stone.category}  ·  Origin: ${stone.origin}  ·  Color: ${stone.colorFamily}`,
      tx,
      y + 13.5
    );
    doc.text(
      `Dimensions: ${stone.specs.dimensions || "Calibrated 20mm"}  ·  Thickness: ${stone.thicknesses.join(", ")}`,
      tx,
      y + 18.5
    );
    if (matchingSurface) {
      doc.text(
        `Applied Finish: ${matchingSurface.finish.finish}  ·  Layout: ${matchingSurface.layout.pattern}  ·  Bookmatch: ${matchingSurface.bookmatch.enabled ? matchingSurface.bookmatch.mode : "Off"}`,
        tx,
        y + 23.5
      );
    }
    doc.text(`Applications: ${stone.applications.slice(0, 4).join(", ")}`, tx, y + 28.5);
    y += 43;
  }

  // Material Estimate Summary
  if (estimate) {
    doc.setFillColor(...MAROON_DEEP);
    doc.rect(mx, y, cw, 8, "F");
    doc.setTextColor(...GOLD);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text("INDICATIVE MATERIAL ESTIMATION SUMMARY", mx + 4, y + 5.5);
    y += 8;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...GOLD);
    doc.rect(mx, y, cw, 28, "FD");
    doc.setTextColor(...DARK);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(
      `Gross Area: ${estimate.grossAreaSqFt} sq ft (${estimate.grossAreaSqM} sq m)   |   Net Area: ${estimate.netAreaSqFt} sq ft`,
      mx + 4,
      y + 7
    );
    doc.text(
      `Required Area (incl. wastage): ${estimate.requiredAreaSqFt} sq ft (${estimate.requiredAreaSqM} sq m)`,
      mx + 4,
      y + 13
    );
    doc.setFont("helvetica", "bold");
    doc.text(
      `Theoretical Minimum Slabs Required: ${estimate.theoreticalSlabCount} Slabs${estimate.recommendedBookmatchPairs ? ` (${estimate.recommendedBookmatchPairs} Bookmatch Pairs)` : ""}   |   Pricing: Request Personalized Quotation`,
      mx + 4,
      y + 19
    );
    y += 33;
  }

  // Disclaimer Box
  const discLines = doc.splitTextToSize(
    "Visualization Disclaimer: Digital lighting, monitor color reproduction, finish simulations, and simulated bookmatch previews are architectural planning aids only. Natural stone varies uniquely by quarry block and batch. Final material selection, slab reservation, exact laser site measurements, and fabrication feasibility must be verified with INTIOSS Luxury Surfaces engineers prior to purchase.",
    cw - 8
  );
  doc.setFillColor(246, 241, 234);
  doc.setDrawColor(210, 198, 180);
  doc.rect(mx, pageH - 42, cw, 20, "FD");
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(discLines, mx + 4, pageH - 36);

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawChrome(i, totalPages);
  }

  doc.save(`${project.id}-intioss-visualizer-spec.pdf`);
}
