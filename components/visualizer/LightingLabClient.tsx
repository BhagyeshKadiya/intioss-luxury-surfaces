"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  ShieldCheck,
  Sun,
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

interface LightingRenderResponse {
  renderId?: string;
  stoneId?: string;
  renderStatus?: "completed" | "needs_review" | "rejected";
  lightingMode?: "unlit_opaque_replacement" | "lit_precision_preview";
  finishProfile?: "polished" | "honed" | "matte";
  illuminationAssetId?: string | null;
  contactShadowAssetId?: string | null;
  reflectionMethod?: string | null;
  reflectionConfidence?: number | null;
  opticalWarnings?: string[];
  coverageRatio?: number;
  protectedLeakagePixels?: number;
  outsideMaskLeakagePixels?: number;
  cacheHit?: boolean;
  processingTimeMs?: number;
  rejectionReasons?: string[];
  renderedPngBase64?: string | null;
  unlitBaselinePngBase64?: string | null;
  hardMaskPngBase64?: string | null;
  illuminationMapPngBase64?: string | null;
  contactShadowMapPngBase64?: string | null;
  ambientOcclusionMapPngBase64?: string | null;
  specularReflectionMapPngBase64?: string | null;
  status?: string;
  error?: { message?: string };
}

function b64PngToBlob(b64: string): Blob {
  const clean = b64.replace(/^data:image\/\w+;base64,/, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
}

export default function LightingLabClient({ spaces, stones }: Props) {
  const [selectedSpaceId, setSelectedSpaceId] = useState<string>(
    spaces.find((s) => s.id === "space-statuario-living")?.id || spaces[0]?.id || ""
  );
  const [selectedStoneSlug, setSelectedStoneSlug] = useState<string>(
    stones.find((s) => s.slug === "thassos-white-marble")?.slug || stones[0]?.slug || ""
  );
  const [lightingMode, setLightingMode] = useState<
    "unlit_opaque_replacement" | "lit_precision_preview"
  >("lit_precision_preview");
  const [finishProfile, setFinishProfile] = useState<"polished" | "honed" | "matte">("polished");
  const [contactShadows, setContactShadows] = useState(true);
  const [aoEnabled, setAoEnabled] = useState(true);
  const [reflectionEnabled, setReflectionEnabled] = useState(true);
  const [disableCache, setDisableCache] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [abortedCount, setAbortedCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [analyzed, setAnalyzed] = useState<AnalyzedSpaceState | null>(null);
  const [preparedTexBySlug, setPreparedTexBySlug] = useState<Record<string, string>>({});
  const [result, setResult] = useState<LightingRenderResponse | null>(null);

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
    setResult(null);

    try {
      const imgRes = await fetch(sp.imageUrl);
      const imgBlob = await imgRes.blob();

      const detForm = new FormData();
      detForm.append("file", imgBlob, `${sp.id}.png`);
      detForm.append("projectId", "dev-lighting-lab");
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
        surfaces?: Array<{ surfaceId: string; surfaceType: string; maskPngBase64?: string }>;
        protectedMaskPngBase64?: string;
        error?: { message?: string };
      };
      const floorSurf = detData.surfaces?.find(
        (s) => s.surfaceType === "floor" && s.maskPngBase64
      );
      if (!detRes.ok || !floorSurf?.maskPngBase64) {
        throw new Error(detData.error?.message || "No accepted floor surface detected.");
      }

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
      geomForm.append("projectId", "dev-lighting-lab");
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
        error?: { message?: string };
      };
      if (!geomRes.ok || !geomData.homographyPlaneToImage || !geomData.homographyImageToPlane) {
        throw new Error(geomData.error?.message || "Geometry estimation failed.");
      }

      setAnalyzed({
        spaceId: sp.id,
        targetMaskBase64: floorSurf.maskPngBase64,
        protectedMaskBase64: detData.protectedMaskPngBase64 || null,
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
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Space analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function runRender(opts?: {
    stoneSlug?: string;
    mode?: "unlit_opaque_replacement" | "lit_precision_preview";
    finish?: "polished" | "honed" | "matte";
    contact?: boolean;
    ao?: boolean;
    refl?: boolean;
    noCache?: boolean;
    forceSurfaceType?: string;
  }) {
    if (!analyzed) {
      setErrorMsg("Analyze the space (Step 1) before generating a render.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const mySeq = ++seqRef.current;

    const targetStone = opts?.stoneSlug ?? selectedStoneSlug;
    const targetMode = opts?.mode ?? lightingMode;
    const targetFinish = opts?.finish ?? finishProfile;
    const targetContact = opts?.contact ?? contactShadows;
    const targetAo = opts?.ao ?? aoEnabled;
    const targetRefl = opts?.refl ?? reflectionEnabled;
    const targetNoCache = opts?.noCache ?? disableCache;
    const targetSurfType = opts?.forceSurfaceType ?? analyzed.surfaceType;

    setRendering(true);
    setErrorMsg(null);

    try {
      let texId = preparedTexBySlug[targetStone];
      if (!texId) {
        const prepRes = await fetch("/api/visualizer/textures/prepare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stoneId: targetStone,
            projectId: "dev-lighting-lab",
            includeDiagnostics: false,
          }),
          signal: controller.signal,
        });
        const prepData = (await prepRes.json()) as {
          textureId?: string;
          error?: { message?: string };
        };
        if (!prepRes.ok || !prepData.textureId) {
          throw new Error(prepData.error?.message || "Texture preparation failed.");
        }
        texId = prepData.textureId;
        setPreparedTexBySlug((prev) => ({ ...prev, [targetStone]: texId }));
      }

      if (controller.signal.aborted || seqRef.current !== mySeq) return;

      const renRes = await fetch("/api/visualizer/renderings/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spaceId: analyzed.spaceId,
          stoneId: targetStone,
          textureId: texId,
          projectId: "dev-lighting-lab",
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
          layout: "repeated_slab",
          rotationDegrees: 0,
          scaleFactor: 1.0,
          bookmatch: "off",
          samplingMode: "bicubic_mip",
          outputMaxEdge: 1024,
          lightingMode: targetMode,
          finishProfile: targetFinish,
          contactShadowsEnabled: targetContact,
          aoEnabled: targetAo,
          reflectionEnabled: targetRefl,
          disableCache: targetNoCache,
          includeDiagnostics: true,
        }),
        signal: controller.signal,
      });

      if (controller.signal.aborted || seqRef.current !== mySeq) return;
      const renData = (await renRes.json()) as LightingRenderResponse;
      if (controller.signal.aborted || seqRef.current !== mySeq) return;

      if (!renRes.ok || renData.status === "error") {
        setErrorMsg(renData.error?.message || `HTTP ${renRes.status}`);
      } else {
        setResult(renData);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAbortedCount((c) => c + 1);
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : "Lighting render failed.");
    } finally {
      if (abortRef.current === controller) {
        setRendering(false);
      }
    }
  }

  function handleDownload() {
    if (!result?.renderedPngBase64) return;
    const link = document.createElement("a");
    link.href = `data:image/png;base64,${result.renderedPngBase64}`;
    link.download = `intioss-${selectedSpaceId}-${selectedStoneSlug}-${finishProfile}-p07.png`;
    link.click();
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 pt-24 md:pt-28 px-6 md:px-10 pb-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-800 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-amber-400 font-semibold">
              <Sun className="w-3.5 h-3.5" />
              INTIOSS Phase 07 Dev Lighting &amp; Compositing Lab
            </div>
            <h1 className="text-2xl font-semibold mt-1">
              Material-Independent Illumination, Contact Shadows &amp; Finish Profiles
            </h1>
            <p className="text-sm text-stone-400 mt-1">
              Linear-light compositing (`R_lit = A * L * C * Q + S`) with zero old marble vein bleed-through.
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
              {analyzing ? "Analyzing..." : "1. Analyze Space"}
            </button>
            <button
              type="button"
              data-testid="generate-unlit-btn"
              onClick={() => {
                setLightingMode("unlit_opaque_replacement");
                void runRender({ mode: "unlit_opaque_replacement" });
              }}
              disabled={!analyzed || analyzing || rendering}
              className="px-3.5 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-sm font-medium disabled:opacity-50"
            >
              Generate Unlit
            </button>
            <button
              type="button"
              data-testid="generate-lit-btn"
              onClick={() => {
                setLightingMode("lit_precision_preview");
                void runRender({ mode: "lit_precision_preview" });
              }}
              disabled={!analyzed || analyzing || rendering}
              className="px-4 py-2 rounded-lg bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 disabled:opacity-50"
            >
              {rendering ? "Rendering..." : "2. Generate Lit Render"}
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
                setResult(null);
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
                if (analyzed) void runRender({ stoneSlug: next });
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
            <label className="block uppercase tracking-wider text-stone-400 mb-1">Finish</label>
            <select
              data-testid="finish-select"
              value={finishProfile}
              onChange={(e) => {
                const next = e.target.value as "polished" | "honed" | "matte";
                setFinishProfile(next);
                if (analyzed) void runRender({ finish: next, mode: "lit_precision_preview" });
              }}
              className="w-full bg-stone-950 border border-stone-700 rounded-lg px-2.5 py-2 text-sm text-stone-100"
            >
              <option value="polished">Polished</option>
              <option value="honed">Honed</option>
              <option value="matte">Matte</option>
            </select>
          </div>

          <div className="flex flex-col justify-end gap-1.5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                data-testid="toggle-contact-shadows"
                type="checkbox"
                checked={contactShadows}
                onChange={(e) => {
                  const v = e.target.checked;
                  setContactShadows(v);
                  if (analyzed) void runRender({ contact: v, mode: "lit_precision_preview" });
                }}
              />
              <span>Contact Shadows</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                data-testid="toggle-ao"
                type="checkbox"
                checked={aoEnabled}
                onChange={(e) => {
                  const v = e.target.checked;
                  setAoEnabled(v);
                  if (analyzed) void runRender({ ao: v, mode: "lit_precision_preview" });
                }}
              />
              <span>Ambient Occlusion</span>
            </label>
          </div>

          <div className="md:col-span-3 flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                data-testid="toggle-reflection"
                type="checkbox"
                checked={reflectionEnabled}
                onChange={(e) => {
                  const v = e.target.checked;
                  setReflectionEnabled(v);
                  if (analyzed) void runRender({ refl: v, mode: "lit_precision_preview" });
                }}
              />
              <span>Specular Reflection Approx</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                data-testid="toggle-disable-cache"
                type="checkbox"
                checked={disableCache}
                onChange={(e) => setDisableCache(e.target.checked)}
              />
              <span>Disable Render Cache</span>
            </label>
          </div>

          <div className="md:col-span-3 flex items-center justify-end gap-2">
            <button
              type="button"
              data-testid="simulate-rejected-btn"
              disabled={!analyzed || rendering}
              onClick={() => void runRender({ forceSurfaceType: "wall" })}
              className="px-3 py-2 rounded-lg bg-red-950/70 hover:bg-red-900/70 border border-red-800/80 text-xs text-red-200 disabled:opacity-40"
            >
              Test Rejected Surface
            </button>
            <button
              type="button"
              data-testid="download-png-btn"
              disabled={!result?.renderedPngBase64}
              onClick={handleDownload}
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

        {result && (
          <section
            data-testid="lighting-summary"
            className="grid grid-cols-2 md:grid-cols-6 gap-3 bg-stone-900/70 border border-stone-800 rounded-xl p-4 text-xs"
          >
            <div>
              <div className="text-stone-400">Render Status</div>
              <div
                data-testid="render-status"
                className="mt-1 inline-flex items-center gap-1.5 font-semibold text-sm uppercase"
              >
                {result.renderStatus === "completed" && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                )}
                {result.renderStatus === "needs_review" && (
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                )}
                {result.renderStatus === "rejected" && (
                  <XCircle className="w-4 h-4 text-red-400" />
                )}
                {result.renderStatus}
              </div>
            </div>
            <div>
              <div className="text-stone-400">Mode &amp; Finish</div>
              <div data-testid="mode-finish" className="mt-1 font-mono text-stone-200">
                {result.lightingMode} · {result.finishProfile}
              </div>
            </div>
            <div>
              <div className="text-stone-400">Coverage &amp; Leakage</div>
              <div data-testid="coverage-leakage" className="mt-1 font-mono text-stone-200">
                {((result.coverageRatio ?? 0) * 100).toFixed(2)}% ·{" "}
                {result.protectedLeakagePixels ?? 0}/{result.outsideMaskLeakagePixels ?? 0}px
              </div>
            </div>
            <div>
              <div className="text-stone-400">Reflection Method</div>
              <div className="mt-1 font-mono text-stone-200 truncate">
                {result.reflectionMethod || "—"}
              </div>
            </div>
            <div>
              <div className="text-stone-400">Optical Warnings</div>
              <div className="mt-1 font-mono text-amber-300 truncate">
                {result.opticalWarnings?.length ? result.opticalWarnings.join(", ") : "None"}
              </div>
            </div>
            <div>
              <div className="text-stone-400">Latency &amp; Cache</div>
              <div data-testid="render-latency" className="mt-1 font-mono text-stone-200">
                {result.processingTimeMs} ms ·{" "}
                <span data-testid="render-cache-hit">
                  {result.cacheHit ? "CACHE HIT" : "FRESH"}
                </span>
              </div>
            </div>
          </section>
        )}

        {result?.rejectionReasons && result.rejectionReasons.length > 0 && (
          <div
            data-testid="render-rejections"
            className="bg-red-950/50 border border-red-800 rounded-xl p-4 text-xs text-red-200 font-mono"
          >
            Rejection Reasons: {result.rejectionReasons.join(", ")}
          </div>
        )}

        {/* Primary Comparison: Original vs Unlit vs Lit */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <VisualCard title="1. Original Room" src={currentSpace?.imageUrl || ""} />
          <VisualCard
            title="2. Unlit Opaque Baseline"
            src={
              result?.unlitBaselinePngBase64
                ? `data:image/png;base64,${result.unlitBaselinePngBase64}`
                : ""
            }
          />
          <VisualCard
            title="3. Final Lit Precision Render"
            imgTestId="final-lit-img"
            src={
              result?.renderedPngBase64
                ? `data:image/png;base64,${result.renderedPngBase64}`
                : ""
            }
            subtitle={result ? `${currentStone?.name} (${result.finishProfile})` : "Pending"}
          />
        </section>

        {/* Lighting Diagnostic Maps */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <VisualCard
            title="Diffuse Illumination Map (L)"
            src={
              result?.illuminationMapPngBase64
                ? `data:image/png;base64,${result.illuminationMapPngBase64}`
                : ""
            }
            compact
          />
          <VisualCard
            title="Contact Shadow Map (C)"
            src={
              result?.contactShadowMapPngBase64
                ? `data:image/png;base64,${result.contactShadowMapPngBase64}`
                : ""
            }
            compact
          />
          <VisualCard
            title="Ambient Occlusion Map (Q)"
            src={
              result?.ambientOcclusionMapPngBase64
                ? `data:image/png;base64,${result.ambientOcclusionMapPngBase64}`
                : ""
            }
            compact
          />
          <VisualCard
            title="Specular Reflection Map (S)"
            src={
              result?.specularReflectionMapPngBase64
                ? `data:image/png;base64,${result.specularReflectionMapPngBase64}`
                : ""
            }
            compact
          />
        </section>

        <footer className="text-xs text-stone-500 flex items-center justify-between pt-2">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            Material-independent linear-light compositing. Production remains on legacy engine.
          </span>
          <span className="inline-flex items-center gap-1.5 text-stone-400">
            <Cpu className="w-3.5 h-3.5 text-amber-400" />
            Dev-only Phase 07 Lighting Lab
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
          compact ? "min-h-[150px]" : "min-h-[240px]"
        }`}
      >
        {src ? (
          <img
            data-testid={imgTestId}
            src={src}
            alt={title}
            className={`${compact ? "max-h-40" : "max-h-72"} w-auto object-contain rounded`}
          />
        ) : (
          <span className="text-xs text-stone-600">Pending</span>
        )}
      </div>
    </div>
  );
}
