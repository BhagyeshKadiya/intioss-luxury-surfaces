"use client";

import React, { useState, useRef, useEffect } from "react";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import { Upload, Cpu, Layers, AlertTriangle, CheckCircle2 } from "lucide-react";

interface GeometryResponse {
  status: string;
  geometryId?: string;
  surfaceId?: string;
  surfaceType?: string;
  geometryMethod?: string;
  calibrationStatus?: string;
  maskProvenance?: string;
  depthAssetId?: string;
  depthRepresentation?: string;
  cacheHit?: boolean;
  processingTimeMs?: number;
  warnings?: string[];
  cameraAssumptions?: {
    assumedFovDeg?: number | null;
    principalPointPx?: number[] | null;
    focalLengthPx?: number | null;
    notes?: string;
  };
  planeEstimate?: {
    coefficients?: number[];
    horizonYNormalized?: number | null;
    axisU?: number[];
    axisV?: number[];
  } | null;
  planeFitMetrics?: {
    sampleCount: number;
    inlierCount: number;
    inlierRatio: number;
    rmseResidual: number;
    spatialCoverageRatio: number;
  } | null;
  vanishingPoints?: Array<{ x: number; y: number; atInfinity: boolean; supportLines: number }>;
  homographyPlaneToImage?: number[][] | null;
  qualityIndicators?: {
    homographyConditionNumber?: number | null;
    roundTripErrorPx?: number | null;
    fullMaskCoverageRatio: number;
    protectedLeakagePixels: number;
    outsideMaskLeakagePixels: number;
    architecturalLineCount: number;
    heuristicGeometryScore: number;
  };
  diagnosticPreviews?: {
    grayscaleDepthPngBase64?: string | null;
    colorizedDepthPngBase64?: string | null;
    validDepthMaskPngBase64?: string | null;
    architecturalLinesPngBase64?: string | null;
    vanishingPointsPngBase64?: string | null;
    planeInliersPngBase64?: string | null;
    planeOutliersPngBase64?: string | null;
    legacyGridPngBase64?: string | null;
    newGridPngBase64?: string | null;
  } | null;
  error?: { code: string; message: string };
}

