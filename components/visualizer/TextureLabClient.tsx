"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Grid2x2,
  Layers,
  ShieldCheck,
  Upload,
  XCircle,
  ZoomIn,
} from "lucide-react";
import type { CatalogStoneExtended } from "@/lib/visualizer/types";

interface SlabCorner {
  label: string;
  x: number;
  y: number;
}

interface TextureValidationReport {
  textureId: string;
  materialValidationStatus: "accepted" | "needs_review" | "rejected";
  sourceAssetType: string;
  slabDetectionConfidence: number;
  boundaryReliability: number;
  cornersValid: boolean;
  backgroundLeakageRatio: number;
  standExclusionVerified: boolean;
  alphaOpaqueVerified: boolean;
  usableWidth: number;
  usableHeight: number;
  colorHistogramCorrelation?: number | null;
  veinStructureSsim?: number | null;
  warnings: string[];
  rejectionReasons: string[];
}

interface PreparedTextureContract {
  textureId?: string;
  stoneId?: string;
  sourceAssetId?: string;
  sourceImageDimensions?: { width: number; height: number };
  sourceAssetType?: string;
  slabCorners?: SlabCorner[];
  textureDimensions?: { width: number; height: number } | null;
  physicalSlabDimensions?: {
    slabWidthMm?: number | null;
    slabHeightMm?: number | null;
    slabThicknessMm?: number | null;
    dimensionsVerified?: boolean;
    dimensionsSource?: string;
    aspectRatio?: number;
    scaleStatus?: string;
  };
  dimensionsVerified?: boolean;
  colorSpace?: string;
  alphaStatus?: string;
  textureType?: string;
  cropProvenance?: string;
  geometryProvenance?: string;
  materialValidationStatus?: "accepted" | "needs_review" | "rejected";
  validationReport?: TextureValidationReport;
  warnings?: string[];
  cacheHit?: boolean;
  processingTimeMs?: number;
  preparedTexturePngBase64?: string | null;
  interiorTexturePngBase64?: string | null;
  diagnostics?: {
    detectedBoxPngBase64?: string | null;
    slabMaskPngBase64?: string | null;
    detectedCornersPngBase64?: string | null;
    cleanSourceRegionPngBase64?: string | null;
    interiorCropPngBase64?: string | null;
    fidelityComparisonPngBase64?: string | null;
  } | null;
  status?: string;
  error?: { code?: string; message?: string };
}

interface BookmatchResponse {
  textureId?: string;
  arrangement?: string;
  isSimulatedDigitalBookmatch?: boolean;
  disclaimer?: string;
  dimensions?: { width: number; height: number };
  previewPngBase64?: string;
  processingTimeMs?: number;
  status?: string;
  error?: { code?: string; message?: string };
}

interface Props {
  stones: CatalogStoneExtended[];
}

type BookmatchArrangement =
  | "original"
  | "horizontal_mirror"
  | "vertical_mirror"
  | "two_slab"
  | "four_slab";

