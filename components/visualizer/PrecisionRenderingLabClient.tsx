"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  Layers,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { CatalogStoneExtended, VisualizerSpace } from "@/lib/visualizer/types";

interface Props {
  spaces: VisualizerSpace[];
  stones: CatalogStoneExtended[];
}

interface AnalyzedSpaceState {
  spaceId: string;
  targetMaskBase64: string;
  protectedMaskBase64: string | null;
  depthMapBase64: string | null;
  perspectiveGridBase64: string | null;
  surfaceId: string;
  surfaceType: string;
  maskProvenance: string;
  geometryId: string;
  geometryVersion: number;
  geometryProvenance: string;
  orientationConsistencyStatus: string;
  homographyPlaneToImage: number[][];
  homographyImageToPlane: number[][];
}

interface RenderResponse {
  renderId?: string;
  stoneId?: string;
  renderStatus?: "completed" | "needs_review" | "rejected";
  lightingMode?: string;
  coverageRatio?: number;
  protectedLeakagePixels?: number;
  outsideMaskLeakagePixels?: number;
  invalidProjectionPixels?: number;
  cacheHit?: boolean;
  processingTimeMs?: number;
  outputDimensions?: { width: number; height: number };
  warnings?: string[];
  rejectionReasons?: string[];
  timing?: Record<string, number>;
  renderedPngBase64?: string | null;
  hardMaskPngBase64?: string | null;
  warpedTexturePngBase64?: string | null;
  effectiveMaskPngBase64?: string | null;
  status?: string;
  error?: { code?: string; message?: string };
}