function b64ToBlob(b64: string, mime = "image/png"): Blob {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export default function GeometryLabPage() {
  const [imageUrl, setImageUrl] = useState<string>(VISUALIZER_SPACES[0].imageUrl);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [useCase, setUseCase] = useState<string>("flooring");
  const [loading, setLoading] = useState(false);
  const [stepLabel, setStepLabel] = useState<string>("Idle");
  const [floorMaskB64, setFloorMaskB64] = useState<string | null>(null);
  const [protMaskB64, setProtMaskB64] = useState<string | null>(null);
  const [geomResult, setGeomResult] = useState<GeometryResponse | null>(null);
  const [segMs, setSegMs] = useState<number>(0);

  const requestSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const objUrlRef = useRef<string | null>(null);

  const revokeUrl = () => {
    if (objUrlRef.current) {
      URL.revokeObjectURL(objUrlRef.current);
      objUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      revokeUrl();
    };
  }, []);

  const invalidateInFlight = () => {
    ++requestSeqRef.current;
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setStepLabel("Cancelled");
  };

  if (process.env.NODE_ENV === "production") {
    return (
      <div className="min-h-screen bg-[#140A0E] text-white flex items-center justify-center p-6">
        <div className="border border-[#DEB92D]/50 bg-[#35121E] p-8 max-w-md text-center">
          <AlertTriangle className="w-8 h-8 text-[#DEB92D] mx-auto mb-3" />
          <h1 className="font-marcellus text-xl mb-2">Development Geometry Lab Disabled</h1>
          <p className="text-xs text-white/75 font-poppins">
            The Phase 04 Geometry Lab is strictly restricted to development environments.
          </p>
        </div>
      </div>
    );
  }

  const handleRunPipeline = async () => {
    invalidateInFlight();
    const seq = requestSeqRef.current;
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setLoading(true);
    setGeomResult(null);
    setFloorMaskB64(null);
    setProtMaskB64(null);

    try {
      setStepLabel("1/2 Running Semantic Segmentation...");
      let blob: Blob;
      let name = "space.jpg";
      if (imageFile) {
        blob = imageFile;
        name = imageFile.name;
      } else {
        const resp = await fetch(imageUrl, { signal: ctrl.signal });
        blob = await resp.blob();
      }
      if (seq !== requestSeqRef.current) return;

      const segForm = new FormData();
      segForm.append("file", blob, name);
      segForm.append("projectId", "dev-geometry-lab");
      segForm.append("imageId", `geom-img-${seq}`);
      segForm.append("imageVersion", String(seq));
      segForm.append("useCase", useCase);
      segForm.append("forceAi", "true");

      const segRes = await fetch("/api/visualizer/surfaces/detect", {
        method: "POST",
        body: segForm,
        signal: ctrl.signal,
      });
      const segJson = await segRes.json();
      if (seq !== requestSeqRef.current) return;
      setSegMs(segJson.processingTimeMs ?? 0);

      const surfaces = segJson.surfaces || [];
      if (surfaces.length === 0) {
        setGeomResult({
          status: "unsupported_surface",
          warnings: segJson.warnings || ["NO_SURFACE_DETECTED"],
          error: {
            code: "NO_SURFACE_DETECTED",
            message: segJson.customerMessage || "No valid surface detected for geometry estimation.",
          },
        });
        setStepLabel("Stopped (No valid surface)");
        return;
      }

      const target = surfaces[0];
      setFloorMaskB64(target.maskPngBase64);
      setProtMaskB64(segJson.protectedMaskPngBase64 || null);

      setStepLabel("2/2 Running Depth Anything V2 + Plane Geometry...");
      const geomForm = new FormData();
      geomForm.append("file", blob, name);
      geomForm.append("targetMaskFile", b64ToBlob(target.maskPngBase64), "target.png");
      if (segJson.protectedMaskPngBase64) {
        geomForm.append("protectedMaskFile", b64ToBlob(segJson.protectedMaskPngBase64), "prot.png");
      }
      geomForm.append("projectId", "dev-geometry-lab");
      geomForm.append("imageId", `geom-img-${seq}`);
      geomForm.append("imageVersion", String(seq));
      geomForm.append("surfaceId", target.surfaceId);
      geomForm.append("surfaceType", target.surfaceType);
      geomForm.append("maskProvenance", "accepted_automatic");
      geomForm.append("forceGeometry", "true");

      const geomRes = await fetch("/api/visualizer/geometry/estimate", {
        method: "POST",
        body: geomForm,
        signal: ctrl.signal,
      });
      const geomJson = (await geomRes.json()) as GeometryResponse;
      if (seq !== requestSeqRef.current) return;
      setGeomResult(geomJson);
      setStepLabel(`Completed (${geomJson.status})`);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (seq === requestSeqRef.current) {
        setGeomResult({
          status: "failed",
          error: { code: "SERVICE_UNAVAILABLE", message: "Geometry service request failed." },
        });
        setStepLabel("Failed");
      }
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#140A0E] text-white pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="border-b border-[#DEB92D]/40 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-montserrat uppercase tracking-[0.22em] text-[#DEB92D]">
              Development-Only Geometry Lab · Phase 04 Depth &amp; Plane Homography
            </span>
            <h1 className="font-marcellus text-2xl">
              Depth Anything V2 Small + Floor Plane Perspective Engine
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Application"
              value={useCase}
              onChange={(e) => {
                invalidateInFlight();
                setUseCase(e.target.value);
                setGeomResult(null);
              }}
              className="bg-[#35121E] border border-[#DEB92D]/50 px-3 py-2 text-xs font-montserrat"
            >
              <option value="flooring">flooring</option>
              <option value="exterior-flooring">exterior-flooring</option>
              <option value="wall-cladding-interior">wall-cladding-interior</option>
              <option value="bathroom">bathroom</option>
            </select>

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
                    invalidateInFlight();
                    revokeUrl();
                    const url = URL.createObjectURL(f);
                    objUrlRef.current = url;
                    setImageFile(f);
                    setImageUrl(url);
                    setGeomResult(null);
                    setFloorMaskB64(null);
                    setProtMaskB64(null);
                  }
                }}
              />
            </label>

            <button
              type="button"
              onClick={() => void handleRunPipeline()}
              className="px-4 py-2 text-xs font-montserrat uppercase font-bold bg-[#DEB92D] text-[#35121E] cursor-pointer inline-flex items-center gap-1.5"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{loading ? stepLabel : "Run Depth + Geometry"}</span>
            </button>
          </div>
        </div>

        {/* Space Library Quick Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {VISUALIZER_SPACES.slice(0, 6).map((sp) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => {
                invalidateInFlight();
                revokeUrl();
                setImageFile(null);
                setImageUrl(sp.imageUrl);
                setGeomResult(null);
                setFloorMaskB64(null);
                setProtMaskB64(null);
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

        {/* Primary Comparison Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-black/40 border border-white/15 p-3 space-y-2">
            <span className="text-[10px] font-montserrat uppercase tracking-wider text-white/70 block">
              1. Original Photograph
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="Original space" className="w-full h-auto border border-white/10" />
          </div>

          <div className="bg-black/40 border border-amber-400/40 p-3 space-y-2">
            <span className="text-[10px] font-montserrat uppercase tracking-wider text-amber-300 block">
              2. Legacy Quad Perspective Grid
            </span>
            {geomResult?.diagnosticPreviews?.legacyGridPngBase64 ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`data:image/png;base64,${geomResult.diagnosticPreviews.legacyGridPngBase64}`}
                alt="Legacy perspective grid"
                className="w-full h-auto border border-white/10"
              />
            ) : (
              <div className="h-48 flex items-center justify-center text-xs text-white/40">
                Run Depth + Geometry to compare
              </div>
            )}
          </div>

          <div className="bg-black/40 border border-[#DEB92D]/60 p-3 space-y-2">
            <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#DEB92D] block">
              3. Phase 04 Full-Mask Perspective Grid ({geomResult?.processingTimeMs ?? 0} ms · {geomResult?.status ?? "idle"})
            </span>
            {geomResult?.error && (
              <div className="p-3 bg-rose-950/80 border border-rose-400 text-xs">
                <strong>{geomResult.error.code}</strong>: {geomResult.error.message}
              </div>
            )}
            {geomResult?.diagnosticPreviews?.newGridPngBase64 ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`data:image/png;base64,${geomResult.diagnosticPreviews.newGridPngBase64}`}
                alt="New perspective grid"
                className="w-full h-auto border border-white/20"
              />
            ) : !geomResult?.error ? (
              <div className="h-48 flex items-center justify-center text-xs text-white/40">
                Awaiting geometry output
              </div>
            ) : null}
          </div>
        </div>

        {/* Depth, Lines, Inliers & Masks Diagnostics */}
        {geomResult && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-[#35121E]/50 border border-[#DEB92D]/35 p-4 text-xs font-mono">
            <div className="space-y-1">
              <div className="text-[#DEB92D] font-semibold inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Geometry Metadata</span>
              </div>
              <div>Status: {geomResult.status}</div>
              <div>Method: {geomResult.geometryMethod ?? "unresolved"}</div>
              <div>Calibration: {geomResult.calibrationStatus ?? "unresolved"}</div>
              <div>Provenance: {geomResult.maskProvenance ?? "n/a"}</div>
              <div>Seg / Geom ms: {segMs} / {geomResult.processingTimeMs ?? 0}</div>
              <div>Cache Hit: {String(geomResult.cacheHit ?? false)}</div>
              {geomResult.planeFitMetrics && (
                <div>
                  Inliers: {(geomResult.planeFitMetrics.inlierRatio * 100).toFixed(1)}% · RMSE:{" "}
                  {geomResult.planeFitMetrics.rmseResidual}
                </div>
              )}
              {geomResult.qualityIndicators && (
                <div>
                  Cov: {(geomResult.qualityIndicators.fullMaskCoverageRatio * 100).toFixed(1)}% · RT Err:{" "}
                  {geomResult.qualityIndicators.roundTripErrorPx ?? "n/a"} px
                </div>
              )}
              {geomResult.warnings && geomResult.warnings.length > 0 && (
                <div className="text-amber-300">Warnings: {geomResult.warnings.join(", ")}</div>
              )}
            </div>

            {geomResult.diagnosticPreviews?.colorizedDepthPngBase64 && (
              <div>
                <span className="text-[#DEB92D] block mb-1">Colorized Relative Inverse Depth</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/png;base64,${geomResult.diagnosticPreviews.colorizedDepthPngBase64}`}
                  alt="Colorized depth"
                  className="w-full h-auto border border-white/20"
                />
              </div>
            )}

            {geomResult.diagnosticPreviews?.vanishingPointsPngBase64 && (
              <div>
                <span className="text-[#DEB92D] block mb-1">Architectural Lines &amp; VPs</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/png;base64,${geomResult.diagnosticPreviews.vanishingPointsPngBase64}`}
                  alt="Architectural lines"
                  className="w-full h-auto border border-white/20"
                />
              </div>
            )}

            {floorMaskB64 && (
              <div>
                <span className="text-[#DEB92D] block mb-1 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Target &amp; Protected Masks</span>
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/png;base64,${floorMaskB64}`}
                  alt="Target floor mask"
                  className="w-full h-auto border border-white/20 mb-2"
                />
                {protMaskB64 && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`data:image/png;base64,${protMaskB64}`}
                    alt="Protected mask"
                    className="max-h-24 border border-white/20"
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
