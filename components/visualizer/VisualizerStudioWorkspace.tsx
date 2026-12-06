"use client";

import React, { useEffect, useRef, useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Undo2,
  Redo2,
  Columns,
  Save,
  Download,
  Share2,
  Calculator,
  Layers,
  Eye,
  EyeOff,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sliders,
  Sun,
  LayoutGrid,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ChevronUp,
  ChevronDown,
  Calendar,
  Menu,
  X,
  ArrowRight,
  ArrowLeft,
  Image as ImageIcon,
  MousePointerClick,
  Gem,
  Play,
} from "lucide-react";
import { IntiossLogo } from "@/components/brand/IntiossLogo";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import {
  createDefaultBookmatchConfig,
  createDefaultFinishConfig,
  createDefaultLayoutConfig,
  findCatalogStoneBySlug,
  getApplicationCompatibility,
  getExtendedCatalog,
} from "@/lib/visualizer/catalogBridge";
import {
  detectRoomSurfacePlanes,
  rasterizePolygonMask,
  smartWandSegment,
} from "@/lib/visualizer/cv/segmentation";
import {
  compositeSurfacePixels,
  createPatternCanvas,
  warpPerspectivePixels,
} from "@/lib/visualizer/cv/rendering";
import { createBookmatchTileCanvas } from "@/lib/visualizer/cv/bookmatch";
import { exportVisualizerProjectPdf } from "@/lib/visualizer/pdfExport";
import { saveLocalProject } from "@/lib/visualizer/clientStorage";
import { trackVisualizerEvent } from "@/lib/visualizer/analytics";
import { useVisualizerStore, WizardStep } from "@/lib/visualizer/store";
import {
  VisualizerApplicationType,
  VisualizerProject,
  VisualizerSurface,
} from "@/lib/visualizer/types";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { UploadSpaceModal } from "./UploadSpaceModal";
import { StoneCatalogDrawer } from "./StoneCatalogDrawer";
import { BookmatchModal } from "./BookmatchModal";
import { FinishEditorDrawer, LayoutEditorDrawer } from "./LayoutFinishModals";
import { EstimateModal } from "./EstimateModal";
import { EnquiryModal } from "./EnquiryModal";
import { AssistantToolsDrawer } from "./AssistantToolsDrawer";
import { ExportVersionsModal, ShareDesignModal } from "./CompareShareModals";

const APPLICATIONS: VisualizerApplicationType[] = [
  "Flooring",
  "Bathroom",
  "Wall Cladding — Interior",
  "Wall Cladding — Exterior",
  "Table Top",
  "Kitchen Countertop",
  "Exterior Flooring",
  "Feature Wall",
  "Kitchen Backsplash",
  "Staircase",
  "Vanity Top",
  "Facade",
  "Reception Counter",
  "Fireplace",
  "Window Jamb",
  "Backlit Wall Panels",
];

function mapApplicationToUseCase(app: string): string {
  const cleaned = app.trim().toLowerCase().replace(/—/g, "-").replace(/_/g, "-");
  if (cleaned.includes("exterior") && cleaned.includes("floor")) return "exterior-flooring";
  if (cleaned.includes("floor")) return "flooring";
  if (cleaned.includes("bathroom") || cleaned.includes("vanity")) return "bathroom";
  if (cleaned.includes("exterior") && (cleaned.includes("wall") || cleaned.includes("cladding"))) {
    return "wall-cladding-exterior";
  }
  if (cleaned.includes("facade")) return "wall-cladding-exterior";
  if (cleaned.includes("wall") || cleaned.includes("feature")) return "wall-cladding-interior";
  if (cleaned.includes("table")) return "table-top";
  if (cleaned.includes("counter")) return "kitchen-countertop";
  return "flooring";
}

