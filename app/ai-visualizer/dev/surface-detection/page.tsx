"use client";

import React, { useState, useRef, useEffect } from "react";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import { detectRoomSurfacePlanes } from "@/lib/visualizer/cv/segmentation";
import { Upload, Cpu, Layers, AlertTriangle, CheckCircle2 } from "lucide-react";

interface NormalizedPt {
  x: number;
  y: number;
}

interface AiSurface {
  surfaceId: string;
  surfaceType: string;
  rawLabel: string;
  maskPngBase64: string;
  areaPixels: number;
  areaRatio: number;
  confidence: number;
  samIou?: number | null;
  heuristicQualityScore?: number | null;
  refinementRounds?: number;
  refinementStatus?: string;
  positivePointsCount?: number;
  negativePointsCount?: number;
  acceptanceStatus?: string;
  rejectionReason?: string | null;
  sceneContextValid?: boolean;
  selectionPoint: NormalizedPt;
  protectedRegionsSubtracted: string[];
}

interface AiDetectionResult {
  status: string;
  engine?: {
    provider: string;
    detectorModel: string;
    segmentationModel: string;
    device: string;
    license: string;
    cacheHit: boolean;
  };
  image?: { width: number; height: number };
  surfaces?: AiSurface[];
  protectedMaskPngBase64?: string | null;
  warnings?: string[];
  customerMessage?: string | null;
  processingTimeMs?: number;
  stageTimingsMs?: Record<string, number>;
  sceneContext?: string;
  diagnostics?: {
    positivePoints: NormalizedPt[];
    negativePoints: NormalizedPt[];
    detectorBoxes: Array<{ label: string; taxonomy: string; score: number }>;
    initialMaskPngBase64?: string | null;
    refinedMaskPngBase64?: string | null;
    transparentGlassOverlap?: boolean;
  } | null;
  error?: { code: string; message: string };
}

const USE_CASES = [
  "flooring",
  "wall-cladding-interior",
  "exterior-flooring",
  "bathroom",
  "wall-cladding-exterior",
  "table-top",
  "kitchen-countertop",
];

