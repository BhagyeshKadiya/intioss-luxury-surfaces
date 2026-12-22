import { jsPDF, GState } from "jspdf";
import { StoneProduct } from "@/lib/types";
import { SITE_CONFIG } from "@/lib/config";
import { extractPureSlabCanvas } from "@/lib/visualizer/cv/bookmatch";

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawSecurityWatermarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((-26 * Math.PI) / 180);
  const fontSize = Math.max(18, Math.round(Math.min(w, h) * 0.055));
  ctx.font = `600 ${fontSize}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const stepX = fontSize * 9;
  const stepY = fontSize * 4.5;

  for (let y = -h * 1.2; y <= h * 1.2; y += stepY) {
    for (let x = -w * 1.2; x <= w * 1.2; x += stepX) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
      ctx.fillText("INTIOSS", x + 1, y + 1);
      ctx.fillStyle = "rgba(48, 12, 22, 0.14)";
      ctx.fillText("INTIOSS", x, y);
    }
  }
  ctx.restore();
}

async function prepareWatermarkedImage(
  src: string,
  maxWidth = 1100
): Promise<LoadedImage | null> {
  try {
    const img = await loadImageElement(src);
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, w, h);
    drawSecurityWatermarkOnCanvas(ctx, w, h);

    return {
      dataUrl: canvas.toDataURL("image/jpeg", 0.86),
      width: w,
      height: h,
    };
  } catch {
    return null;
  }
}

async function createBookmatchPreviewImage(
  slabSrc: string,
  maxWidth = 1200
): Promise<LoadedImage | null> {
  try {
    const img = await loadImageElement(slabSrc);
    const pureSlab = extractPureSlabCanvas(img);
    const halfW = Math.round(maxWidth / 2);
    const h = Math.max(1, Math.round((pureSlab.height / pureSlab.width) * halfW));
    const totalW = halfW * 2;

    const canvas = document.createElement("canvas");
    canvas.width = totalW;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Left panel (pure stone slab)
    ctx.drawImage(pureSlab, 0, 0, halfW, h);

    // Right panel (mirrored horizontally for true bookmatch)
    ctx.save();
    ctx.translate(totalW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(pureSlab, 0, 0, halfW, h);
    ctx.restore();

    // Fine gold bookmatch center seam line
    ctx.strokeStyle = "rgba(221, 182, 43, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(halfW, 0);
    ctx.lineTo(halfW, h);
    ctx.stroke();

    drawSecurityWatermarkOnCanvas(ctx, totalW, h);

    return {
      dataUrl: canvas.toDataURL("image/jpeg", 0.86),
      width: totalW,
      height: h,
    };
  } catch {
    return null;
  }
}

async function loadBrandLogo(): Promise<LoadedImage | null> {
  try {
    const img = await loadImageElement("/brand-logo.png");
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    return {
      dataUrl: canvas.toDataURL("image/png"),
      width: img.width,
      height: img.height,
    };
  } catch {
    return null;
  }
}

function resolveUseCaseLabel(src: string, index: number): string {
  const lower = src.toLowerCase();
  if (lower.includes("kitchen") || lower.includes("countertop")) {
    return "Kitchen Countertop & Island";
  }
  if (lower.includes("bath")) {
    return "Master Spa Bathroom";
  }
  if (lower.includes("table")) {
    return "Bespoke Dining / Table Top";
  }
  if (lower.includes("cladding")) {
    return "Interior Architectural Wall Cladding";
  }
  if (lower.includes("floor")) {
    return "Architectural Flooring";
  }
  if (lower.includes("exterior")) {
    return "Exterior Architectural Facade";
  }
  return `Architectural Application 0${index + 1}`;
}

const VARIATION_NOTE =
  "Note: Images are for representation only. As a natural material, every slab is unique, and colour, veining and pattern may differ from what you see on screen. Slabs can be inspected in person before your selection is finalised.";

export async function generateIntiossProductPdf(product: StoneProduct): Promise<void> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const MAROON_DEEP: [number, number, number] = [48, 12, 22];
  const MAROON: [number, number, number] = [84, 27, 42];
  const GOLD: [number, number, number] = [221, 182, 43];
  const IVORY: [number, number, number] = [250, 247, 242];
  const STONE_DARK: [number, number, number] = [41, 37, 36];
  const STONE_MUTED: [number, number, number] = [100, 95, 90];

  // Load assets in parallel
  const useCaseUrls = (product.galleryImages || [])
    .filter((img) => img !== product.primaryImage)
    .slice(0, 4);

  const [logoImg, slabImg, bookmatchImg, ...useCaseImgs] = await Promise.all([
    loadBrandLogo(),
    prepareWatermarkedImage(product.primaryImage, 1200),
    createBookmatchPreviewImage(product.primaryImage, 1200),
    ...useCaseUrls.map((url) => prepareWatermarkedImage(url, 900)),
  ]);

  const applyPageChrome = (pageNum: number, totalPages: number) => {
    // Ivory background tint on full page
    // Note: we draw header/footer/watermark AFTER content or background first;
    // here we draw header, footer, and translucent security watermark on top.

    // Top header band
    doc.setFillColor(...MAROON_DEEP);
    doc.rect(0, 0, pageWidth, 18, "F");

    // Gold bottom rule under header
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.6);
    doc.line(0, 18, pageWidth, 18);

    // Logo in header (inside a clean ivory pill so dark logo is crisp)
    if (logoImg) {
      const logoH = 10;
      const logoW = Math.min(34, (logoImg.width / logoImg.height) * logoH);
      doc.setFillColor(...IVORY);
      doc.roundedRect(marginX, 3.5, logoW + 4, 11, 1.5, 1.5, "F");
      doc.addImage(logoImg.dataUrl, "PNG", marginX + 2, 4, logoW, logoH);
    } else {
      doc.setTextColor(...GOLD);
      doc.setFont("times", "bold");
      doc.setFontSize(13);
      doc.text("INTIOSS", marginX, 11);
    }

    // Header right label
    doc.setTextColor(...GOLD);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text("ARCHITECTURAL STONE DOSSIER", pageWidth - marginX, 8.5, {
      align: "right",
    });
    doc.setTextColor(235, 228, 220);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(
      `${product.name.toUpperCase()} · ${product.subCategory || product.category}`,
      pageWidth - marginX,
      13.5,
      { align: "right" }
    );

    // Diagonal Page Security Watermark
    doc.saveGraphicsState();
    const gState = new GState({ opacity: 0.065 });
    doc.setGState(gState);
    doc.setTextColor(...MAROON);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("INTIOSS LUXURY SURFACES", pageWidth / 2, pageHeight * 0.36, {
      align: "center",
      angle: 32,
    });
    doc.text("INTIOSS LUXURY SURFACES", pageWidth / 2, pageHeight * 0.72, {
      align: "center",
      angle: 32,
    });
    doc.restoreGraphicsState();

    // Footer bar
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.4);
    doc.line(marginX, pageHeight - 16, pageWidth - marginX, pageHeight - 16);

    doc.setTextColor(...STONE_MUTED);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(6.2);
    doc.text(VARIATION_NOTE, marginX, pageHeight - 12);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(
      `INTIOSS Luxury Surfaces · ${SITE_CONFIG.phoneDisplay} · ${SITE_CONFIG.email} · https://intioss.com`,
      marginX,
      pageHeight - 7
    );
    doc.setTextColor(...MAROON);
    doc.setFont("helvetica", "bold");
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - marginX, pageHeight - 7, {
      align: "right",
    });
  };

  // ============================================================================
  // PAGE 1: COVER, SLAB PHOTO, SPECIFICATIONS & OVERVIEW
  // ============================================================================
  doc.setFillColor(...IVORY);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  let y = 26;

  // Category Eyebrow
  doc.setTextColor(...MAROON);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  const rawOrigin = product.specs.countryOfOrigin || product.origin || "";
  const originLabel = /exotic quarry/i.test(rawOrigin) ? "" : rawOrigin;
  const eyebrowParts = [
    product.category.toUpperCase(),
    (product.subCategory || "LUXURY STONE").toUpperCase(),
    ...(originLabel ? [originLabel.toUpperCase()] : []),
  ];
  doc.text(eyebrowParts.join("  ·  "), marginX, y);
  y += 7;

  // Product Title
  doc.setTextColor(...MAROON_DEEP);
  doc.setFont("times", "bold");
  doc.setFontSize(24);
  doc.text(product.name, marginX, y);
  y += 5;

  // Subtitle
  doc.setTextColor(...STONE_MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(
    `Color: ${product.colorDisplay || product.colorFamily}  ·  Pattern: ${product.veining}  ·  Availability: ${product.availability}`,
    marginX,
    y
  );
  y += 5;

  // Hero Slab Image
  if (slabImg) {
    const maxSlabH = 92;
    const ratio = slabImg.width / slabImg.height;
    let drawW = contentWidth;
    let drawH = drawW / ratio;
    if (drawH > maxSlabH) {
      drawH = maxSlabH;
      drawW = drawH * ratio;
    }
    const drawX = marginX + (contentWidth - drawW) / 2;

    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.rect(drawX - 0.5, y - 0.5, drawW + 1, drawH + 1);
    doc.addImage(slabImg.dataUrl, "JPEG", drawX, y, drawW, drawH);
    y += drawH + 6;
  }

  // Technical Specifications Box
  const specRows: [string, string][] = [
    ["Slab Dimensions", product.specs.dimensions || "On request"],
    ["Thickness", product.thicknesses.join(", ") || "On request"],
    ...(originLabel ? [["Origin", originLabel] as [string, string]] : []),
    ...(product.finishes.length > 0
      ? [["Available Finishes", product.finishes.join(", ")] as [string, string]]
      : []),
    ["Applications", (product.applications || []).join(", ")],
  ];
  const specBoxH = 12 + specRows.length * 5.5 + 3;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.4);
  doc.rect(marginX, y, contentWidth, specBoxH, "FD");

  doc.setFillColor(...MAROON_DEEP);
  doc.rect(marginX, y, contentWidth, 8, "F");
  doc.setTextColor(...GOLD);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("TECHNICAL SPECIFICATIONS", marginX + 4, y + 5.3);

  let specY = y + 13.5;
  specRows.forEach(([label, val]) => {
    doc.setTextColor(...STONE_MUTED);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(label.toUpperCase(), marginX + 4, specY);

    doc.setTextColor(...STONE_DARK);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    const wrappedVal = doc.splitTextToSize(val, contentWidth - 52);
    doc.text(wrappedVal[0] || "", marginX + 46, specY);
    specY += 5.5;
  });

  y += specBoxH + 6;

  // Stone Overview Description
  doc.setTextColor(...MAROON_DEEP);
  doc.setFont("times", "bold");
  doc.setFontSize(12);
  doc.text("Stone Overview", marginX, y);
  y += 5;

  doc.setTextColor(...STONE_DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const descLines = doc.splitTextToSize(product.description, contentWidth);
  doc.text(descLines, marginX, y);
  y += descLines.length * 4.2 + 5;

  // Recommended Care
  if (product.specs.recommendedCare && y < pageHeight - 40) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(220, 210, 195);
    const careLines = doc.splitTextToSize(
      `Care & Maintenance: ${product.specs.recommendedCare}`,
      contentWidth - 8
    );
    const careBoxH = careLines.length * 4 + 6;
    doc.rect(marginX, y, contentWidth, careBoxH, "FD");
    doc.setTextColor(...MAROON);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(careLines, marginX + 4, y + 5);
  }

  // ============================================================================
  // PAGE 2: BOOKMATCH PREVIEW & ARCHITECTURAL USE CASES
  // ============================================================================
  doc.addPage();
  doc.setFillColor(...IVORY);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  y = 26;

  // Bookmatch Section
  doc.setTextColor(...MAROON);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("BOOKMATCH SEQUENCING PREVIEW", marginX, y);
  y += 5;

  doc.setTextColor(...MAROON_DEEP);
  doc.setFont("times", "bold");
  doc.setFontSize(15);
  doc.text(`${product.name} — Mirror-Matched Slab Composition`, marginX, y);
  y += 5;

  if (bookmatchImg) {
    const maxBmH = 68;
    const bmRatio = bookmatchImg.width / bookmatchImg.height;
    let bmW = contentWidth;
    let bmH = bmW / bmRatio;
    if (bmH > maxBmH) {
      bmH = maxBmH;
      bmW = bmH * bmRatio;
    }
    const bmX = marginX + (contentWidth - bmW) / 2;
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.rect(bmX - 0.5, y - 0.5, bmW + 1, bmH + 1);
    doc.addImage(bookmatchImg.dataUrl, "JPEG", bmX, y, bmW, bmH);
    y += bmH + 8;
  }

  // Use Cases Grid (2 columns x 2 rows)
  doc.setTextColor(...MAROON);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("ARCHITECTURAL SPACE APPLICATIONS", marginX, y);
  y += 5;

  doc.setTextColor(...MAROON_DEEP);
  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.text("Use-Case Applications", marginX, y);
  y += 5;

  const colGap = 6;
  const cardW = (contentWidth - colGap) / 2;
  const imgBoxH = 58;
  const captionH = 8;

  let maxCardBottom = y;
  useCaseUrls.forEach((url, idx) => {
    const imgData = useCaseImgs[idx];
    if (!imgData) return;

    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cardX = marginX + col * (cardW + colGap);
    const cardY = y + row * (imgBoxH + captionH + 5);
    maxCardBottom = Math.max(maxCardBottom, cardY + imgBoxH + captionH);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.35);
    doc.rect(cardX, cardY, cardW, imgBoxH + captionH, "FD");

    // Fit image inside cardW x imgBoxH
    const r = imgData.width / imgData.height;
    let dw = cardW - 2;
    let dh = dw / r;
    if (dh > imgBoxH - 2) {
      dh = imgBoxH - 2;
      dw = dh * r;
    }
    const dx = cardX + (cardW - dw) / 2;
    const dy = cardY + (imgBoxH - dh) / 2;
    doc.addImage(imgData.dataUrl, "JPEG", dx, dy, dw, dh);

    doc.setFillColor(...MAROON_DEEP);
    doc.rect(cardX, cardY + imgBoxH, cardW, captionH, "F");
    doc.setTextColor(...GOLD);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text(resolveUseCaseLabel(url, idx).toUpperCase(), cardX + cardW / 2, cardY + imgBoxH + 5.2, {
      align: "center",
    });
  });

  if (maxCardBottom > y) {
    doc.setTextColor(...STONE_MUTED);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.2);
    const variationLines = doc.splitTextToSize(VARIATION_NOTE, contentWidth);
    doc.text(variationLines, marginX, maxCardBottom + 5.5);
  }

  // ============================================================================
  // PAGE 3: ARCHITECTURAL ADVISORY FAQs & INTIOSS STOCKYARD CONCIERGE
  // ============================================================================
  doc.addPage();
  doc.setFillColor(...IVORY);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  y = 26;
  doc.setTextColor(...MAROON);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("ARCHITECTURAL ADVISORY & TECHNICAL INQUIRIES", marginX, y);
  y += 5;

  doc.setTextColor(...MAROON_DEEP);
  doc.setFont("times", "bold");
  doc.setFontSize(16);
  doc.text(`${product.name} — Key Specifications & FAQs`, marginX, y);
  y += 7;

  const faqs = (product.faqs || []).slice(0, 6);
  faqs.forEach((faq, idx) => {
    if (y > pageHeight - 52) return;
    doc.setTextColor(...MAROON_DEEP);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    const qLines = doc.splitTextToSize(`0${idx + 1}. ${faq.question}`, contentWidth);
    doc.text(qLines, marginX, y);
    y += qLines.length * 4 + 1.5;

    doc.setTextColor(...STONE_DARK);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    const aLines = doc.splitTextToSize(faq.answer, contentWidth);
    doc.text(aLines, marginX, y);
    y += aLines.length * 3.8 + 4;

    doc.setDrawColor(221, 182, 43);
    doc.setLineWidth(0.2);
    doc.line(marginX, y - 2, pageWidth - marginX, y - 2);
  });

  // Concierge Footer Callout Box
  const boxY = Math.max(y + 4, pageHeight - 52);
  doc.setFillColor(...MAROON_DEEP);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.6);
  doc.rect(marginX, boxY, contentWidth, 30, "FD");

  doc.setTextColor(...GOLD);
  doc.setFont("times", "bold");
  doc.setFontSize(12);
  doc.text("INTIOSS Private Stockyard Viewing & Turnkey Dispatch", marginX + 6, boxY + 8);

  doc.setTextColor(250, 247, 242);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.text(
    "Experience Centres & Stockyards: Mumbai · Silvassa · Kishangarh",
    marginX + 6,
    boxY + 14.5
  );
  doc.text(
    `Concierge Desk: ${SITE_CONFIG.phoneDisplay}  |  Email: ${SITE_CONFIG.email}  |  Web: https://intioss.com/products/${product.slug}`,
    marginX + 6,
    boxY + 20.5
  );
  doc.setTextColor(...GOLD);
  doc.setFontSize(7.5);
  doc.text(
    "INTIOSS Group Companies — Quality Marble · Marmo Granite International · Gandhi Civil Decor",
    marginX + 6,
    boxY + 26
  );

  // Stamp header, watermark & footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    applyPageChrome(i, totalPages);
  }

  doc.save(`${product.slug}-intioss-dossier.pdf`);
}