const PRECISION_SUPPORTED_USE_CASES = new Set([
  "flooring",
  "exterior-flooring",
  "bathroom",
  "wall-cladding-interior",
  "wall-cladding-exterior",
  "table-top",
  "kitchen-countertop",
]);

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function VisualizerStudioWorkspace({ projectId }: { projectId: string }) {
  const searchParams = useSearchParams();
  const initialStoneSlug = searchParams.get("stone");
  const initialSpaceSlug = searchParams.get("space");
  const initialUploadTab = searchParams.get("upload");
  const initialApplication = searchParams.get("app") as VisualizerApplicationType | null;

  const catalog = useMemo(() => getExtendedCatalog(), []);

  // Zustand store selectors & actions
  const {
    project,
    activeSurfaceId,
    undoStack,
    redoStack,
    wizardStep,
    hasGenerated,
    surfaceFilter,
    surfaceNotice,
    renderedDataUrl,
    isRendering,
    renderError,
    compareMode,
    zoom,
    isFullscreen,
    favoriteSlugs,
    recentSlugs,
    customStones,
    uploadModalOpen,
    uploadInitialTab,
    spacePickerOpen,
    catalogDrawerOpen,
    bookmatchModalOpen,
    layoutModalOpen,
    finishModalOpen,
    estimateModalOpen,
    enquiryModalOpen,
    enquiryType,
    assistantOpen,
    exportModalMode,
    shareModalOpen,
    mobileSheetOpen,
    saveFeedback,
    initProject,
    hydrateClientPrefs,
    setActiveSurfaceId,
    commitSurfaces,
    undo,
    redo,
    setApplication,
    applyStoneToActiveSurface,
    clearActiveSurfaceStone,
    toggleSurfaceVisibility,
    selectLibrarySpace,
    setUploadedSpace,
    setDetectedSurfaces,
    saveVersionSnapshot,
    restoreVersion,
    setEstimate,
    toggleFavorite,
    saveCustomStoneAsset,
    setWizardStep,
    setHasGenerated,
    setSurfaceFilter,
    setSurfaceNotice,
    setRenderedDataUrl,
    setIsRendering,
    setRenderError,
    setCompareMode,
    setZoom,
    setIsFullscreen,
    setUploadModal,
    setSpacePickerOpen,
    setCatalogDrawerOpen,
    setBookmatchModalOpen,
    setLayoutModalOpen,
    setFinishModalOpen,
    setEstimateModalOpen,
    setEnquiryModal,
    setAssistantOpen,
    setExportModalMode,
    setShareModalOpen,
    setMobileSheetOpen,
    setSaveFeedback,
  } = useVisualizerStore();

  // Heavy binary pixel buffers kept cleanly in refs outside Zustand
  const masksRef = useRef<Map<string, Uint8ClampedArray>>(new Map());
  const maskDimsRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const origImageDataRef = useRef<ImageData | null>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stoneImgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const renderSeqRef = useRef(0);
  const renderAbortRef = useRef<AbortController | null>(null);
  const precisionReadyKeyRef = useRef<string | null>(null);
  const precisionAssetsRef = useRef<{
    originalImageId: string;
    imageVersion: number;
    surfaceId: string;
    surfaceType?: string;
    geometryId: string;
    geometryVersion: number;
    surfaces?: Array<{
      surfaceId: string;
      surfaceType: string;
      label?: string;
      confidence?: number;
      areaRatio?: number;
      geometryId: string;
      geometryVersion: number;
    }>;
  } | null>(null);
  const precisionAnalyzePromiseRef = useRef<Promise<boolean> | null>(null);

  const [precisionFlooringEnabled, setPrecisionFlooringEnabled] = useState(false);
  const [precisionEngineUnavailable, setPrecisionEngineUnavailable] = useState(false);
  const [precisionAnalysisStageLabel, setPrecisionAnalysisStageLabel] = useState<string | null>(null);
  const engineHealthPromiseRef = useRef<Promise<{
    precisionFlooringEnabled?: boolean;
    stagingEnabled?: boolean;
    activeEngine?: string;
    cvServiceReachable?: boolean;
  } | null> | null>(null);

  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const workspaceStageRef = useRef<HTMLDivElement>(null);

  // Query server engine health to determine if trusted precision flooring is active
  useEffect(() => {
    let active = true;
    const p = fetch("/api/visualizer/engine-health", { cache: "no-store" })
      .then((res) => res.json().catch(() => null))
      .then((data) => {
        if (!active || !data) return data;
        setPrecisionFlooringEnabled(Boolean(data.precisionFlooringEnabled));
        setPrecisionEngineUnavailable(
          Boolean(
            (data.stagingEnabled || data.activeEngine === "python-cv") &&
              !data.cvServiceReachable
          )
        );
        return data;
      })
      .catch(() => {
        if (active) setPrecisionFlooringEnabled(false);
        return null;
      });
    engineHealthPromiseRef.current = p;
    return () => {
      active = false;
    };
  }, []);

  const ensurePrecisionFloorAnalyzed = useCallback(async (): Promise<boolean> => {
    const useCase = mapApplicationToUseCase(project.application);
    const spaceKey = `${project.id}:${useCase}:${project.spaceId || ""}:${project.spaceImageUrl.slice(0, 64)}`;
    if (precisionReadyKeyRef.current === spaceKey) {
      return true;
    }
    if (precisionAnalyzePromiseRef.current) {
      return precisionAnalyzePromiseRef.current;
    }

    const stageLabelMap: Record<string, string> = {
      uploading_space: "Uploading Space...",
      identifying_floor: "Identifying Target Surface...",
      analyzing_perspective: "Analyzing Perspective & Depth...",
      preparing_visualization: "Preparing Visualization...",
      ready_for_stone_selection: "Surface Ready",
    };

    const run = (async () => {
      try {
        setPrecisionAnalysisStageLabel("Uploading Space...");
        const payload = project.isCustomUpload
          ? {
              projectId: project.id,
              imageDataUrl: project.spaceImageUrl,
              fileName: project.name || "custom-space.jpg",
              useCase,
            }
          : {
              projectId: project.id,
              spaceId: project.spaceId || "space-salon-floor",
              useCase,
            };

        const submitRes = await fetch("/api/visualizer/jobs/analyze-space", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const submitData = await submitRes.json().catch(() => ({}));
        if (!submitRes.ok || !submitData?.jobId) {
          setRenderError(
            submitData?.message ||
              "Our visualization engine is temporarily unavailable. Please retry in a moment."
          );
          return false;
        }

        const jobId = String(submitData.jobId);
        const deadline = Date.now() + 90000;
        while (Date.now() < deadline) {
          const pollRes = await fetch(
            `/api/visualizer/jobs/${encodeURIComponent(jobId)}?projectId=${encodeURIComponent(project.id)}`
          );
          const job = await pollRes.json().catch(() => ({}));
          if (!pollRes.ok) {
            setRenderError(
              job?.message ||
                "We couldn't reliably identify a suitable floor in this photograph. Please try another image."
            );
            return false;
          }
          const stage = String(job.stage || "");
          if (stageLabelMap[stage]) {
            setPrecisionAnalysisStageLabel(stageLabelMap[stage]);
          }
          if (job.status === "completed") {
            precisionReadyKeyRef.current = spaceKey;
            precisionAssetsRef.current = {
              originalImageId: String(job.result?.originalImageId || ""),
              imageVersion: Number(job.result?.imageVersion || 1),
              surfaceId: String(job.result?.surfaceId || "surf-floor-1"),
              surfaceType: String(job.result?.surfaceType || "floor"),
              geometryId: String(job.result?.geometryId || "geom-1"),
              geometryVersion: Number(job.result?.geometryVersion || 1),
              surfaces: Array.isArray(job.result?.surfaces) ? job.result.surfaces : undefined,
            };
            setPrecisionAnalysisStageLabel(null);
            return true;
          }
          if (job.status === "failed" || job.status === "cancelled") {
            setRenderError(
              job?.error ||
                job?.message ||
                "We couldn't reliably identify a suitable floor in this photograph. Please try another image."
            );
            return false;
          }
          await new Promise((r) => setTimeout(r, 400));
        }

        setRenderError("Floor analysis timed out. Please retry with your room photograph.");
        return false;
      } catch {
        setRenderError("Our visualization engine is temporarily unavailable. Please retry in a moment.");
        return false;
      } finally {
        setPrecisionAnalysisStageLabel(null);
        precisionAnalyzePromiseRef.current = null;
      }
    })();

    precisionAnalyzePromiseRef.current = run;
    return run;
  }, [project.application, project.id, project.spaceId, project.spaceImageUrl, project.isCustomUpload, project.name, setRenderError]);

  // Initialize project & client preferences on mount
  useEffect(() => {
    masksRef.current.clear();
    initProject({
      projectId,
      initialStoneSlug,
      initialSpaceSlug,
      initialUploadTab,
      initialApplication,
    });
    hydrateClientPrefs();
    void trackVisualizerEvent("visualizer_opened", {
      stoneSlug: initialStoneSlug || undefined,
      spaceId: initialSpaceSlug || undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const activeSurface =
    project.surfaces.find((s) => s.id === activeSurfaceId) || project.surfaces[0];

  const activeStone = useMemo(() => {
    if (!activeSurface?.stoneSlug || activeSurface.stoneSlug.startsWith("custom:")) {
      return undefined;
    }
    return findCatalogStoneBySlug(activeSurface.stoneSlug);
  }, [activeSurface?.stoneSlug]);

  const activeCustomStone = useMemo(() => {
    if (!activeSurface?.stoneSlug?.startsWith("custom:")) return undefined;
    const cid = activeSurface.stoneSlug.replace("custom:", "");
    return customStones.find((c) => c.id === cid);
  }, [activeSurface?.stoneSlug, customStones]);

  const activeStoneImageUrl =
    activeCustomStone?.imageDataUrl || activeStone?.primaryImage || "";
  const activeStoneName =
    activeCustomStone?.name || activeStone?.name || "No Stone Selected";

  const compatibility = useMemo(() => {
    if (!activeStone) return null;
    return getApplicationCompatibility(
      activeStone,
      activeSurface?.application || project.application
    );
  }, [activeStone, activeSurface?.application, project.application]);

  const anySurfaceHasStone = project.surfaces.some((s) => s.stoneSlug);

  // Deterministic Material-Fidelity Perspective Rendering Pipeline
  const executeRenderPipeline = useCallback(
    async (surfacesToRender: VisualizerSurface[]) => {
      const origData = origImageDataRef.current;
      const canvas = mainCanvasRef.current;
      if (!origData || !canvas) return;

      const seq = ++renderSeqRef.current;
      if (renderAbortRef.current) {
        renderAbortRef.current.abort();
      }
      const abortController = new AbortController();
      renderAbortRef.current = abortController;

      const startTime = performance.now();
      setIsRendering(true);
      setRenderError(null);

      let usePrecision = precisionFlooringEnabled;
      let engineDown = precisionEngineUnavailable;
      if (!usePrecision && !engineDown && engineHealthPromiseRef.current) {
        const healthData = await engineHealthPromiseRef.current;
        if (seq !== renderSeqRef.current || abortController.signal.aborted) return;
        if (healthData) {
          usePrecision = Boolean(healthData.precisionFlooringEnabled);
          engineDown = Boolean(
            (healthData.stagingEnabled || healthData.activeEngine === "python-cv") &&
              !healthData.cvServiceReachable
          );
        }
      }

      const useCase = mapApplicationToUseCase(project.application);
      const isPrecisionApp = PRECISION_SUPPORTED_USE_CASES.has(useCase);

      if (engineDown && isPrecisionApp) {
        setRenderError(
          "Our visualization engine is temporarily unavailable. Please retry in a moment."
        );
        setIsRendering(false);
        return;
      }

      // Trusted Python Precision Rendering Path for all 7 supported applications
      const targetSurface =
        surfacesToRender.find((s) => s.id === activeSurfaceId && s.visible && s.stoneSlug) ||
        surfacesToRender.find((s) => s.visible && s.stoneSlug);

      if (
        usePrecision &&
        isPrecisionApp &&
        targetSurface?.stoneSlug &&
        !targetSurface.stoneSlug.startsWith("custom:")
      ) {
        try {
          const analyzed = await ensurePrecisionFloorAnalyzed();
          if (!analyzed || seq !== renderSeqRef.current || abortController.signal.aborted) {
            return;
          }
          const assets = precisionAssetsRef.current;
          if (!assets?.originalImageId || !assets?.surfaceId || !assets?.geometryId) {
            setRenderError("Surface geometry is not ready yet. Please retry.");
            return;
          }
          let chosenSurfaceId = assets.surfaceId;
          let chosenGeometryId = assets.geometryId;
          let chosenGeometryVersion = assets.geometryVersion;
          if (assets.surfaces && assets.surfaces.length > 1) {
            const uiType = targetSurface.surfaceType.toLowerCase();
            const matched = assets.surfaces.find((bs) => {
              const bt = bs.surfaceType.toLowerCase();
              if (uiType.includes("wall") || uiType.includes("facade")) {
                return bt === "wall" || bt === "exterior_wall";
              }
              if (uiType.includes("vanity")) return bt === "vanity";
              if (uiType.includes("table")) return bt === "tabletop" || bt === "table";
              if (uiType.includes("counter")) return bt === "countertop";
              if (uiType.includes("floor")) return bt === "floor";
              return false;
            });
            if (matched) {
              chosenSurfaceId = matched.surfaceId;
              chosenGeometryId = matched.geometryId;
              chosenGeometryVersion = matched.geometryVersion;
            }
          }
          setPrecisionAnalysisStageLabel("Rendering Natural Stone...");
          const trustedRes = await fetch("/api/visualizer/renderings/trusted", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: abortController.signal,
            body: JSON.stringify({
              projectId: project.id,
              originalImageId: assets.originalImageId,
              imageVersion: assets.imageVersion,
              surfaceId: chosenSurfaceId,
              geometryId: chosenGeometryId,
              geometryVersion: chosenGeometryVersion,
              stoneId: targetSurface.stoneSlug,
              finishProfile: (targetSurface.finish?.finish || "polished").toLowerCase(),
              rotationDegrees: targetSurface.layout?.rotationDeg || 0,
              scaleFactor: targetSurface.layout?.scale || 1.0,
              lightingMode: "lit_precision_preview",
            }),
          });
          const trustedData = await trustedRes.json().catch(() => ({}));
          if (seq !== renderSeqRef.current || abortController.signal.aborted) return;

          const dataUrl: string =
            trustedData?.renderedImageDataUrl ||
            (trustedData?.renderedPngBase64
              ? `data:image/png;base64,${trustedData.renderedPngBase64}`
              : "");

          if (!trustedRes.ok || !dataUrl) {
            setRenderError(
              trustedData?.error?.message ||
                trustedData?.message ||
                "Our visualization engine is temporarily unavailable. Please retry in a moment."
            );
            void trackVisualizerEvent("visualization_failed");
            return;
          }

          const renderedImg = await loadImage(dataUrl);
          if (seq !== renderSeqRef.current || abortController.signal.aborted) return;

          canvas.width = renderedImg.width;
          canvas.height = renderedImg.height;
          canvas.getContext("2d")?.drawImage(renderedImg, 0, 0);
          setRenderedDataUrl(dataUrl);

          void fetch("/api/visualizer/analytics", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              event: "visualization_completed",
              stoneSlug: targetSurface.stoneSlug,
              application: project.application,
              renderJob: {
                id: `trusted-${Date.now()}`,
                projectId: project.id,
                stoneSlug: targetSurface.stoneSlug,
                surfaceType: targetSurface.surfaceType,
                status: "completed",
                provider: "INTIOSS Trusted Precision Engine",
                durationMs: Math.round(performance.now() - startTime),
                createdAt: new Date().toISOString(),
              },
            }),
          }).catch(() => {});
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") {
            return;
          }
          if (seq === renderSeqRef.current) {
            setRenderError(
              "Our visualization engine is temporarily unavailable. Please retry in a moment."
            );
            void trackVisualizerEvent("visualization_failed");
          }
          return;
        } finally {
          setPrecisionAnalysisStageLabel(null);
          if (seq === renderSeqRef.current) {
            setIsRendering(false);
          }
        }
      }

      const { width: w, height: h } = origData;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const outData = new ImageData(new Uint8ClampedArray(origData.data), w, h);

      try {
        for (const surf of surfacesToRender) {
          if (!surf.visible || !surf.stoneSlug) continue;

          let mask = masksRef.current.get(surf.id);
          if (!mask && surf.polygon.length >= 3) {
            mask = rasterizePolygonMask(surf.polygon, w, h, surf.excludePolygons);
            masksRef.current.set(surf.id, mask);
          }
          if (!mask) continue;

          let stoneSrc = "";
          if (surf.stoneSlug.startsWith("custom:")) {
            const cid = surf.stoneSlug.replace("custom:", "");
            stoneSrc = customStones.find((c) => c.id === cid)?.imageDataUrl || "";
          } else {
            stoneSrc = findCatalogStoneBySlug(surf.stoneSlug)?.primaryImage || "";
          }
          if (!stoneSrc) continue;

          let stoneImg = stoneImgCacheRef.current.get(stoneSrc);
          if (!stoneImg) {
            stoneImg = await loadImage(stoneSrc);
            if (seq !== renderSeqRef.current) return;
            stoneImgCacheRef.current.set(stoneSrc, stoneImg);
          }

          const patternTile = createPatternCanvas(stoneImg, surf, 768);
          const warpedPixels = warpPerspectivePixels(patternTile, surf.quad, w, h, mask);
          compositeSurfacePixels(
            outData.data,
            warpedPixels,
            mask,
            w,
            h,
            surf.finish,
            outData.data
          );
        }

        if (seq !== renderSeqRef.current) return;

        const outCtx = canvas.getContext("2d");
        outCtx?.putImageData(outData, 0, 0);
        setRenderedDataUrl(canvas.toDataURL("image/jpeg", 0.9));

        const primarySlug = surfacesToRender.find((s) => s.stoneSlug)?.stoneSlug;
        if (primarySlug && !primarySlug.startsWith("custom:")) {
          void fetch("/api/visualizer/analytics", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              event: "visualization_completed",
              stoneSlug: primarySlug,
              application: project.application,
              renderJob: {
                id: `job-${Date.now()}`,
                projectId: project.id,
                stoneSlug: primarySlug,
                surfaceType: activeSurface?.surfaceType || "Surface",
                status: "completed",
                provider: "Planar-Homography + Box-Blur Illumination",
                durationMs: Math.round(performance.now() - startTime),
                createdAt: new Date().toISOString(),
              },
            }),
          }).catch(() => {});
        }
      } catch {
        if (seq === renderSeqRef.current) {
          setRenderError("Material rendering encountered a texture load issue. Please retry.");
          void trackVisualizerEvent("visualization_failed");
        }
      } finally {
        if (seq === renderSeqRef.current) {
          setIsRendering(false);
        }
      }
    },
    [
      customStones,
      project.id,
      project.application,
      activeSurfaceId,
      activeSurface?.surfaceType,
      precisionFlooringEnabled,
      precisionEngineUnavailable,
      ensurePrecisionFloorAnalyzed,
      setIsRendering,
      setRenderError,
      setRenderedDataUrl,
    ]
  );

  // Load Space Image into Offscreen Reference & Rasterize / Auto-Detect Masks
  useEffect(() => {
    let cancelled = false;
    setRenderError(null);

    (async () => {
      try {
        const img = await loadImage(project.spaceImageUrl);
        if (cancelled) return;

        const maxDim = 1280;
        const scale =
          Math.max(img.width, img.height) > maxDim
            ? maxDim / Math.max(img.width, img.height)
            : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const off = document.createElement("canvas");
        off.width = w;
        off.height = h;
        const ctx = off.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);

        origCanvasRef.current = off;
        const origData = ctx.getImageData(0, 0, w, h);
        origImageDataRef.current = origData;
        maskDimsRef.current = { width: w, height: h };

        const mainCanvas = mainCanvasRef.current;
        if (mainCanvas) {
          mainCanvas.width = w;
          mainCanvas.height = h;
          mainCanvas.getContext("2d")?.putImageData(origData, 0, 0);
        }

        if (project.isCustomUpload) {
          const { candidates, overallConfidence } = detectRoomSurfacePlanes(
            origData,
            project.application
          );
          if (candidates.length > 0 && overallConfidence >= 0.35) {
            const defaultStone = catalog[0];
            const detectedSurfaces: VisualizerSurface[] = candidates.map((c) => {
              masksRef.current.set(c.id, c.mask);
              return {
                id: c.id,
                label: c.label,
                surfaceType: c.surfaceType,
                application: c.application,
                polygon: c.polygon,
                quad: c.quad,
                hasCustomRasterMask: true,
                stoneSlug: null,
                visible: true,
                bookmatch: createDefaultBookmatchConfig(defaultStone),
                layout: createDefaultLayoutConfig(defaultStone, c.application),
                finish: createDefaultFinishConfig(defaultStone),
                detectedBy: "ai-plane",
                confidence: c.confidence,
              };
            });
            setDetectedSurfaces(
              detectedSurfaces,
              `Detected ${detectedSurfaces.length} surface${detectedSurfaces.length > 1 ? "s" : ""} automatically. Select a surface on the image to choose a stone.`
            );
            void trackVisualizerEvent("surface_detected");
          } else {
            setSurfaceNotice(
              "We couldn't identify a suitable surface automatically. Tap directly on the floor, wall, or countertop in your photo to select it."
            );
          }
        } else {
          project.surfaces.forEach((surf) => {
            if (!masksRef.current.has(surf.id) && surf.polygon.length >= 3) {
              masksRef.current.set(
                surf.id,
                rasterizePolygonMask(surf.polygon, w, h, surf.excludePolygons)
              );
            }
          });
          setSurfaceNotice(null);
        }

        if (project.surfaces.some((s) => s.stoneSlug)) {
          await executeRenderPipeline(project.surfaces);
        }
      } catch {
        if (!cancelled) {
          setRenderError("Could not load space photograph. Please try replacing the image.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.spaceImageUrl]);

  // Re-render when surfaces change or when exiting Compare mode
  useEffect(() => {
    if (compareMode) return;
    if (hasGenerated && origImageDataRef.current) {
      void executeRenderPipeline(project.surfaces);
    } else if (origImageDataRef.current && mainCanvasRef.current) {
      const { width: w, height: h } = origImageDataRef.current;
      mainCanvasRef.current.width = w;
      mainCanvasRef.current.height = h;
      mainCanvasRef.current.getContext("2d")?.putImageData(origImageDataRef.current, 0, 0);
    }
  }, [project.surfaces, hasGenerated, compareMode, executeRenderPipeline]);

  // Debounced autosave
  useEffect(() => {
    const timer = setTimeout(() => {
      const updatedProj: VisualizerProject = {
        ...project,
        thumbnailDataUrl: renderedDataUrl,
        updatedAt: new Date().toISOString(),
      };
      saveLocalProject(updatedProj);
    }, 900);
    return () => clearTimeout(timer);
  }, [project, renderedDataUrl]);

  const handleManualSaveProject = async () => {
    const toSave: VisualizerProject = {
      ...project,
      thumbnailDataUrl: renderedDataUrl,
      updatedAt: new Date().toISOString(),
    };
    saveLocalProject(toSave);
    try {
      await fetch("/api/visualizer/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-owner-token": project.ownerToken,
        },
        body: JSON.stringify(toSave),
      });
    } catch {
      // Local storage already persisted cleanly
    }
    setSaveFeedback("Project Saved");
    setTimeout(() => setSaveFeedback(null), 2200);
    void trackVisualizerEvent("project_saved", {
      stoneSlug: activeSurface?.stoneSlug || undefined,
      application: project.application,
    });
  };

  const handleSpaceUploaded = ({
    imageDataUrl,
    fileName,
    source,
  }: {
    imageDataUrl: string;
    fileName: string;
    source: "upload" | "camera" | "qr";
  }) => {
    masksRef.current.clear();
    setUploadedSpace({ imageDataUrl, fileName });
    void trackVisualizerEvent(source === "qr" ? "qr_upload_completed" : "space_uploaded");
  };

  const handleSelectLibrarySpace = (spaceId: string) => {
    masksRef.current.clear();
    selectLibrarySpace(spaceId);
    void trackVisualizerEvent("library_space_selected", { spaceId });
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pt = {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
    const orig = origImageDataRef.current;
    if (!orig) return;
    const { width: w, height: h } = orig;

    if (wizardStep === "surface" && project.isCustomUpload && activeSurface) {
      const { mask, quad, coverageRatio } = smartWandSegment(orig, pt.x, pt.y, 42, 115);
      masksRef.current.set(activeSurface.id, mask);
      commitSurfaces((prev) =>
        prev.map((s) =>
          s.id === activeSurface.id
            ? {
                ...s,
                quad,
                hasCustomRasterMask: true,
                detectedBy: "smart-wand",
                confidence: Number(Math.min(0.95, 0.5 + coverageRatio).toFixed(2)),
              }
            : s
        )
      );
      void trackVisualizerEvent("surface_selected");
      return;
    }

    for (const s of project.surfaces) {
      const m = masksRef.current.get(s.id);
      if (m) {
        const idx = Math.round(pt.y * h) * w + Math.round(pt.x * w);
        if (m[idx] > 127) {
          setActiveSurfaceId(s.id);
          void trackVisualizerEvent("surface_selected");
          return;
        }
      }
    }
  };

  const handleApplyStone = (slug: string, customStoneId?: string) => {
    applyStoneToActiveSurface(slug, customStoneId);
    if (!customStoneId && activeSurface) {
      void trackVisualizerEvent("stone_selected", {
        stoneSlug: slug,
        application: activeSurface.application,
      });
    }
  };

  const handleGenerateImage = async () => {
    if (!anySurfaceHasStone) return;
    setSurfaceNotice(null);
    setHasGenerated(true);
    setWizardStep("result");
    await executeRenderPipeline(project.surfaces);
    void trackVisualizerEvent("visualization_completed");
  };

  const triggerDownload = (url: string, filename: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    void trackVisualizerEvent("image_downloaded", { stoneSlug: activeStone?.slug });
  };

  const handleDownloadBeforeAfter = async () => {
    const [oImg, mImg] = await Promise.all([
      loadImage(project.spaceImageUrl),
      loadImage(renderedDataUrl),
    ]);
    const c = document.createElement("canvas");
    c.width = oImg.width * 2 + 12;
    c.height = oImg.height;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#35121E";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(oImg, 0, 0, oImg.width, oImg.height);
    ctx.drawImage(mImg, oImg.width + 12, 0, oImg.width, oImg.height);
    triggerDownload(c.toDataURL("image/jpeg", 0.9), `${project.id}-before-after.jpg`);
  };

  const handleDownloadBookmatchSheet = async () => {
    if (!activeStoneImageUrl || !activeSurface) return;
    const img = await loadImage(activeStoneImageUrl);
    const bm = createBookmatchTileCanvas(img, activeSurface.bookmatch, 1400);
    triggerDownload(bm.toDataURL("image/jpeg", 0.9), `${project.id}-bookmatch.jpg`);
  };

  const steps: { key: WizardStep; label: string; icon: React.ReactNode }[] = [
    { key: "space", label: "Space", icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { key: "application", label: "Use Case", icon: <Layers className="w-3.5 h-3.5" /> },
    { key: "surface", label: "Surface", icon: <MousePointerClick className="w-3.5 h-3.5" /> },
    { key: "stone", label: "Stone", icon: <Gem className="w-3.5 h-3.5" /> },
    { key: "result", label: "Result", icon: <Play className="w-3.5 h-3.5" /> },
  ];

  const stepIdx = steps.findIndex((s) => s.key === wizardStep);

  const filteredSurfaces = project.surfaces.filter((s) => {
    if (surfaceFilter === "walls") {
      return /wall|cladding|facade|fireplace|backsplash/i.test(s.surfaceType);
    }
    if (surfaceFilter === "floor") {
      return /floor/i.test(s.surfaceType);
    }
    return true;
  });

  return (
    <div
      ref={workspaceStageRef}
      className={`h-[100dvh] overflow-hidden bg-[#F8F5F0] text-[#252525] flex flex-col ${
        isFullscreen ? "fixed inset-0 z-[95]" : "pt-16 sm:pt-20"
      }`}
    >
      {/* TOP HEADER BAR */}
      <header className="bg-[#35121E] text-white border-b border-[#DEB92D]/50 px-3 sm:px-5 h-14 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {isFullscreen && <IntiossLogo theme="ivory" size="sm" asLink={false} />}
          <div className="min-w-0">
            <span className="text-[9px] font-montserrat uppercase tracking-[0.22em] text-[#DEB92D] block leading-none">
              AI Visualizer Studio
            </span>
            <span className="font-marcellus text-sm sm:text-base truncate block">
              {project.name}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
          <button
            type="button"
            onClick={undo}
            disabled={undoStack.length === 0}
            aria-label="Undo"
            className="p-1.5 bg-white/10 disabled:opacity-40 border border-white/20 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={redoStack.length === 0}
            aria-label="Redo"
            className="p-1.5 bg-white/10 disabled:opacity-40 border border-white/20 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => void handleManualSaveProject()}
            className="px-2.5 py-1.5 text-[11px] font-montserrat uppercase bg-white/10 hover:bg-white/20 border border-white/20 whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#DEB92D]" />
            <span className="hidden sm:inline">{saveFeedback || "Save"}</span>
          </button>

          {hasGenerated && (
            <>
              <button
                type="button"
                onClick={() => setExportModalMode("export")}
                className="px-2.5 py-1.5 text-[11px] font-montserrat uppercase bg-white/10 hover:bg-white/20 border border-white/20 whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#DEB92D]" />
                <span className="hidden sm:inline">Download</span>
              </button>

              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="px-2.5 py-1.5 text-[11px] font-montserrat uppercase bg-white/10 hover:bg-white/20 border border-white/20 whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-[#DEB92D]" />
                <span className="hidden sm:inline">Share</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            aria-label="Toggle fullscreen"
            className="p-1.5 bg-white/10 hover:bg-white/20 border border-white/20 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* WIZARD STEP BAR */}
      <div className="bg-white border-b border-[#E3DED7] px-3 sm:px-6 py-2.5 shrink-0">
        <div className="flex items-center justify-center gap-1 sm:gap-0 max-w-3xl mx-auto">
          {steps.map((step, i) => {
            const isActive = step.key === wizardStep;
            const isDone = i < stepIdx;
            const isClickable = isDone || (step.key === "result" && hasGenerated);
            return (
              <React.Fragment key={step.key}>
                {i > 0 && (
                  <div
                    className={`hidden sm:block w-8 md:w-12 h-px ${
                      isDone ? "bg-[#DEB92D]" : "bg-[#E3DED7]"
                    }`}
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isClickable || isActive) setWizardStep(step.key);
                  }}
                  disabled={!isClickable && !isActive}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[10px] sm:text-[11px] font-montserrat uppercase tracking-wider border transition-all whitespace-nowrap cursor-pointer disabled:cursor-default ${
                    isActive
                      ? "bg-[#5A1D2F] text-white border-[#DEB92D] font-semibold"
                      : isDone
                      ? "bg-[#DEB92D]/15 text-[#5A1D2F] border-[#DEB92D]/50 font-semibold"
                      : "bg-[#F8F5F0] text-[#999] border-[#E3DED7]"
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-3.5 h-3.5 text-[#DEB92D]" /> : step.icon}
                  <span className="hidden sm:inline">{step.label}</span>
                  <span className="sm:hidden">{i + 1}</span>
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative">
        {/* LEFT SIDEBAR */}
        <aside
          className={`${
            mobileSheetOpen ? "fixed inset-x-0 bottom-14 top-20 z-[55] block" : "hidden lg:block"
          } w-full lg:w-[320px] bg-white border-r border-[#E3DED7] overflow-y-auto shrink-0 p-4 space-y-4 text-xs`}
        >
          <div className="flex items-center justify-between lg:hidden pb-2 border-b border-[#E3DED7]">
            <span className="font-montserrat text-xs uppercase font-bold text-[#5A1D2F]">
              Studio Controls
            </span>
            <button type="button" onClick={() => setMobileSheetOpen(false)}>
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* ── STEP: SPACE ── */}
          {wizardStep === "space" && (
            <div className="space-y-4">
              <div>
                <h3 className="font-marcellus text-lg text-[#252525] mb-1">
                  Upload Your Architectural Space
                </h3>
                <p className="text-[11px] text-[#585858] font-poppins leading-relaxed">
                  Upload a photo of your room, or choose from our curated space library to visualize INTIOSS natural stone in your environment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadModal(true, "upload")}
                className="w-full bg-[#DEB92D] text-[#35121E] py-3 text-[12px] font-montserrat uppercase font-bold tracking-wider inline-flex items-center justify-center gap-2 border border-[#DEB92D] cursor-pointer hover:bg-[#c5a328]"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Photo</span>
              </button>
              <button
                type="button"
                onClick={() => setSpacePickerOpen(true)}
                className="w-full bg-white text-[#35121E] py-3 text-[12px] font-montserrat uppercase font-semibold tracking-wider inline-flex items-center justify-center gap-2 border border-[#E3DED7] cursor-pointer hover:border-[#DEB92D]"
              >
                <ImageIcon className="w-4 h-4 text-[#5A1D2F]" />
                <span>Browse Space Library</span>
              </button>
              {project.spaceImageUrl && (
                <button
                  type="button"
                  onClick={() => setWizardStep("application")}
                  className="w-full bg-[#5A1D2F] text-white py-2.5 text-[11px] font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <span>Continue with Current Space</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* ── STEP: APPLICATION ── */}
          {wizardStep === "application" && (
            <div className="space-y-4">
              <div>
                <h3 className="font-marcellus text-lg text-[#252525] mb-1">Select Application</h3>
                <p className="text-[11px] text-[#585858] font-poppins leading-relaxed">
                  What surface type would you like to visualize? This helps us detect the right surfaces.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {APPLICATIONS.map((app) => {
                  const isSelected = project.application === app;
                  return (
                    <button
                      key={app}
                      type="button"
                      onClick={() => setApplication(app)}
                      className={`py-2.5 px-2 text-[10px] font-montserrat uppercase tracking-wider border text-center cursor-pointer transition-all ${
                        isSelected
                          ? "bg-[#5A1D2F] text-white border-[#DEB92D] font-semibold"
                          : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7] hover:border-[#DEB92D]"
                      }`}
                    >
                      {app}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep("space")}
                  className="px-4 py-2 text-[11px] font-montserrat uppercase bg-white border border-[#E3DED7] cursor-pointer hover:border-[#DEB92D] inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (project.isCustomUpload && origImageDataRef.current) {
                      const { candidates, overallConfidence } = detectRoomSurfacePlanes(
                        origImageDataRef.current,
                        project.application
                      );
                      if (candidates.length > 0 && overallConfidence >= 0.35) {
                        const defaultStone = catalog[0];
                        const detectedSurfaces: VisualizerSurface[] = candidates.map((c) => {
                          masksRef.current.set(c.id, c.mask);
                          return {
                            id: c.id,
                            label: c.label,
                            surfaceType: c.surfaceType,
                            application: c.application,
                            polygon: c.polygon,
                            quad: c.quad,
                            hasCustomRasterMask: true,
                            stoneSlug: null,
                            visible: true,
                            bookmatch: createDefaultBookmatchConfig(defaultStone),
                            layout: createDefaultLayoutConfig(defaultStone, c.application),
                            finish: createDefaultFinishConfig(defaultStone),
                            detectedBy: "ai-plane",
                            confidence: c.confidence,
                          };
                        });
                        setDetectedSurfaces(
                          detectedSurfaces,
                          `Detected ${detectedSurfaces.length} surface${detectedSurfaces.length > 1 ? "s" : ""} for ${project.application}. Click any surface to choose a stone.`
                        );
                      } else {
                        setSurfaceNotice(
                          "We couldn't identify a suitable surface automatically. Tap directly on the floor, wall, or countertop in your photo to select it."
                        );
                      }
                    }
                    setWizardStep("surface");
                  }}
                  className="flex-1 bg-[#5A1D2F] text-white py-2.5 text-[11px] font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ── STEP: SURFACE ── */}
          {wizardStep === "surface" && (
            <div className="space-y-4">
              <div>
                <h3 className="font-marcellus text-lg text-[#252525] mb-1">Select Surfaces</h3>
                <p className="text-[11px] text-[#585858] font-poppins leading-relaxed">
                  {project.isCustomUpload
                    ? "Click on the surface in your photo where you want to apply stone. The system will automatically detect the area."
                    : "Click on the detected surfaces below or on the image to select where to apply stone."}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ["walls", "Walls"],
                    ["floor", "Floor"],
                    ["all", "Both"],
                  ] as const
                ).map(([fKey, fLabel]) => (
                  <button
                    key={fKey}
                    type="button"
                    onClick={() => setSurfaceFilter(fKey)}
                    className={`py-1.5 text-[10px] font-montserrat uppercase border cursor-pointer transition-all ${
                      surfaceFilter === fKey
                        ? "bg-[#5A1D2F] text-white border-[#DEB92D] font-semibold"
                        : "bg-[#F8F5F0] text-[#585858] border-[#E3DED7] hover:border-[#DEB92D]"
                    }`}
                  >
                    {fLabel}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                {filteredSurfaces.map((s) => {
                  const isActive = s.id === activeSurface?.id;
                  const stoneName = s.stoneSlug?.startsWith("custom:")
                    ? customStones.find((c) => c.id === s.stoneSlug?.replace("custom:", ""))?.name
                    : findCatalogStoneBySlug(s.stoneSlug)?.name;

                  return (
                    <div
                      key={s.id}
                      onClick={() => setActiveSurfaceId(s.id)}
                      className={`p-2.5 border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isActive
                          ? "border-[#DEB92D] bg-[#F8F5F0]"
                          : "border-[#E3DED7] bg-white hover:border-[#DEB92D]/60"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-montserrat font-semibold text-[#252525] block truncate">
                          {s.label}
                        </span>
                        <span className="text-[10px] text-[#585858] block truncate">
                          {s.surfaceType} · {stoneName || "No stone yet"}
                        </span>
                      </div>

                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label="Toggle visibility"
                          onClick={() => toggleSurfaceVisibility(s.id)}
                          className="p-1 text-[#585858] hover:text-[#5A1D2F] cursor-pointer"
                        >
                          {s.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep("application")}
                  className="px-4 py-2 text-[11px] font-montserrat uppercase bg-white border border-[#E3DED7] cursor-pointer hover:border-[#DEB92D] inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWizardStep("stone");
                    setCatalogDrawerOpen(true);
                  }}
                  className="flex-1 bg-[#5A1D2F] text-white py-2.5 text-[11px] font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Gem className="w-3.5 h-3.5" />
                  <span>Choose Stone</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ── STEP: STONE ── */}
          {wizardStep === "stone" && (
            <div className="space-y-4">
              <div>
                <h3 className="font-marcellus text-lg text-[#252525] mb-1">
                  Choose INTIOSS Stone
                </h3>
                <p className="text-[11px] text-[#585858] font-poppins leading-relaxed">
                  Select the stone for{" "}
                  <strong>{activeSurface?.label || "the selected surface"}</strong>. Browse our premium collection of natural stones.
                </p>
              </div>

              {activeStoneImageUrl ? (
                <div className="border border-[#DEB92D]/60 bg-[#F8F5F0] p-3">
                  <div className="flex gap-3 items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeStoneImageUrl}
                      alt={activeStoneName}
                      className="w-20 h-16 object-cover border border-[#E3DED7] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <strong className="font-marcellus text-sm text-[#252525] block truncate">
                        {activeStoneName}
                      </strong>
                      <span className="text-[10px] font-poppins text-[#585858] block truncate">
                        {activeStone
                          ? `${activeStone.subCategory || activeStone.category} · ${activeStone.specs.dimensions}`
                          : ""}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border border-dashed border-[#E3DED7] bg-[#F8F5F0] p-4 text-center">
                  <p className="text-[11px] text-[#585858] font-poppins">
                    No stone selected yet. Browse our catalog below.
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setCatalogDrawerOpen(true)}
                className="w-full bg-[#5A1D2F] hover:bg-[#35121E] text-white py-2.5 text-[12px] font-montserrat uppercase font-semibold tracking-wider border border-[#DEB92D] cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Gem className="w-4 h-4 text-[#DEB92D]" />
                <span>{activeStoneImageUrl ? "Change Stone" : "Browse Stone Catalog"}</span>
              </button>

              {activeStoneImageUrl && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBookmatchModalOpen(true)}
                    className="bg-white hover:bg-[#35121E] hover:text-white text-[#35121E] py-2 text-[10px] font-montserrat uppercase font-semibold border border-[#E3DED7] cursor-pointer inline-flex items-center justify-center gap-1"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Bookmatch</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearActiveSurfaceStone}
                    className="bg-white hover:bg-rose-50 text-rose-700 py-2 text-[10px] font-montserrat uppercase font-semibold border border-[#E3DED7] cursor-pointer"
                  >
                    Clear Stone
                  </button>
                </div>
              )}

              {compatibility?.advisory && (
                <div
                  className={`p-2 text-[10px] font-poppins border ${
                    compatibility.recommended
                      ? "bg-amber-50 border-amber-200 text-amber-900"
                      : "bg-rose-50 border-rose-200 text-rose-900"
                  }`}
                >
                  {compatibility.advisory}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep("surface")}
                  className="px-4 py-2 text-[11px] font-montserrat uppercase bg-white border border-[#E3DED7] cursor-pointer hover:border-[#DEB92D] inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateImage()}
                  disabled={!anySurfaceHasStone || isRendering}
                  className="flex-1 bg-[#DEB92D] text-[#35121E] py-2.5 text-[12px] font-montserrat uppercase font-bold tracking-wider border border-[#DEB92D] disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-2 hover:bg-[#c5a328]"
                >
                  <Play className="w-4 h-4" />
                  <span>{isRendering ? "Generating..." : "Generate Image"}</span>
                </button>
              </div>
            </div>
          )}

          {/* ── STEP: RESULT ── */}
          {wizardStep === "result" && (
            <div className="space-y-4">
              <div>
                <h3 className="font-marcellus text-lg text-[#252525] mb-1">
                  Your Visualization
                </h3>
                <p className="text-[11px] text-[#585858] font-poppins leading-relaxed">
                  Your stone has been applied. Fine-tune the layout, finish, or compare with the original. Download or share when ready.
                </p>
              </div>

              {activeStoneImageUrl && (
                <div className="flex gap-3 items-center bg-[#F8F5F0] border border-[#DEB92D]/50 p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeStoneImageUrl}
                    alt={activeStoneName}
                    className="w-14 h-12 object-cover border border-[#E3DED7] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <strong className="font-marcellus text-sm text-[#252525] block truncate">
                      {activeStoneName}
                    </strong>
                    <span className="text-[10px] font-poppins text-[#585858]">
                      {activeSurface?.label} · {activeSurface?.finish.finish}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWizardStep("stone");
                      setCatalogDrawerOpen(true);
                    }}
                    className="text-[10px] text-[#5A1D2F] font-montserrat uppercase font-semibold underline cursor-pointer whitespace-nowrap"
                  >
                    Change
                  </button>
                </div>
              )}

              <div className="space-y-1">
                {project.surfaces.map((s) => {
                  const isActive = s.id === activeSurface?.id;
                  const stoneName = s.stoneSlug
                    ? findCatalogStoneBySlug(s.stoneSlug)?.name || "Custom Material"
                    : "No stone";
                  return (
                    <div
                      key={s.id}
                      onClick={() => setActiveSurfaceId(s.id)}
                      className={`p-2 border cursor-pointer flex items-center justify-between ${
                        isActive
                          ? "border-[#DEB92D] bg-[#F8F5F0]"
                          : "border-[#E3DED7] hover:border-[#DEB92D]/60"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-[11px] font-montserrat font-semibold truncate block">
                          {s.label}
                        </span>
                        <span className="text-[9px] text-[#585858] truncate block">
                          {stoneName}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSurfaceId(s.id);
                          setWizardStep("stone");
                          setCatalogDrawerOpen(true);
                        }}
                        className="text-[9px] text-[#5A1D2F] font-montserrat uppercase font-semibold cursor-pointer"
                      >
                        {s.stoneSlug ? "Change" : "Add Stone"}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLayoutModalOpen(true)}
                  className="py-2 px-2 text-[10px] font-montserrat uppercase bg-[#F8F5F0] hover:border-[#DEB92D] border border-[#E3DED7] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-[#5A1D2F]" />
                  <span>Layout</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFinishModalOpen(true)}
                  className="py-2 px-2 text-[10px] font-montserrat uppercase bg-[#F8F5F0] hover:border-[#DEB92D] border border-[#E3DED7] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Sun className="w-3.5 h-3.5 text-[#5A1D2F]" />
                  <span>Finish</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBookmatchModalOpen(true)}
                  disabled={!activeStoneImageUrl}
                  className="py-2 px-2 text-[10px] font-montserrat uppercase bg-[#F8F5F0] hover:border-[#DEB92D] border border-[#E3DED7] disabled:opacity-40 inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-[#5A1D2F]" />
                  <span>Bookmatch</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompareMode((c) => !c);
                    void trackVisualizerEvent("comparison_used");
                  }}
                  className={`py-2 px-2 text-[10px] font-montserrat uppercase border inline-flex items-center justify-center gap-1 cursor-pointer ${
                    compareMode
                      ? "bg-[#DEB92D] text-[#35121E] border-[#DEB92D] font-semibold"
                      : "bg-[#F8F5F0] border-[#E3DED7]"
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" />
                  <span>Compare</span>
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    activeSurface &&
                    commitSurfaces((prev) =>
                      prev.map((s) =>
                        s.id === activeSurface.id
                          ? {
                              ...s,
                              layout: {
                                ...s.layout,
                                rotationDeg: (s.layout.rotationDeg + 45) % 360,
                              },
                            }
                          : s
                      )
                    )
                  }
                  className="flex-1 py-2 text-[10px] font-montserrat uppercase bg-[#F8F5F0] hover:border-[#DEB92D] border border-[#E3DED7] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-[#5A1D2F]" />
                  <span>Rotate ({activeSurface?.layout.rotationDeg || 0}°)</span>
                </button>
                <div className="inline-flex items-center border border-[#E3DED7] bg-[#F8F5F0]">
                  <button
                    type="button"
                    onClick={() =>
                      activeSurface &&
                      commitSurfaces((prev) =>
                        prev.map((s) =>
                          s.id === activeSurface.id
                            ? {
                                ...s,
                                layout: {
                                  ...s.layout,
                                  scale: Math.max(0.4, Number((s.layout.scale - 0.15).toFixed(2))),
                                },
                              }
                            : s
                        )
                      )
                    }
                    className="px-2 py-1.5 hover:bg-white cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 text-[9px] font-montserrat">
                    {activeSurface?.layout.scale.toFixed(1)}×
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      activeSurface &&
                      commitSurfaces((prev) =>
                        prev.map((s) =>
                          s.id === activeSurface.id
                            ? {
                                ...s,
                                layout: {
                                  ...s.layout,
                                  scale: Math.min(2.4, Number((s.layout.scale + 0.15).toFixed(2))),
                                },
                              }
                            : s
                        )
                      )
                    }
                    className="px-2 py-1.5 hover:bg-white cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleGenerateImage()}
                disabled={!anySurfaceHasStone || isRendering}
                className="w-full bg-[#DEB92D] text-[#35121E] py-2.5 text-[12px] font-montserrat uppercase font-bold tracking-wider border border-[#DEB92D] disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-2 hover:bg-[#c5a328]"
              >
                <Play className="w-4 h-4" />
                <span>{isRendering ? "Re-generating..." : "Re-generate Image"}</span>
              </button>

              <div className="pt-3 border-t border-[#E3DED7] space-y-2">
                <button
                  type="button"
                  onClick={() => setEstimateModalOpen(true)}
                  className="w-full bg-[#5A1D2F] hover:bg-[#35121E] text-white py-2.5 text-[11px] font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Calculator className="w-3.5 h-3.5 text-[#DEB92D]" />
                  <span>Get Estimate</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEnquiryModal(true, "quotation")}
                  className="w-full bg-white hover:bg-[#F8F5F0] text-[#35121E] py-2.5 text-[11px] font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D]/70 cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <span>Enquire About Stone</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEnquiryModal(true, "private-viewing")}
                  className="w-full bg-white hover:bg-[#F8F5F0] text-[#35121E] py-2 text-[11px] font-montserrat uppercase tracking-wider font-semibold border border-[#E3DED7] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#5A1D2F]" />
                  <span>Book Private Viewing</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setWizardStep("space")}
                className="w-full text-center text-[10px] font-montserrat text-[#585858] hover:text-[#5A1D2F] py-2 cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Start New Visualization</span>
              </button>
            </div>
          )}
        </aside>

        {/* CENTER — VISUALIZATION CANVAS */}
        <main className="flex-1 bg-[#140A0E] relative flex flex-col items-center justify-center overflow-hidden p-2 sm:p-4 min-h-[420px]">
          {surfaceNotice && (
            <div className="mb-2 bg-[#35121E]/95 text-white border border-[#DEB92D]/60 px-3.5 py-2 text-[11px] font-poppins flex items-center justify-between gap-3 max-w-2xl w-full z-20">
              <span>{surfaceNotice}</span>
              <button
                type="button"
                onClick={() => setSurfaceNotice(null)}
                aria-label="Dismiss notice"
                className="text-[#DEB92D] shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {precisionAnalysisStageLabel && (
            <div className="mb-2 bg-[#35121E]/95 text-[#DEB92D] border border-[#DEB92D]/70 px-3.5 py-2 text-xs font-montserrat uppercase tracking-wider flex items-center gap-2 z-20">
              <span className="inline-block w-2 h-2 rounded-full bg-[#DEB92D] animate-pulse" />
              <span>{precisionAnalysisStageLabel}</span>
            </div>
          )}

          {renderError && (
            <div className="mb-2 bg-rose-900/90 text-white border border-rose-400 px-3.5 py-2 text-xs flex items-center gap-2 z-20">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{renderError}</span>
            </div>
          )}

          <div className="relative flex-1 w-full flex items-center justify-center overflow-auto">
            {compareMode && hasGenerated ? (
              <div className="w-full max-w-4xl">
                <BeforeAfterSlider
                  originalUrl={project.spaceImageUrl}
                  modifiedUrl={renderedDataUrl}
                  originalLabel="Original"
                  modifiedLabel={`${activeStoneName} (Modified)`}
                />
              </div>
            ) : (
              <div
                className="relative inline-block transition-transform duration-150 origin-center"
                style={{ transform: `scale(${zoom})` }}
              >
                <canvas
                  ref={mainCanvasRef}
                  onClick={handleCanvasClick}
                  className="max-h-[65vh] lg:max-h-[73vh] w-auto max-w-full block border border-[#DEB92D]/40 shadow-2xl cursor-pointer"
                />

                {/* Surface Indicators — shown ONLY during surface selection stage */}
                {wizardStep === "surface" &&
                  filteredSurfaces.map((s) => {
                    const rawCx = (s.quad[0].x + s.quad[2].x) / 2;
                    const rawCy = (s.quad[0].y + s.quad[2].y) / 2;
                    const cx = Math.max(0.12, Math.min(0.88, rawCx));
                    const cy = Math.max(0.12, Math.min(0.88, rawCy));
                    const isSelected = s.id === activeSurface?.id;
                    const hasStone = Boolean(s.stoneSlug);
                    return (
                      <button
                        key={`indicator-${s.id}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSurfaceId(s.id);
                        }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all cursor-pointer ${
                          isSelected ? "z-30" : "z-20"
                        }`}
                        style={{ left: `${cx * 100}%`, top: `${cy * 100}%` }}
                      >
                        <div
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 backdrop-blur-sm border ${
                            isSelected
                              ? "bg-[#35121E]/95 text-[#DEB92D] border-[#DEB92D] shadow-xl"
                              : hasStone
                              ? "bg-[#DEB92D]/90 text-[#35121E] border-[#DEB92D]"
                              : "bg-black/60 text-white/95 border-white/40 hover:border-[#DEB92D]"
                          }`}
                        >
                          {hasStone ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <MousePointerClick className="w-3.5 h-3.5" />
                          )}
                          <span className="text-[10px] font-montserrat uppercase tracking-wider font-semibold whitespace-nowrap hidden sm:inline">
                            {s.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}

                {isRendering && (
                  <div className="absolute top-3 right-3 bg-[#35121E]/90 text-[#DEB92D] px-3 py-1 text-[10px] font-montserrat uppercase tracking-widest border border-[#DEB92D]/50">
                    Rendering Material...
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-[#35121E]/90 border border-[#DEB92D]/40 px-2 py-1 text-white z-20">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1 hover:text-[#DEB92D] cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-mono px-1">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1 hover:text-[#DEB92D] cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              aria-label="Toggle fullscreen"
              className="p-1 hover:text-[#DEB92D] border-l border-white/20 pl-1.5 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {wizardStep !== "result" && (
            <div className="lg:hidden absolute bottom-14 left-0 right-0 px-3 pb-2 z-30">
              <button
                type="button"
                onClick={() => void handleGenerateImage()}
                disabled={!anySurfaceHasStone || isRendering}
                className="w-full bg-[#DEB92D] text-[#35121E] py-3 text-[13px] font-montserrat uppercase font-bold tracking-wider border border-[#DEB92D] disabled:opacity-40 cursor-pointer inline-flex items-center justify-center gap-2 shadow-2xl hover:bg-[#c5a328]"
              >
                <Play className="w-4 h-4" />
                <span>{isRendering ? "Generating..." : "Generate Image"}</span>
              </button>
            </div>
          )}
        </main>
      </div>

      {/* BOTTOM MOBILE TOOLBAR */}
      <footer className="bg-white border-t border-[#E3DED7] px-3 sm:px-5 py-2 flex items-center justify-between gap-2 overflow-x-auto scrollbar-hide shrink-0 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className="px-3 py-1.5 text-[11px] font-montserrat uppercase font-semibold bg-[#5A1D2F] text-white border border-[#DEB92D] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Menu className="w-3.5 h-3.5 text-[#DEB92D]" />
          <span>Controls</span>
        </button>

        {hasGenerated && (
          <>
            <button
              type="button"
              onClick={() => {
                setWizardStep("stone");
                setCatalogDrawerOpen(true);
              }}
              className="px-3 py-1.5 text-[11px] font-montserrat uppercase font-semibold bg-[#F8F5F0] border border-[#E3DED7] inline-flex items-center gap-1 cursor-pointer"
            >
              <Gem className="w-3.5 h-3.5 text-[#5A1D2F]" />
              <span>Stone</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCompareMode((c) => !c);
                void trackVisualizerEvent("comparison_used");
              }}
              className={`px-3 py-1.5 text-[11px] font-montserrat uppercase border inline-flex items-center gap-1 cursor-pointer ${
                compareMode
                  ? "bg-[#DEB92D] text-[#35121E] border-[#DEB92D] font-semibold"
                  : "bg-[#F8F5F0] border-[#E3DED7]"
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Compare</span>
            </button>

            <button
              type="button"
              onClick={() => setExportModalMode("export")}
              className="px-3 py-1.5 text-[11px] font-montserrat uppercase bg-[#F8F5F0] border border-[#E3DED7] inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#5A1D2F]" />
            </button>
          </>
        )}
      </footer>

      {/* QUICK SPACE LIBRARY PICKER MODAL */}
      {spacePickerOpen && (
        <div
          className="fixed inset-0 z-[93] bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose Architectural Space"
        >
          <div
            data-lenis-prevent
            className="bg-[#F8F5F0] border border-[#DEB92D] max-w-4xl w-full max-h-[85dvh] flex flex-col overflow-hidden"
          >
            <div className="bg-[#35121E] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <h3 className="font-marcellus text-lg">Choose Space from Architectural Library</h3>
              <button
                type="button"
                onClick={() => setSpacePickerOpen(false)}
                className="cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              data-lenis-prevent
              className="p-4 flex-1 min-h-0 overflow-y-auto overscroll-contain grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {VISUALIZER_SPACES.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => handleSelectLibrarySpace(sp.id)}
                  className="bg-white border border-[#E3DED7] hover:border-[#DEB92D] text-left overflow-hidden cursor-pointer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sp.imageUrl} alt={sp.name} className="w-full h-36 object-cover" />
                  <div className="p-3">
                    <span className="text-[10px] font-montserrat uppercase text-[#5A1D2F] font-semibold">
                      {sp.category} · {sp.environment}
                    </span>
                    <div className="font-marcellus text-sm text-[#252525]">{sp.name}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ALL MODULAR STUDIO PANELS */}
      <UploadSpaceModal
        isOpen={uploadModalOpen}
        initialTab={uploadInitialTab}
        projectId={project.id}
        onClose={() => setUploadModal(false)}
        onConfirmSpace={handleSpaceUploaded}
      />

      <StoneCatalogDrawer
        isOpen={catalogDrawerOpen}
        stones={catalog}
        selectedStoneSlug={activeSurface?.stoneSlug || null}
        favoriteSlugs={favoriteSlugs}
        recentSlugs={recentSlugs}
        customStones={customStones}
        onClose={() => setCatalogDrawerOpen(false)}
        onSelectStone={handleApplyStone}
        onToggleFavorite={toggleFavorite}
        onSaveCustomStone={saveCustomStoneAsset}
      />

      {activeSurface && (
        <>
          <BookmatchModal
            isOpen={bookmatchModalOpen}
            stoneName={activeStoneName}
            stoneImageUrl={activeStoneImageUrl}
            slabDimensions={activeStone?.specs.dimensions}
            config={activeSurface.bookmatch}
            onChange={(next) => {
              commitSurfaces((prev) =>
                prev.map((s) => (s.id === activeSurface.id ? { ...s, bookmatch: next } : s))
              );
              void trackVisualizerEvent("bookmatch_applied", { stoneSlug: activeStone?.slug });
            }}
            onReset={() =>
              commitSurfaces((prev) =>
                prev.map((s) =>
                  s.id === activeSurface.id
                    ? { ...s, bookmatch: createDefaultBookmatchConfig(activeStone) }
                    : s
                )
              )
            }
            onClose={() => setBookmatchModalOpen(false)}
          />

          <LayoutEditorDrawer
            isOpen={layoutModalOpen}
            layout={activeSurface.layout}
            onChange={(next) =>
              commitSurfaces((prev) =>
                prev.map((s) => (s.id === activeSurface.id ? { ...s, layout: next } : s))
              )
            }
            onReset={() =>
              commitSurfaces((prev) =>
                prev.map((s) =>
                  s.id === activeSurface.id
                    ? {
                        ...s,
                        layout: createDefaultLayoutConfig(activeStone, activeSurface.application),
                      }
                    : s
                )
              )
            }
            onClose={() => setLayoutModalOpen(false)}
          />

          <FinishEditorDrawer
            isOpen={finishModalOpen}
            finish={activeSurface.finish}
            onChange={(next) =>
              commitSurfaces((prev) =>
                prev.map((s) => (s.id === activeSurface.id ? { ...s, finish: next } : s))
              )
            }
            onReset={() =>
              commitSurfaces((prev) =>
                prev.map((s) =>
                  s.id === activeSurface.id
                    ? { ...s, finish: createDefaultFinishConfig(activeStone) }
                    : s
                )
              )
            }
            onClose={() => setFinishModalOpen(false)}
          />
        </>
      )}

      <EstimateModal
        isOpen={estimateModalOpen}
        stone={activeStone}
        bookmatchActive={Boolean(activeSurface?.bookmatch.enabled)}
        layoutPattern={activeSurface?.layout.pattern || "full-slab"}
        onSaveEstimate={setEstimate}
        onRequestQuotation={(est) => {
          setEstimate(est);
          setEstimateModalOpen(false);
          setEnquiryModal(true, "quotation");
        }}
        onClose={() => setEstimateModalOpen(false)}
      />

      <EnquiryModal
        isOpen={enquiryModalOpen}
        requestType={enquiryType}
        projectId={project.id}
        selectedStoneName={activeStoneName}
        selectedStoneSlug={activeStone?.slug || null}
        application={activeSurface?.application || project.application}
        thumbnailDataUrl={renderedDataUrl}
        estimate={project.estimate}
        onClose={() => setEnquiryModal(false)}
      />

      <AssistantToolsDrawer
        isOpen={assistantOpen}
        application={activeSurface?.application || project.application}
        currentStoneName={activeStone?.name}
        onApplyStone={(slug) => handleApplyStone(slug)}
        onOpenBookmatch={() => setBookmatchModalOpen(true)}
        onEnquireStone={(slug) => {
          handleApplyStone(slug);
          setEnquiryModal(true, "stone-specialist");
        }}
        onClose={() => setAssistantOpen(false)}
      />

      <ShareDesignModal
        isOpen={shareModalOpen}
        projectId={project.id}
        projectName={project.name}
        spaceImageUrl={project.spaceImageUrl}
        renderedImageUrl={renderedDataUrl}
        primaryStoneSlug={activeStone?.slug || null}
        surfacesSummary={project.surfaces
          .filter((s) => s.stoneSlug)
          .map((s) => ({
            label: s.label,
            stoneName: findCatalogStoneBySlug(s.stoneSlug)?.name || "Customer Material",
            stoneSlug: s.stoneSlug || "",
            finish: s.finish.finish,
            layout: s.layout.pattern,
          }))}
        onClose={() => setShareModalOpen(false)}
      />

      <ExportVersionsModal
        isOpen={exportModalMode !== null}
        mode={exportModalMode || "export"}
        versions={project.versions}
        onDownloadModified={(highRes) => {
          if (highRes && mainCanvasRef.current) {
            triggerDownload(
              mainCanvasRef.current.toDataURL("image/png"),
              `${project.id}-highres.png`
            );
          } else if (mainCanvasRef.current) {
            triggerDownload(
              mainCanvasRef.current.toDataURL("image/jpeg", 0.92),
              `${project.id}-visualization.jpg`
            );
          } else {
            triggerDownload(renderedDataUrl, `${project.id}-visualization.png`);
          }
        }}
        onDownloadOriginal={() =>
          triggerDownload(project.spaceImageUrl, `${project.id}-original-space.jpg`)
        }
        onDownloadBeforeAfter={() => void handleDownloadBeforeAfter()}
        onDownloadBookmatch={() => void handleDownloadBookmatchSheet()}
        onDownloadPdf={() =>
          void exportVisualizerProjectPdf({
            project,
            modifiedDataUrl: renderedDataUrl,
            estimate: project.estimate,
          })
        }
        onSaveSnapshot={saveVersionSnapshot}
        onRestoreVersion={restoreVersion}
        onClose={() => setExportModalMode(null)}
      />
    </div>
  );
}