export default function SurfaceDetectionLabPage() {
  const [imageUrl, setImageUrl] = useState<string>(VISUALIZER_SPACES[0].imageUrl);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [useCase, setUseCase] = useState<string>("flooring");
  const [requestedTypes, setRequestedTypes] = useState<string>("");
  const [enableRefinement, setEnableRefinement] = useState<boolean>(true);
  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiDetectionResult | null>(null);
  const [legacyPreviewUrl, setLegacyPreviewUrl] = useState<string | null>(null);
  const [legacyMs, setLegacyMs] = useState<number>(0);

  const requestSeqRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const revokeObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      revokeObjectUrl();
    };
  }, []);

  const invalidateInFlightRequests = () => {
    ++requestSeqRef.current;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
  };

  const isProd = process.env.NODE_ENV === "production";
  if (isProd) {
    return (
      <div className="min-h-screen bg-[#140A0E] text-white flex items-center justify-center p-6">
        <div className="border border-[#DEB92D]/50 bg-[#35121E] p-8 max-w-md text-center">
          <AlertTriangle className="w-8 h-8 text-[#DEB92D] mx-auto mb-3" />
          <h1 className="font-marcellus text-xl mb-2">Development Lab Disabled</h1>
          <p className="text-xs text-white/75 font-poppins">
            The Surface Detection Lab is strictly restricted to development environments.
          </p>
        </div>
      </div>
    );
  }

  const runLegacyHeuristic = async (srcUrl: string, seq: number) => {
    const t0 = performance.now();
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject();
      img.src = srcUrl;
    });
    if (seq !== requestSeqRef.current) return;

    const w = Math.min(640, img.width);
    const h = Math.round((img.height / img.width) * w);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    const { candidates } = detectRoomSurfacePlanes(data);
    if (seq !== requestSeqRef.current) return;

    const overlay = ctx.getImageData(0, 0, w, h);
    candidates.forEach((c, idx) => {
      const color = idx === 0 ? [222, 185, 45] : [90, 29, 47];
      for (let i = 0; i < w * h; i++) {
        if (c.mask[i] > 127) {
          const p = i * 4;
          overlay.data[p] = Math.round(overlay.data[p] * 0.45 + color[0] * 0.55);
          overlay.data[p + 1] = Math.round(overlay.data[p + 1] * 0.45 + color[1] * 0.55);
          overlay.data[p + 2] = Math.round(overlay.data[p + 2] * 0.45 + color[2] * 0.55);
        }
      }
    });
    ctx.putImageData(overlay, 0, 0);
    setLegacyPreviewUrl(canvas.toDataURL("image/png"));
    setLegacyMs(Math.round(performance.now() - t0));
  };

  const handleRunDetection = async () => {
    invalidateInFlightRequests();
    const seq = requestSeqRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setAiResult(null);

    try {
      await runLegacyHeuristic(imageUrl, seq);
      if (seq !== requestSeqRef.current) return;

      let blob: Blob;
      let name = "space.jpg";
      if (imageFile) {
        blob = imageFile;
        name = imageFile.name;
      } else {
        const resp = await fetch(imageUrl, { signal: controller.signal });
        blob = await resp.blob();
      }
      if (seq !== requestSeqRef.current) return;

      const form = new FormData();
      form.append("file", blob, name);
      form.append("projectId", "dev-lab");
      form.append("imageId", `img-${seq}`);
      form.append("imageVersion", String(seq));
      form.append("useCase", useCase);
      if (requestedTypes) {
        form.append("requestedSurfaceTypes", requestedTypes);
      }
      form.append("forceAi", "true");
      form.append("includeDiagnostics", "true");
      form.append("enableRefinement", enableRefinement ? "true" : "false");

      const res = await fetch("/api/visualizer/surfaces/detect", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
      const json = (await res.json()) as AiDetectionResult;
      if (seq !== requestSeqRef.current) return;
      setAiResult(json);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (seq === requestSeqRef.current) {
        setAiResult({
          status: "error",
          error: { code: "SERVICE_UNAVAILABLE", message: "Failed to contact detection endpoint." },
        });
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#140A0E] text-white pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="border-b border-[#DEB92D]/40 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-montserrat uppercase tracking-[0.22em] text-[#DEB92D]">
              Development-Only Diagnostic Lab · Phase 03 Multi-Point Refinement
            </span>
            <h1 className="font-marcellus text-2xl">
              AI Semantic Surface Detection vs. Legacy Heuristic
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={useCase}
              onChange={(e) => {
                invalidateInFlightRequests();
                setUseCase(e.target.value);
                setAiResult(null);
              }}
              className="bg-[#35121E] border border-[#DEB92D]/50 px-3 py-2 text-xs font-montserrat"
            >
              {USE_CASES.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            <select
              aria-label="Requested surface type"
              value={requestedTypes}
              onChange={(e) => {
                invalidateInFlightRequests();
                setRequestedTypes(e.target.value);
                setAiResult(null);
              }}
              className="bg-[#35121E] border border-[#DEB92D]/50 px-3 py-2 text-xs font-montserrat"
            >
              <option value="">All surfaces (auto)</option>
              <option value="floor">floor only</option>
              <option value="wall">wall only</option>
              <option value="vanity">vanity only</option>
              <option value="exterior_wall">exterior_wall only</option>
            </select>

            <button
              type="button"
              onClick={() => {
                invalidateInFlightRequests();
                setEnableRefinement((prev) => !prev);
                setAiResult(null);
              }}
              className={`px-3 py-2 text-xs font-montserrat border cursor-pointer ${
                enableRefinement
                  ? "bg-emerald-950/70 border-emerald-400 text-emerald-200"
                  : "bg-amber-950/70 border-amber-400 text-amber-200"
              }`}
            >
              {enableRefinement ? "Mode: Phase 03 Refined" : "Mode: Phase 02 Baseline"}
            </button>

            <label className="px-3 py-2 text-xs font-montserrat uppercase bg-white/10 border border-white/25 cursor-pointer inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5 text-[#DEB92D]" />
              <span>Upload Photo</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    invalidateInFlightRequests();
                    revokeObjectUrl();
                    const nextUrl = URL.createObjectURL(f);
                    objectUrlRef.current = nextUrl;
                    setImageFile(f);
                    setImageUrl(nextUrl);
                    setAiResult(null);
                    setLegacyPreviewUrl(null);
                  }
                }}
              />
            </label>

            <button
              type="button"
              onClick={() => void handleRunDetection()}
              className="px-4 py-2 text-xs font-montserrat uppercase font-bold bg-[#DEB92D] text-[#35121E] cursor-pointer inline-flex items-center gap-1.5"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{loading ? "Running Inference..." : "Run Detection"}</span>
            </button>
          </div>
        </div>

        {/* Space Library Quick Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {VISUALIZER_SPACES.slice(0, 8).map((sp) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => {
                invalidateInFlightRequests();
                revokeObjectUrl();
                setImageFile(null);
                setImageUrl(sp.imageUrl);
                setAiResult(null);
                setLegacyPreviewUrl(null);
              }}
              className={`px-3 py-1.5 text-[11px] font-montserrat border shrink-0 cursor-pointer ${
                imageUrl === sp.imageUrl
                  ? "bg-[#5A1D2F] border-[#DEB92D] text-[#DEB92D]"
                  : "bg-white/5 border-white/15 text-white/80"
              }`}
            >
              {sp.name}
            </button>
          ))}
        </div>

        {/* Comparison Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-black/40 border border-white/15 p-3 space-y-2">
            <span className="text-[10px] font-montserrat uppercase tracking-wider text-white/70 block">
              1. Original Photograph
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="Original space" className="w-full h-auto border border-white/10" />
          </div>

          <div className="bg-black/40 border border-white/15 p-3 space-y-2">
            <span className="text-[10px] font-montserrat uppercase tracking-wider text-white/70 block">
              2. Legacy Heuristic Overlay ({legacyMs} ms)
            </span>
            {legacyPreviewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={legacyPreviewUrl} alt="Legacy detection" className="w-full h-auto border border-white/10" />
            ) : (
              <div className="h-48 flex items-center justify-center text-xs text-white/40">
                Click Run Detection to compare
              </div>
            )}
          </div>

          <div className="bg-black/40 border border-[#DEB92D]/50 p-3 space-y-2">
            <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#DEB92D] block">
              3. AI Semantic Mask ({aiResult?.processingTimeMs ?? 0} ms · status: {aiResult?.status ?? "idle"})
            </span>
            {aiResult?.error && (
              <div className="p-3 bg-rose-950/80 border border-rose-400 text-xs">
                <strong>{aiResult.error.code}</strong>: {aiResult.error.message}
              </div>
            )}
            {aiResult?.customerMessage && (
              <div className="p-3 bg-amber-950/70 border border-amber-400 text-xs">
                {aiResult.customerMessage}
              </div>
            )}
            {aiResult?.surfaces && aiResult.surfaces.length > 0 && (
              <div className="space-y-3">
                {aiResult.surfaces.map((s) => (
                  <div key={s.surfaceId} className="space-y-1.5 border-b border-white/10 pb-2">
                    <div className="flex items-center justify-between text-[11px] font-montserrat">
                      <span className="inline-flex items-center gap-1 text-[#DEB92D] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {s.surfaceType} ({s.rawLabel})
                      </span>
                      <span>
                        conf {(s.confidence * 100).toFixed(0)}% · q {((s.heuristicQualityScore ?? 0) * 100).toFixed(0)}% · area {(s.areaRatio * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-white/65">
                      status: {s.acceptanceStatus ?? "accepted"} · scene: {aiResult.sceneContext ?? "unknown"} · {s.refinementStatus} (+{s.positivePointsCount ?? 0}/-{s.negativePointsCount ?? 0} pts)
                    </div>
                    <div className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`data:image/png;base64,${s.maskPngBase64}`}
                        alt={s.surfaceType}
                        className="w-full h-auto border border-white/20"
                      />
                      {aiResult.diagnostics?.positivePoints.map((pt, idx) => (
                        <span
                          key={`pos-${idx}`}
                          className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400 border border-black"
                          style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
                          title={`Positive point (${pt.x}, ${pt.y})`}
                        />
                      ))}
                      {aiResult.diagnostics?.negativePoints.map((pt, idx) => (
                        <span
                          key={`neg-${idx}`}
                          className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 border border-white"
                          style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
                          title={`Negative point (${pt.x}, ${pt.y})`}
                        />
                      ))}
                      <span
                        className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#DEB92D] border-2 border-[#35121E]"
                        style={{
                          left: `${s.selectionPoint.x * 100}%`,
                          top: `${s.selectionPoint.y * 100}%`,
                        }}
                        title={`Selection point (${s.selectionPoint.x}, ${s.selectionPoint.y})`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Engine, Stage Timings & Protected Mask Diagnostics */}
        {aiResult?.engine && (
          <div className="bg-[#35121E]/60 border border-[#DEB92D]/35 p-4 text-xs font-mono grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <div className="text-[#DEB92D] font-semibold inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Model & Cache Metadata</span>
              </div>
              <div>Provider: {aiResult.engine.provider}</div>
              <div>Detector: {aiResult.engine.detectorModel}</div>
              <div>Segmentation: {aiResult.engine.segmentationModel}</div>
              <div>Device: {aiResult.engine.device} | License: {aiResult.engine.license}</div>
              <div>Cache Hit: {String(aiResult.engine.cacheHit)}</div>
              {aiResult.warnings && aiResult.warnings.length > 0 && (
                <div className="text-amber-300">Warnings: {aiResult.warnings.join(", ")}</div>
              )}
              {aiResult.stageTimingsMs && (
                <div className="text-white/75 pt-1">
                  Timings (ms): {Object.entries(aiResult.stageTimingsMs).map(([k, v]) => `${k}=${v}`).join(" · ")}
                </div>
              )}
            </div>
            {aiResult.diagnostics?.initialMaskPngBase64 && (
              <div>
                <span className="text-[#DEB92D] block mb-1">Phase 02 Initial Candidate Mask</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/png;base64,${aiResult.diagnostics.initialMaskPngBase64}`}
                  alt="Initial SAM mask"
                  className="max-h-40 border border-white/20"
                />
              </div>
            )}
            {aiResult.protectedMaskPngBase64 && (
              <div>
                <span className="text-[#DEB92D] block mb-1">Protected Foreground Exclusion Mask</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/png;base64,${aiResult.protectedMaskPngBase64}`}
                  alt="Protected foreground mask"
                  className="max-h-40 border border-white/20"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