function b64PngToBlob(b64: string): Blob {
  const clean = b64.replace(/^data:image\/\w+;base64,/, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
}

export default function PrecisionRenderingLabClient({ spaces, stones }: Props) {
  const [selectedSpaceId, setSelectedSpaceId] = useState<string>(
    spaces.find((s) => s.id === "statuario-grey-living")?.id || spaces[0]?.id || ""
  );
  const [selectedStoneSlug, setSelectedStoneSlug] = useState<string>(
    stones.find((s) => s.slug === "thassos-white-marble")?.slug || stones[0]?.slug || ""
  );
  const [layout, setLayout] = useState<"continuous" | "repeated_slab" | "grid">("repeated_slab");
  const [rotation, setRotation] = useState<number>(0);
  const [scaleFactor, setScaleFactor] = useState<number>(1.0);
  const [bookmatch, setBookmatch] = useState<"off" | "two_slab" | "four_slab">("off");

  const [analyzing, setAnalyzing] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [abortedCount, setAbortedCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [analyzed, setAnalyzed] = useState<AnalyzedSpaceState | null>(null);
  const [preparedTexBySlug, setPreparedTexBySlug] = useState<
    Record<string, { textureId: string; previewB64: string | null }>
  >({});
  const [renderResult, setRenderResult] = useState<RenderResponse | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);

  const currentSpace = spaces.find((s) => s.id === selectedSpaceId) || spaces[0];
  const currentStone = stones.find((s) => s.slug === selectedStoneSlug) || stones[0];

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function analyzeSpace(spaceIdOverride?: string) {
    const sid = spaceIdOverride ?? selectedSpaceId;
    const sp = spaces.find((s) => s.id === sid);
    if (!sp) return;

    setAnalyzing(true);
    setErrorMsg(null);
    setRenderResult(null);

    try {
      const imgRes = await fetch(sp.imageUrl);
      const imgBlob = await imgRes.blob();

      // 1. Semantic detection + SAM 2.1 refinement
      const detForm = new FormData();
      detForm.append("file", imgBlob, `${sp.id}.png`);
      detForm.append("projectId", "dev-precision-render");
      detForm.append("imageId", sp.id);
      detForm.append("imageVersion", "1");
      detForm.append("useCase", "flooring");
      detForm.append("requestedSurfaceTypes", "floor");
      detForm.append("forceAi", "true");
      detForm.append("enableRefinement", "true");
      detForm.append("includeDiagnostics", "true");

      const detRes = await fetch("/api/visualizer/surfaces/detect", {
        method: "POST",
        body: detForm,
      });
      const detData = (await detRes.json()) as {
        surfaces?: Array<{
          surfaceId: string;
          surfaceType: string;
          validationStatus: string;
          maskPngBase64?: string;
        }>;
        protectedMaskPngBase64?: string;
        error?: { message?: string };
      };
      const floorSurf = detData.surfaces?.find(
        (s) => s.surfaceType === "floor" && s.maskPngBase64
      );
      if (!detRes.ok || !floorSurf?.maskPngBase64) {
        throw new Error(
          detData.error?.message || "No accepted floor surface detected for this space."
        );
      }

      // 2. Depth + Perspective Geometry
      const geomForm = new FormData();
      geomForm.append("file", imgBlob, `${sp.id}.png`);
      geomForm.append("targetMaskFile", b64PngToBlob(floorSurf.maskPngBase64), "target.png");
      if (detData.protectedMaskPngBase64) {
        geomForm.append(
          "protectedMaskFile",
          b64PngToBlob(detData.protectedMaskPngBase64),
          "protected.png"
        );
      }
      geomForm.append("projectId", "dev-precision-render");
      geomForm.append("imageId", sp.id);
      geomForm.append("imageVersion", "1");
      geomForm.append("surfaceId", floorSurf.surfaceId);
      geomForm.append("surfaceType", "floor");
      geomForm.append("forceGeometry", "true");

      const geomRes = await fetch("/api/visualizer/geometry/estimate", {
        method: "POST",
        body: geomForm,
      });
      const geomData = (await geomRes.json()) as {
        geometryId?: string;
        geometryVersion?: number;
        geometryMethod?: string;
        homographyPlaneToImage?: number[][];
        homographyImageToPlane?: number[][];
        qualityIndicators?: { orientationConsistencyStatus?: string };
        diagnostics?: { depthMapPngBase64?: string; perspectiveGridPngBase64?: string };
        error?: { message?: string };
      };

      if (
        !geomRes.ok ||
        !geomData.homographyPlaneToImage ||
        !geomData.homographyImageToPlane
      ) {
        throw new Error(geomData.error?.message || "Perspective geometry estimation failed.");
      }

      const state: AnalyzedSpaceState = {
        spaceId: sp.id,
        targetMaskBase64: floorSurf.maskPngBase64,
        protectedMaskBase64: detData.protectedMaskPngBase64 || null,
        depthMapBase64: geomData.diagnostics?.depthMapPngBase64 || null,
        perspectiveGridBase64: geomData.diagnostics?.perspectiveGridPngBase64 || null,
        surfaceId: floorSurf.surfaceId,
        surfaceType: "floor",
        maskProvenance: "accepted_automatic",
        geometryId: geomData.geometryId || "geom-1",
        geometryVersion: geomData.geometryVersion || 1,
        geometryProvenance: geomData.geometryMethod || "depth_anything_v2_ransac",
        orientationConsistencyStatus:
          geomData.qualityIndicators?.orientationConsistencyStatus || "consistent",
        homographyPlaneToImage: geomData.homographyPlaneToImage,
        homographyImageToPlane: geomData.homographyImageToPlane,
      };
      setAnalyzed(state);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Space analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function runPrecisionRender(opts?: {
    stoneSlug?: string;
    layout?: "continuous" | "repeated_slab" | "grid";
    rotation?: number;
    scale?: number;
    bookmatch?: "off" | "two_slab" | "four_slab";
    forceSurfaceType?: string;
  }) {
    if (!analyzed) {
      setErrorMsg("Analyze the space (Step 1) before generating a precision render.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const mySeq = ++seqRef.current;

    const targetStone = opts?.stoneSlug ?? selectedStoneSlug;
    const targetLayout = opts?.layout ?? layout;
    const targetRot = opts?.rotation ?? rotation;
    const targetScale = opts?.scale ?? scaleFactor;
    const targetBm = opts?.bookmatch ?? bookmatch;
    const targetSurfType = opts?.forceSurfaceType ?? analyzed.surfaceType;

    setRendering(true);
    setErrorMsg(null);

    try {
      // Ensure stone texture is prepared (cached in client map & persistent backend registry)
      let texInfo = preparedTexBySlug[targetStone];
      if (!texInfo) {
        const prepRes = await fetch("/api/visualizer/textures/prepare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stoneId: targetStone,
            projectId: "dev-precision-render",
            includeDiagnostics: false,
          }),
          signal: controller.signal,
        });
        const prepData = (await prepRes.json()) as {
          textureId?: string;
          preparedTexturePngBase64?: string | null;
          error?: { message?: string };
        };
        if (!prepRes.ok || !prepData.textureId) {
          throw new Error(prepData.error?.message || "Texture preparation failed.");
        }
        texInfo = {
          textureId: prepData.textureId,
          previewB64: prepData.preparedTexturePngBase64 || null,
        };
        setPreparedTexBySlug((prev) => ({ ...prev, [targetStone]: texInfo }));
      }

      if (controller.signal.aborted || seqRef.current !== mySeq) return;

      const renRes = await fetch("/api/visualizer/renderings/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: analyzed.spaceId,
          stoneId: targetStone,
          textureId: texInfo.textureId,
          projectId: "dev-precision-render",
          surfaceId: analyzed.surfaceId,
          surfaceType: targetSurfType,
          targetMaskBase64: analyzed.targetMaskBase64,
          protectedMaskBase64: analyzed.protectedMaskBase64,
          maskProvenance: analyzed.maskProvenance,
          geometryId: analyzed.geometryId,
          geometryVersion: analyzed.geometryVersion,
          geometryProvenance: analyzed.geometryProvenance,
          orientationConsistencyStatus: analyzed.orientationConsistencyStatus,
          homographyPlaneToImage: analyzed.homographyPlaneToImage,
          homographyImageToPlane: analyzed.homographyImageToPlane,
          layout: targetLayout,
          rotationDegrees: targetRot,
          scaleFactor: targetScale,
          bookmatch: targetBm,
          samplingMode: "bicubic_mip",
          outputMaxEdge: 1024,
          includeDiagnostics: true,
        }),
        signal: controller.signal,
      });

      if (controller.signal.aborted || seqRef.current !== mySeq) return;
      const renData = (await renRes.json()) as RenderResponse;
      if (controller.signal.aborted || seqRef.current !== mySeq) return;

      if (!renRes.ok || renData.status === "error") {
        setErrorMsg(renData.error?.message || `HTTP ${renRes.status}`);
      } else {
        setRenderResult(renData);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAbortedCount((c) => c + 1);
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : "Rendering failed.");
    } finally {
      if (abortRef.current === controller) {
        setRendering(false);
      }
    }
  }

  function handleDownloadPng() {
    if (!renderResult?.renderedPngBase64) return;
    const link = document.createElement("a");
    link.href = `data:image/png;base64,${renderResult.renderedPngBase64}`;
    link.download = `intioss-${selectedSpaceId}-${selectedStoneSlug}-p06.png`;
    link.click();
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 p-6 md:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-800 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-amber-400 font-semibold">
              <Cpu className="w-3.5 h-3.5" />
              INTIOSS Phase 06 Dev Precision Rendering Lab
            </div>
            <h1 className="text-2xl font-semibold mt-1">
              Opaque Perspective Stone Rendering &amp; Leakage Verification
            </h1>
            <p className="text-sm text-stone-400 mt-1">
              Unlit opaque replacement (`O = I*(1-M) + R*M`). Zero old marble vein bleed-through.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="aborted-count"
              className="text-xs px-2.5 py-1 rounded bg-stone-900 border border-stone-800 text-stone-400"
            >
              Aborted Stale Requests: {abortedCount}
            </span>
            <button
              type="button"
              data-testid="analyze-space-btn"
              onClick={() => void analyzeSpace()}
              disabled={analyzing || rendering}
              className="px-3.5 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-sm font-medium disabled:opacity-50"
            >
              {analyzing ? "Analyzing Space..." : "1. Analyze Space"}
            </button>
            <button
              type="button"
              data-testid="generate-render-btn"
              onClick={() => void runPrecisionRender()}
              disabled={!analyzed || analyzing || rendering}
              className="px-4 py-2 rounded-lg bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 disabled:opacity-50"
            >
              {rendering ? "Rendering..." : "2. Generate Image"}
            </button>
          </div>
        </header>

        {/* Controls */}
        <section className="grid grid-cols-1 md:grid-cols-6 gap-3 bg-stone-900/70 border border-stone-800 rounded-xl p-4 text-xs">
          <div className="md:col-span-2">
            <label className="block uppercase tracking-wider text-stone-400 mb-1">
              Indoor Space ({spaces.length})
            </label>
            <select
              data-testid="space-select"
              value={selectedSpaceId}
              onChange={(e) => {
                setSelectedSpaceId(e.target.value);
                setAnalyzed(null);
                setRenderResult(null);
              }}
              className="w-full bg-stone-950 border border-stone-700 rounded-lg px-2.5 py-2 text-sm text-stone-100"
            >
              {spaces.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name} ({sp.category})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block uppercase tracking-wider text-stone-400 mb-1">
              INTIOSS Stone ({stones.length})
            </label>
            <select
              data-testid="stone-select"
              value={selectedStoneSlug}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedStoneSlug(next);
                if (analyzed) void runPrecisionRender({ stoneSlug: next });
              }}
              className="w-full bg-stone-950 border border-stone-700 rounded-lg px-2.5 py-2 text-sm text-stone-100"
            >
              {stones.map((st) => (
                <option key={st.slug} value={st.slug}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block uppercase tracking-wider text-stone-400 mb-1">Layout</label>
            <select
              data-testid="layout-select"
              value={layout}
              onChange={(e) => {
                const next = e.target.value as "continuous" | "repeated_slab" | "grid";
                setLayout(next);
                if (analyzed) void runPrecisionRender({ layout: next });
              }}
              className="w-full bg-stone-950 border border-stone-700 rounded-lg px-2.5 py-2 text-sm text-stone-100"
            >
              <option value="repeated_slab">Repeated Slab</option>
              <option value="continuous">Continuous</option>
              <option value="grid">Grid</option>
            </select>
          </div>

          <div>
            <label className="block uppercase tracking-wider text-stone-400 mb-1">Rotation</label>
            <select
              data-testid="rotation-select"
              value={rotation}
              onChange={(e) => {
                const next = Number(e.target.value);
                setRotation(next);
                if (analyzed) void runPrecisionRender({ rotation: next });
              }}
              className="w-full bg-stone-950 border border-stone-700 rounded-lg px-2.5 py-2 text-sm text-stone-100"
            >
              <option value={0}>0°</option>
              <option value={90}>90°</option>
              <option value={180}>180°</option>
              <option value={270}>270°</option>
            </select>
          </div>

          <div>
            <label className="block uppercase tracking-wider text-stone-400 mb-1">
              Scale ({scaleFactor.toFixed(1)}x)
            </label>
            <input
              data-testid="scale-input"
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={scaleFactor}
              onChange={(e) => setScaleFactor(Number(e.target.value))}
              className="w-full accent-amber-500 mt-2"
            />
          </div>

          <div>
            <label className="block uppercase tracking-wider text-stone-400 mb-1">Bookmatch</label>
            <select
              data-testid="bookmatch-select"
              value={bookmatch}
              onChange={(e) => {
                const next = e.target.value as "off" | "two_slab" | "four_slab";
                setBookmatch(next);
                if (analyzed) void runPrecisionRender({ bookmatch: next });
              }}
              className="w-full bg-stone-950 border border-stone-700 rounded-lg px-2.5 py-2 text-sm text-stone-100"
            >
              <option value="off">Off (Default)</option>
              <option value="two_slab">2-Slab Mirror</option>
              <option value="four_slab">4-Slab Quad</option>
            </select>
          </div>

          <div className="md:col-span-4 flex items-end justify-end gap-2">
            <button
              type="button"
              data-testid="simulate-rejected-btn"
              disabled={!analyzed || rendering}
              onClick={() => void runPrecisionRender({ forceSurfaceType: "wall" })}
              className="px-3 py-2 rounded-lg bg-red-950/70 hover:bg-red-900/70 border border-red-800/80 text-xs text-red-200 disabled:opacity-40"
            >
              Test Unsupported Surface Rejection
            </button>
            <button
              type="button"
              data-testid="download-png-btn"
              disabled={!renderResult?.renderedPngBase64}
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Download Lossless PNG
            </button>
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

        {/* Validation Summary */}
        {renderResult && (
          <section
            data-testid="render-summary"
            className="grid grid-cols-2 md:grid-cols-6 gap-3 bg-stone-900/70 border border-stone-800 rounded-xl p-4 text-xs"
          >
            <div>
              <div className="text-stone-400">Render Status</div>
              <div
                data-testid="render-status"
                className="mt-1 inline-flex items-center gap-1.5 font-semibold text-sm uppercase"
              >
                {renderResult.renderStatus === "completed" && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                )}
                {renderResult.renderStatus === "needs_review" && (
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                )}
                {renderResult.renderStatus === "rejected" && (
                  <XCircle className="w-4 h-4 text-red-400" />
                )}
                {renderResult.renderStatus}
              </div>
            </div>
            <div>
              <div className="text-stone-400">Lighting Mode</div>
              <div data-testid="lighting-mode" className="mt-1 font-mono text-stone-200">
                {renderResult.lightingMode}
              </div>
            </div>
            <div>
              <div className="text-stone-400">Floor Coverage</div>
              <div data-testid="coverage-ratio" className="mt-1 font-mono text-stone-200">
                {((renderResult.coverageRatio ?? 0) * 100).toFixed(2)}%
              </div>
            </div>
            <div>
              <div className="text-stone-400">Protected / Outside Leak</div>
              <div data-testid="leakage-counts" className="mt-1 font-mono text-stone-200">
                {renderResult.protectedLeakagePixels ?? 0} px /{" "}
                {renderResult.outsideMaskLeakagePixels ?? 0} px
              </div>
            </div>
            <div>
              <div className="text-stone-400">Output Dimensions</div>
              <div className="mt-1 font-mono text-stone-200">
                {renderResult.outputDimensions
                  ? `${renderResult.outputDimensions.width}×${renderResult.outputDimensions.height} px`
                  : "—"}
              </div>
            </div>
            <div>
              <div className="text-stone-400">Latency &amp; Cache</div>
              <div data-testid="render-latency" className="mt-1 font-mono text-stone-200">
                {renderResult.processingTimeMs} ms ·{" "}
                <span data-testid="render-cache-hit">
                  {renderResult.cacheHit ? "CACHE HIT" : "FRESH"}
                </span>
              </div>
            </div>
          </section>
        )}

        {renderResult?.rejectionReasons && renderResult.rejectionReasons.length > 0 && (
          <div
            data-testid="render-rejections"
            className="bg-red-950/50 border border-red-800 rounded-xl p-4 text-xs text-red-200 font-mono"
          >
            Rejection Reasons: {renderResult.rejectionReasons.join(", ")}
          </div>
        )}

        {/* Primary Comparison */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <VisualCard
            title="Original Customer Room (Immutable)"
            src={currentSpace?.imageUrl || ""}
            subtitle={currentSpace?.name}
          />
          <VisualCard
            title="Phase 06 Unlit Precision Render"
            src={
              renderResult?.renderedPngBase64
                ? `data:image/png;base64,${renderResult.renderedPngBase64}`
                : ""
            }
            imgTestId="final-render-img"
            subtitle={
              renderResult
                ? `${currentStone?.name} · ${renderResult.lightingMode}`
                : "Analyze space & generate"
            }
          />
        </section>

        {/* Diagnostic Views */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <VisualCard
            title="Original Slab"
            src={currentStone?.primaryImage || ""}
            compact
          />
          <VisualCard
            title="Prepared Texture"
            src={
              preparedTexBySlug[selectedStoneSlug]?.previewB64
                ? `data:image/png;base64,${preparedTexBySlug[selectedStoneSlug].previewB64}`
                : ""
            }
            compact
          />
          <VisualCard
            title="Target Mask (T)"
            src={
              analyzed?.targetMaskBase64
                ? `data:image/png;base64,${analyzed.targetMaskBase64}`
                : ""
            }
            compact
          />
          <VisualCard
            title="Protected Mask (P)"
            src={
              analyzed?.protectedMaskBase64
                ? `data:image/png;base64,${analyzed.protectedMaskBase64}`
                : ""
            }
            compact
          />
          <VisualCard
            title="Effective Mask (T − P)"
            src={
              renderResult?.effectiveMaskPngBase64
                ? `data:image/png;base64,${renderResult.effectiveMaskPngBase64}`
                : ""
            }
            compact
          />
          <VisualCard
            title="Depth & Perspective Grid"
            src={
              analyzed?.perspectiveGridBase64
                ? `data:image/png;base64,${analyzed.perspectiveGridBase64}`
                : ""
            }
            compact
          />
          <VisualCard
            title="Warped Stone Texture"
            src={
              renderResult?.warpedTexturePngBase64
                ? `data:image/png;base64,${renderResult.warpedTexturePngBase64}`
                : ""
            }
            compact
          />
          <VisualCard
            title="Hard-Mask Composite"
            src={
              renderResult?.hardMaskPngBase64
                ? `data:image/png;base64,${renderResult.hardMaskPngBase64}`
                : ""
            }
            compact
          />
        </section>

        <footer className="text-xs text-stone-500 flex items-center justify-between pt-2">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            Unlit opaque replacement baseline (Phase 07 adds physically plausible lighting &amp; reflections).
          </span>
          <span className="inline-flex items-center gap-1.5 text-stone-400">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            Production remains on legacy engine.
          </span>
        </footer>
      </div>
    </div>
  );
}

function VisualCard({
  title,
  src,
  subtitle,
  compact,
  imgTestId,
}: {
  title: string;
  src: string;
  subtitle?: string;
  compact?: boolean;
  imgTestId?: string;
}) {
  return (
    <div className="bg-stone-900/70 border border-stone-800 rounded-xl p-3 flex flex-col">
      <div className="mb-2">
        <h3 className="text-xs font-medium text-stone-200">{title}</h3>
        {subtitle && <p className="text-[11px] text-stone-400">{subtitle}</p>}
      </div>
      <div
        className={`flex-1 bg-stone-950 rounded-lg overflow-hidden flex items-center justify-center p-2 ${
          compact ? "min-h-[150px]" : "min-h-[260px]"
        }`}
      >
        {src ? (
          <img
            data-testid={imgTestId}
            src={src}
            alt={title}
            className={`${compact ? "max-h-40" : "max-h-80"} w-auto object-contain rounded`}
          />
        ) : (
          <span className="text-xs text-stone-600">Pending</span>
        )}
      </div>
    </div>
  );
}