export default function TextureLabClient({ stones }: Props) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    stones.find((s) => s.slug === "thassos-white-marble")?.slug ||
      stones[0]?.slug ||
      ""
  );
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [customPreviewUrl, setCustomPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [abortedCount, setAbortedCount] = useState(0);
  const [result, setResult] = useState<PreparedTextureContract | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [arrangement, setArrangement] = useState<BookmatchArrangement>("two_slab");
  const [bookmatchLoading, setBookmatchLoading] = useState(false);
  const [bookmatchResult, setBookmatchResult] = useState<BookmatchResponse | null>(null);
  const [zoomLevel, setZoomLevel] = useState<1 | 2 | 4>(1);

  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedStone = stones.find((s) => s.slug === selectedSlug) || null;
  const originalPreviewSrc = customPreviewUrl || selectedStone?.primaryImage || "";

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (customPreviewUrl) {
        URL.revokeObjectURL(customPreviewUrl);
      }
    };
  }, [customPreviewUrl]);

  async function runPrepare(overrideSlug?: string, overrideFile?: File | null) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const targetSlug = overrideSlug ?? selectedSlug;
    const targetFile = overrideFile !== undefined ? overrideFile : customFile;

    setLoading(true);
    setErrorMsg(null);
    setBookmatchResult(null);

    try {
      let res: Response;
      if (targetFile) {
        const form = new FormData();
        form.append("file", targetFile, targetFile.name);
        form.append("stoneId", targetSlug || "custom-upload");
        form.append("projectId", "dev-texture-lab");
        form.append("sourceAssetId", `upload-${targetFile.name}`);
        form.append("includeDiagnostics", "true");
        res = await fetch("/api/visualizer/textures/prepare", {
          method: "POST",
          body: form,
          signal: controller.signal,
        });
      } else {
        res = await fetch("/api/visualizer/textures/prepare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stoneId: targetSlug,
            projectId: "dev-texture-lab",
            includeDiagnostics: true,
          }),
          signal: controller.signal,
        });
      }

      if (controller.signal.aborted) return;
      const data = (await res.json()) as PreparedTextureContract;
      if (controller.signal.aborted) return;

      if (!res.ok || data.status === "error") {
        setErrorMsg(data.error?.message || `HTTP ${res.status}`);
        setResult(null);
      } else {
        setResult(data);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAbortedCount((c) => c + 1);
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : "Failed to prepare texture.");
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }

  async function runBookmatch(nextArrangement: BookmatchArrangement) {
    setArrangement(nextArrangement);
    if (!result?.textureId) return;
    setBookmatchLoading(true);
    try {
      const res = await fetch("/api/visualizer/textures/bookmatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textureId: result.textureId,
          projectId: "dev-texture-lab",
          arrangement: nextArrangement,
        }),
      });
      const data = (await res.json()) as BookmatchResponse;
      setBookmatchResult(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Bookmatch preview failed.");
    } finally {
      setBookmatchLoading(false);
    }
  }

  function handleStoneChange(slug: string) {
    setSelectedSlug(slug);
    setCustomFile(null);
    if (customPreviewUrl) {
      URL.revokeObjectURL(customPreviewUrl);
      setCustomPreviewUrl(null);
    }
    void runPrepare(slug, null);
  }

  function handleFileSelected(file: File | null) {
    if (!file) return;
    if (customPreviewUrl) {
      URL.revokeObjectURL(customPreviewUrl);
    }
    const url = URL.createObjectURL(file);
    setCustomFile(file);
    setCustomPreviewUrl(url);
    void runPrepare(selectedSlug, file);
  }

  const status = result?.materialValidationStatus;
  const report = result?.validationReport;

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 p-6 md:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-800 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-amber-400 font-semibold">
              <Cpu className="w-3.5 h-3.5" />
              INTIOSS Phase 05 Dev Texture Lab
            </div>
            <h1 className="text-2xl font-semibold mt-1">
              Authentic Natural Stone Texture Preparation &amp; Material Fidelity
            </h1>
            <p className="text-sm text-stone-400 mt-1">
              Strict Material Lock (no recoloring, CLAHE, sharpening, or AI vein invention). Dev-only verification lab.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              data-testid="aborted-count"
              className="text-xs px-2.5 py-1 rounded bg-stone-900 border border-stone-800 text-stone-400"
            >
              Aborted Stale Requests: {abortedCount}
            </span>
            <button
              type="button"
              data-testid="prepare-button"
              onClick={() => void runPrepare()}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 disabled:opacity-50 transition"
            >
              {loading ? "Preparing Texture..." : "Prepare Texture"}
            </button>
          </div>
        </header>

        {/* Controls */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-stone-900/70 border border-stone-800 rounded-xl p-4">
          <div className="md:col-span-2">
            <label className="block text-xs uppercase tracking-wider text-stone-400 mb-1.5">
              Canonical INTIOSS Catalog Stone ({stones.length} Slabs)
            </label>
            <select
              data-testid="stone-select"
              value={selectedSlug}
              onChange={(e) => handleStoneChange(e.target.value)}
              className="w-full bg-stone-950 border border-stone-700 rounded-lg px-3 py-2 text-sm text-stone-100 focus:outline-none focus:border-amber-500"
            >
              {stones.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name} — {s.subCategory} ({s.widthMm}×{s.heightMm} mm)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-stone-400 mb-1.5">
              Custom Slab / Room Photo Test Upload
            </label>
            <input
              ref={fileInputRef}
              data-testid="custom-file-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0] || null)}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-sm"
              >
                <Upload className="w-4 h-4 text-amber-400" />
                {customFile ? customFile.name : "Upload Image"}
              </button>
              <button
                type="button"
                data-testid="test-installed-room-btn"
                onClick={() => {
                  setCustomFile(null);
                  void runPrepare("__negative_installed_room__", null);
                }}
                disabled={loading}
                className="px-3 py-2 rounded-lg bg-red-950/70 hover:bg-red-900/70 border border-red-800/80 text-xs text-red-200 whitespace-nowrap disabled:opacity-50"
              >
                Test Room Photo
              </button>
            </div>
          </div>
        </section>

        {errorMsg && (
          <div
            data-testid="error-banner"
            className="flex items-center gap-2 bg-red-950/60 border border-red-800 text-red-200 px-4 py-3 rounded-xl text-sm"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Validation & Contract Summary */}
        {result && (
          <section
            data-testid="contract-summary"
            className="grid grid-cols-2 md:grid-cols-6 gap-3 bg-stone-900/70 border border-stone-800 rounded-xl p-4 text-xs"
          >
            <div>
              <div className="text-stone-400">Validation Status</div>
              <div
                data-testid="validation-status"
                className="mt-1 inline-flex items-center gap-1.5 font-semibold text-sm"
              >
                {status === "accepted" && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                )}
                {status === "needs_review" && (
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                )}
                {status === "rejected" && (
                  <XCircle className="w-4 h-4 text-red-400" />
                )}
                <span className="uppercase">{status}</span>
              </div>
            </div>
            <div>
              <div className="text-stone-400">Source Classification</div>
              <div data-testid="source-asset-type" className="mt-1 font-mono text-stone-200">
                {result.sourceAssetType}
              </div>
            </div>
            <div>
              <div className="text-stone-400">Physical Dimensions</div>
              <div className="mt-1 font-mono text-stone-200">
                {result.physicalSlabDimensions?.slabWidthMm ?? "—"}×
                {result.physicalSlabDimensions?.slabHeightMm ?? "—"}×
                {result.physicalSlabDimensions?.slabThicknessMm ?? "—"} mm
              </div>
              <div className="text-[11px] text-stone-400">
                {result.physicalSlabDimensions?.scaleStatus}
              </div>
            </div>
            <div>
              <div className="text-stone-400">Texture &amp; Color</div>
              <div className="mt-1 font-mono text-stone-200">
                {result.textureDimensions
                  ? `${result.textureDimensions.width}×${result.textureDimensions.height}px`
                  : "—"}
              </div>
              <div className="text-[11px] text-stone-400">
                {result.colorSpace} · {result.alphaStatus}
              </div>
            </div>
            <div>
              <div className="text-stone-400">Fidelity &amp; Leakage</div>
              <div className="mt-1 font-mono text-stone-200">
                Corr: {report?.colorHistogramCorrelation?.toFixed(4) ?? "—"} · SSIM:{" "}
                {report?.veinStructureSsim?.toFixed(4) ?? "—"}
              </div>
              <div className="text-[11px] text-stone-400">
                Leakage: {((report?.backgroundLeakageRatio ?? 0) * 100).toFixed(2)}%
              </div>
            </div>
            <div>
              <div className="text-stone-400">Latency &amp; Cache</div>
              <div data-testid="latency-cache" className="mt-1 font-mono text-stone-200">
                {result.processingTimeMs} ms ·{" "}
                <span data-testid="cache-hit">{result.cacheHit ? "CACHE HIT" : "FRESH"}</span>
              </div>
              <div className="text-[11px] text-stone-400">
                ID: {result.textureId?.slice(0, 14)}
              </div>
            </div>
          </section>
        )}

        {report && report.rejectionReasons.length > 0 && (
          <div
            data-testid="rejection-reasons"
            className="bg-red-950/50 border border-red-800 rounded-xl p-4 text-sm text-red-200"
          >
            <div className="font-semibold mb-1">Rejection Reasons:</div>
            <ul className="list-disc list-inside space-y-0.5 font-mono text-xs">
              {report.rejectionReasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}

        {report && report.warnings.length > 0 && (
          <div className="bg-amber-950/40 border border-amber-800/70 rounded-xl p-3 text-xs text-amber-200">
            <span className="font-semibold">Warnings: </span>
            {report.warnings.join(" | ")}
          </div>
        )}

        {/* Visual Pipeline Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ImageCard
            title="1. Original Slab Photograph"
            src={originalPreviewSrc}
            subtitle={
              result?.sourceImageDimensions
                ? `${result.sourceImageDimensions.width}×${result.sourceImageDimensions.height} px`
                : "Source asset"
            }
          />
          <ImageCard
            title="2. Grounding DINO + SAM 2.1 Mask"
            src={
              result?.diagnostics?.slabMaskPngBase64
                ? `data:image/png;base64,${result.diagnostics.slabMaskPngBase64}`
                : ""
            }
            subtitle={`Stand excluded: ${report?.standExclusionVerified ? "Yes" : "No"}`}
          />
          <ImageCard
            title="3. Detected Corners & Quad"
            src={
              result?.diagnostics?.detectedCornersPngBase64
                ? `data:image/png;base64,${result.diagnostics.detectedCornersPngBase64}`
                : ""
            }
            subtitle={`Corners valid: ${report?.cornersValid ? "Yes" : "No"}`}
          />
          <ImageCard
            title="4. Perspective-Rectified Full Slab"
            src={
              result?.preparedTexturePngBase64
                ? `data:image/png;base64,${result.preparedTexturePngBase64}`
                : ""
            }
            subtitle={result?.cropProvenance || "Rectified slab"}
          />
          <ImageCard
            title="5. Clean Interior Slab Crop"
            src={
              result?.interiorTexturePngBase64
                ? `data:image/png;base64,${result.interiorTexturePngBase64}`
                : result?.diagnostics?.interiorCropPngBase64
                  ? `data:image/png;base64,${result.diagnostics.interiorCropPngBase64}`
                  : ""
            }
            subtitle="Guaranteed edge-clean interior crop"
          />
          <div className="bg-stone-900/70 border border-stone-800 rounded-xl p-3 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-sm font-medium">6. High-Zoom Vein Fidelity</h3>
                <p className="text-xs text-stone-400">Original vs Prepared Center Zoom</p>
              </div>
              <div className="inline-flex items-center gap-1">
                <ZoomIn className="w-3.5 h-3.5 text-stone-400 mr-1" />
                {([1, 2, 4] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoomLevel(z)}
                    className={`px-2 py-0.5 text-xs rounded ${
                      zoomLevel === z
                        ? "bg-amber-500 text-stone-950 font-semibold"
                        : "bg-stone-800 text-stone-300"
                    }`}
                  >
                    {z}x
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 bg-stone-950 rounded-lg overflow-hidden flex items-center justify-center min-h-[200px]">
              {result?.diagnostics?.fidelityComparisonPngBase64 ? (
                <img
                  src={`data:image/png;base64,${result.diagnostics.fidelityComparisonPngBase64}`}
                  alt="High-zoom vein fidelity comparison"
                  style={{ transform: `scale(${zoomLevel})` }}
                  className="max-h-64 object-contain transition-transform duration-200"
                />
              ) : (
                <span className="text-xs text-stone-500">Run preparation to inspect fidelity</span>
              )}
            </div>
          </div>
        </section>

        {/* Bookmatch Preview Section */}
        <section className="bg-stone-900/70 border border-stone-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Grid2x2 className="w-4 h-4 text-amber-400" />
                Deterministic Bookmatch Previews
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                {bookmatchResult?.disclaimer ||
                  "Simulated digital bookmatch from a single prepared slab texture; does not guarantee physical consecutive-slab inventory."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["original", "Original"],
                  ["horizontal_mirror", "H-Mirror"],
                  ["vertical_mirror", "V-Mirror"],
                  ["two_slab", "2-Slab Bookmatch"],
                  ["four_slab", "4-Slab Quadmatch"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  data-testid={`bookmatch-${key}`}
                  disabled={!result?.textureId || bookmatchLoading}
                  onClick={() => void runBookmatch(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition disabled:opacity-40 ${
                    arrangement === key && bookmatchResult
                      ? "bg-amber-500 text-stone-950 border-amber-400"
                      : "bg-stone-800 text-stone-200 border-stone-700 hover:bg-stone-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-stone-950 border border-stone-800 rounded-lg min-h-[260px] flex items-center justify-center p-4">
            {bookmatchLoading ? (
              <span className="text-sm text-stone-400">Rendering bookmatch preview...</span>
            ) : bookmatchResult?.previewPngBase64 ? (
              <div className="space-y-2 text-center">
                <img
                  data-testid="bookmatch-preview-img"
                  src={`data:image/png;base64,${bookmatchResult.previewPngBase64}`}
                  alt={`Bookmatch preview ${bookmatchResult.arrangement}`}
                  className="max-h-96 mx-auto rounded border border-stone-800 object-contain"
                />
                <div className="text-xs text-stone-400 font-mono">
                  {bookmatchResult.arrangement} · {bookmatchResult.dimensions?.width}×
                  {bookmatchResult.dimensions?.height} px · {bookmatchResult.processingTimeMs} ms
                </div>
              </div>
            ) : (
              <div className="text-xs text-stone-500 flex items-center gap-2">
                <Layers className="w-4 h-4" />
                Prepare an accepted slab texture, then click 2-Slab or 4-Slab Bookmatch.
              </div>
            )}
          </div>
        </section>

        <footer className="text-xs text-stone-500 flex items-center gap-2 pt-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          Strict Material Lock active: Zero artificial color shifts, contrast stretching, sharpening, or generative fills.
        </footer>
      </div>
    </div>
  );
}

function ImageCard({
  title,
  src,
  subtitle,
}: {
  title: string;
  src: string;
  subtitle?: string;
}) {
  return (
    <div className="bg-stone-900/70 border border-stone-800 rounded-xl p-3 flex flex-col">
      <div className="mb-2">
        <h3 className="text-sm font-medium">{title}</h3>
        {subtitle && <p className="text-xs text-stone-400">{subtitle}</p>}
      </div>
      <div className="flex-1 bg-stone-950 rounded-lg overflow-hidden flex items-center justify-center min-h-[200px] p-2">
        {src ? (
          <img
            src={src}
            alt={title}
            className="max-h-64 w-auto object-contain rounded"
          />
        ) : (
          <span className="text-xs text-stone-500">Not available</span>
        )}
      </div>
    </div>
  );
}
