"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Undo2,
  Redo2,
  Columns,
  Save,
  Download,
  Share2,
  Calculator,
  Sparkles,
  Layers,
  Wand2,
  Paintbrush,
  Eraser,
  Hexagon,
  Move,
  Eye,
  EyeOff,
  Plus,
  Trash2,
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
  History,
  Copy,
  Calendar,
  Menu,
  X,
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
  applyBrushToMask,
  computeQuadFromMask,
  detectRoomSurfacePlanes,
  morphMask,
  rasterizePolygonMask,
  smartWandSegment,
} from "@/lib/visualizer/cv/segmentation";
import {
  compositeSurfacePixels,
  createPatternCanvas,
  drawPerspectiveQuad,
} from "@/lib/visualizer/cv/rendering";
import { createBookmatchTileCanvas } from "@/lib/visualizer/cv/bookmatch";
import { exportVisualizerProjectPdf } from "@/lib/visualizer/pdfExport";
import {
  getCustomStones,
  getFavoriteStoneSlugs,
  getOrCreateOwnerToken,
  getRecentStoneSlugs,
  loadLocalProjects,
  pushRecentStoneSlug,
  saveCustomStone,
  saveLocalProject,
  toggleFavoriteStoneSlug,
} from "@/lib/visualizer/clientStorage";
import { trackVisualizerEvent } from "@/lib/visualizer/analytics";
import {
  CustomStoneAsset,
  EstimateResult,
  PerspectiveQuad,
  Point2D,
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

type EditToolMode = "select" | "wand" | "brush" | "eraser" | "polygon" | "quad";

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

  // Core Project State
  const [project, setProject] = useState<VisualizerProject>(() => {
    const ownerToken = getOrCreateOwnerToken();
    const existing =
      projectId !== "new"
        ? loadLocalProjects().find((p) => p.id === projectId)
        : undefined;

    if (existing) return existing;

    const chosenSpace =
      VISUALIZER_SPACES.find((s) => s.slug === initialSpaceSlug || s.id === initialSpaceSlug) ||
      VISUALIZER_SPACES[0];
    const defaultStone =
      findCatalogStoneBySlug(initialStoneSlug) ||
      findCatalogStoneBySlug("patagonia") ||
      catalog[0];

    const surfaces: VisualizerSurface[] = chosenSpace.predefinedSurfaces.map((ps, idx) => ({
      id: ps.id,
      label: ps.label,
      surfaceType: ps.surfaceType,
      application: initialApplication || ps.application,
      polygon: ps.polygon,
      quad: ps.quad,
      stoneSlug: idx === 0 ? defaultStone.slug : null,
      visible: true,
      bookmatch: createDefaultBookmatchConfig(defaultStone),
      layout: createDefaultLayoutConfig(defaultStone),
      finish: createDefaultFinishConfig(defaultStone),
      detectedBy: "predefined",
      confidence: 0.96,
    }));

    return {
      id: projectId === "new" ? `proj-${Date.now()}` : projectId,
      ownerToken,
      name: `${chosenSpace.name}`,
      spaceId: chosenSpace.id,
      spaceImageUrl: chosenSpace.imageUrl,
      isCustomUpload: false,
      application: initialApplication || chosenSpace.recommendedApplication,
      surfaces,
      versions: [],
      favorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });

  // Active surface + undo/redo stack
  const [activeSurfaceId, setActiveSurfaceId] = useState<string>(
    project.surfaces[0]?.id || ""
  );
  const [undoStack, setUndoStack] = useState<VisualizerSurface[][]>([]);
  const [redoStack, setRedoStack] = useState<VisualizerSurface[][]>([]);

  // Runtime masks kept cleanly out of global JSON state: surfaceId -> Uint8ClampedArray
  const masksRef = useRef<Map<string, Uint8ClampedArray>>(new Map());
  const maskDimsRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const origImageDataRef = useRef<ImageData | null>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stoneImgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const renderSeqRef = useRef(0);

  // Canvas & Viewport State
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const workspaceStageRef = useRef<HTMLDivElement>(null);
  const [renderedDataUrl, setRenderedDataUrl] = useState<string>(project.spaceImageUrl);
  const [isRendering, setIsRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Surface editing tools
  const [editTool, setEditTool] = useState<EditToolMode>("select");
  const [wandTolerance, setWandTolerance] = useState(34);
  const [brushRadius, setBrushRadius] = useState(18);
  const [polygonDraft, setPolygonDraft] = useState<Point2D[]>([]);
  const [draggingQuadIdx, setDraggingQuadIdx] = useState<number | null>(null);
  const [segmentationBanner, setSegmentationBanner] = useState<string | null>(null);

  // Catalog, Favorites, Custom Stones
  const [favoriteSlugs, setFavoriteSlugs] = useState<string[]>([]);
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  const [customStones, setCustomStones] = useState<CustomStoneAsset[]>([]);

  // Panels & Modals
  const [uploadModalOpen, setUploadModalOpen] = useState(
    initialUploadTab === "upload" || initialUploadTab === "qr"
  );
  const [uploadInitialTab, setUploadInitialTab] = useState<"upload" | "qr">(
    initialUploadTab === "qr" ? "qr" : "upload"
  );
  const [spacePickerOpen, setSpacePickerOpen] = useState(false);
  const [catalogDrawerOpen, setCatalogDrawerOpen] = useState(false);
  const [bookmatchModalOpen, setBookmatchModalOpen] = useState(false);
  const [layoutModalOpen, setLayoutModalOpen] = useState(false);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [estimateModalOpen, setEstimateModalOpen] = useState(false);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [enquiryType, setEnquiryType] = useState<"quotation" | "private-viewing" | "stone-specialist">("quotation");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [exportModalMode, setExportModalMode] = useState<"export" | "versions" | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const isPaintingRef = useRef(false);

  useEffect(() => {
    setFavoriteSlugs(getFavoriteStoneSlugs());
    setRecentSlugs(getRecentStoneSlugs());
    setCustomStones(getCustomStones());
    void trackVisualizerEvent("visualizer_opened", {
      stoneSlug: initialStoneSlug || undefined,
      spaceId: project.spaceId || undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeSurface =
    project.surfaces.find((s) => s.id === activeSurfaceId) || project.surfaces[0];

  const activeStone = useMemo(() => {
    if (!activeSurface?.stoneSlug) return undefined;
    if (activeSurface.stoneSlug.startsWith("custom:")) {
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
    return getApplicationCompatibility(activeStone, activeSurface?.application || project.application);
  }, [activeStone, activeSurface?.application, project.application]);

  // Immutable surface updater with undo stack
  const commitSurfaces = useCallback(
    (updater: (prev: VisualizerSurface[]) => VisualizerSurface[], pushHistory = true) => {
      setProject((prev) => {
        if (pushHistory) {
          setUndoStack((u) => [prev.surfaces, ...u].slice(0, 25));
          setRedoStack([]);
        }
        const nextSurfaces = updater(prev.surfaces);
        return {
          ...prev,
          surfaces: nextSurfaces,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    []
  );

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const [latest, ...rest] = undoStack;
    setRedoStack((r) => [project.surfaces, ...r]);
    setUndoStack(rest);
    setProject((prev) => ({ ...prev, surfaces: latest, updatedAt: new Date().toISOString() }));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const [latest, ...rest] = redoStack;
    setUndoStack((u) => [project.surfaces, ...u]);
    setRedoStack(rest);
    setProject((prev) => ({ ...prev, surfaces: latest, updatedAt: new Date().toISOString() }));
  };

  // Load Space Image into Offscreen Reference & Rasterize Predefined Polygons
  useEffect(() => {
    let cancelled = false;
    setRenderError(null);

    (async () => {
      try {
        const img = await loadImage(project.spaceImageUrl);
        if (cancelled) return;

        const maxDim = 1280;
        const scale = Math.max(img.width, img.height) > maxDim ? maxDim / Math.max(img.width, img.height) : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const off = document.createElement("canvas");
        off.width = w;
        off.height = h;
        const ctx = off.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);

        origCanvasRef.current = off;
        origImageDataRef.current = ctx.getImageData(0, 0, w, h);
        maskDimsRef.current = { width: w, height: h };

        // Ensure every predefined surface has a crisp raster mask initialized
        project.surfaces.forEach((surf) => {
          if (!masksRef.current.has(surf.id) && surf.polygon.length >= 3) {
            masksRef.current.set(surf.id, rasterizePolygonMask(surf.polygon, w, h));
          }
        });

        await executeRenderPipeline(project.surfaces);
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

  // Deterministic Material-Fidelity Perspective Rendering Pipeline
  const executeRenderPipeline = useCallback(
    async (surfacesToRender: VisualizerSurface[]) => {
      const origData = origImageDataRef.current;
      const canvas = mainCanvasRef.current;
      if (!origData || !canvas) return;

      const seq = ++renderSeqRef.current;
      const startTime = performance.now();
      setIsRendering(true);
      setRenderError(null);

      const { width: w, height: h } = origData;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const outData = new ImageData(new Uint8ClampedArray(origData.data), w, h);

      // Scratch canvas for perspective-warped stone projection
      const warpCanvas = document.createElement("canvas");
      warpCanvas.width = w;
      warpCanvas.height = h;
      const warpCtx = warpCanvas.getContext("2d");

      try {
        for (const surf of surfacesToRender) {
          if (!surf.visible || !surf.stoneSlug) continue;

          // Resolve mask
          let mask = masksRef.current.get(surf.id);
          if (!mask && surf.polygon.length >= 3) {
            mask = rasterizePolygonMask(surf.polygon, w, h);
            masksRef.current.set(surf.id, mask);
          }
          if (!mask) continue;

          // Resolve stone image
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
            if (seq !== renderSeqRef.current) return; // Cancel stale async frame
            stoneImgCacheRef.current.set(stoneSrc, stoneImg);
          }

          const patternTile = createPatternCanvas(stoneImg, surf, 768);
          if (warpCtx) {
            warpCtx.clearRect(0, 0, w, h);
            drawPerspectiveQuad(patternTile, warpCtx, surf.quad, w, h);
            const warpedPixels = warpCtx.getImageData(0, 0, w, h).data;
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
        }

        if (seq !== renderSeqRef.current) return;

        const outCtx = canvas.getContext("2d");
        outCtx?.putImageData(outData, 0, 0);
        const compositeUrl = canvas.toDataURL("image/jpeg", 0.9);
        setRenderedDataUrl(compositeUrl);

        // Record telemetry job non-blockingly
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
                provider: "Planar-Homography + YCbCr Luminance Lock",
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
    [customStones, project.id, project.application, activeSurface?.surfaceType]
  );

  // Trigger deterministic re-render whenever surfaces mutate
  useEffect(() => {
    if (origImageDataRef.current) {
      void executeRenderPipeline(project.surfaces);
    }
  }, [project.surfaces, executeRenderPipeline]);

  // Debounced autosave to guest storage + server API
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

  // Auto-Detect Planes on Current Image
  const handleAutoDetectPlanes = () => {
    const orig = origImageDataRef.current;
    if (!orig) return;
    const { candidates, overallConfidence } = detectRoomSurfacePlanes(orig);
    if (candidates.length === 0 || overallConfidence < 0.35) {
      setSegmentationBanner(
        "Automatic boundary confidence was low for this angle. Use Smart Wand (click any surface) or the Brush/Quad tools to mark your surface cleanly."
      );
      setEditTool("wand");
      return;
    }

    const defaultStone = activeStone || catalog[0];
    const nextSurfaces: VisualizerSurface[] = candidates.map((c, idx) => {
      masksRef.current.set(c.id, c.mask);
      return {
        id: c.id,
        label: c.label,
        surfaceType: c.surfaceType,
        application: c.application,
        polygon: c.polygon,
        quad: c.quad,
        hasCustomRasterMask: true,
        stoneSlug: idx === 0 ? (activeSurface?.stoneSlug || defaultStone.slug) : null,
        visible: true,
        bookmatch: createDefaultBookmatchConfig(defaultStone),
        layout: createDefaultLayoutConfig(defaultStone),
        finish: createDefaultFinishConfig(defaultStone),
        detectedBy: "ai-plane",
        confidence: c.confidence,
      };
    });

    commitSurfaces(() => nextSurfaces);
    setActiveSurfaceId(nextSurfaces[0].id);
    setSegmentationBanner(
      `Detected ${candidates.length} architectural planes (CV confidence ${(overallConfidence * 100).toFixed(
        0
      )}%). Click any region to assign stone or refine edges.`
    );
    void trackVisualizerEvent("surface_detected");
  };

  // Handle Uploaded / QR / Camera Space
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
    const blankSurfaceId = `surf-upload-${Date.now()}`;
    const chosenStone = activeStone || catalog[0];

    const starterSurface: VisualizerSurface = {
      id: blankSurfaceId,
      label: "Tap or Brush Target Surface",
      surfaceType: "Floor",
      application: project.application,
      polygon: [],
      quad: [
        { x: 0.15, y: 0.55 },
        { x: 0.85, y: 0.55 },
        { x: 0.98, y: 0.98 },
        { x: 0.02, y: 0.98 },
      ],
      stoneSlug: chosenStone.slug,
      visible: true,
      bookmatch: createDefaultBookmatchConfig(chosenStone),
      layout: createDefaultLayoutConfig(chosenStone),
      finish: createDefaultFinishConfig(chosenStone),
      detectedBy: "smart-wand",
    };

    setProject((prev) => ({
      ...prev,
      name: fileName.replace(/\.[^.]+$/, "") || "Custom Space Project",
      spaceId: null,
      spaceImageUrl: imageDataUrl,
      isCustomUpload: true,
      surfaces: [starterSurface],
      updatedAt: new Date().toISOString(),
    }));
    setActiveSurfaceId(blankSurfaceId);
    setEditTool("wand");
    setSegmentationBanner(
      "Photo uploaded cleanly! Click directly on your floor, wall, or countertop with Smart Wand (or click AI Auto-Detect Planes) to mask the region."
    );
    void trackVisualizerEvent(source === "qr" ? "qr_upload_completed" : "space_uploaded");
  };

  // Switch to Curated Space Library Item
  const handleSelectLibrarySpace = (spaceId: string) => {
    const sp = VISUALIZER_SPACES.find((s) => s.id === spaceId);
    if (!sp) return;
    masksRef.current.clear();
    const currentStone = activeStone || catalog[0];
    const nextSurfaces: VisualizerSurface[] = sp.predefinedSurfaces.map((ps, idx) => ({
      id: ps.id,
      label: ps.label,
      surfaceType: ps.surfaceType,
      application: ps.application,
      polygon: ps.polygon,
      quad: ps.quad,
      stoneSlug: idx === 0 ? currentStone.slug : null,
      visible: true,
      bookmatch: createDefaultBookmatchConfig(currentStone),
      layout: createDefaultLayoutConfig(currentStone),
      finish: createDefaultFinishConfig(currentStone),
      detectedBy: "predefined",
      confidence: 0.96,
    }));

    setProject((prev) => ({
      ...prev,
      name: sp.name,
      spaceId: sp.id,
      spaceImageUrl: sp.imageUrl,
      isCustomUpload: false,
      application: sp.recommendedApplication,
      surfaces: nextSurfaces,
      updatedAt: new Date().toISOString(),
    }));
    setActiveSurfaceId(nextSurfaces[0]?.id || "");
    setSpacePickerOpen(false);
    setEditTool("select");
    setSegmentationBanner(null);
    void trackVisualizerEvent("library_space_selected", { spaceId: sp.id });
  };

  // Interactive Canvas Click / Brush / Wand / Polygon / Quad Handler
  const getNormalizedCoords = (e: React.PointerEvent<HTMLCanvasElement>): Point2D => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormalizedCoords(e);
    const orig = origImageDataRef.current;
    if (!orig) return;
    const { width: w, height: h } = orig;

    if (editTool === "wand" && activeSurface) {
      const { mask, quad, coverageRatio } = smartWandSegment(orig, pt.x, pt.y, wandTolerance, 115);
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
      setSegmentationBanner(
        coverageRatio < 0.005
          ? "Small area selected. Try increasing Magic Wand Tolerance or use the Brush tool."
          : `Surface selected (${(coverageRatio * 100).toFixed(1)}% of photo). Select a stone or refine edges.`
      );
      void trackVisualizerEvent("surface_selected");
      return;
    }

    if ((editTool === "brush" || editTool === "eraser") && activeSurface) {
      isPaintingRef.current = true;
      const existing = masksRef.current.get(activeSurface.id) || new Uint8ClampedArray(w * h);
      const nextMask = applyBrushToMask(
        existing,
        w,
        h,
        pt.x,
        pt.y,
        brushRadius,
        editTool === "brush" ? "add" : "erase"
      );
      masksRef.current.set(activeSurface.id, nextMask);
      void executeRenderPipeline(project.surfaces);
      return;
    }

    if (editTool === "polygon") {
      setPolygonDraft((prev) => [...prev, pt]);
      return;
    }

    if (editTool === "select") {
      // Hit-test hotspot / masks to select clicked surface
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
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormalizedCoords(e);
    const orig = origImageDataRef.current;
    if (!orig || !activeSurface) return;
    const { width: w, height: h } = orig;

    if (isPaintingRef.current && (editTool === "brush" || editTool === "eraser")) {
      const existing = masksRef.current.get(activeSurface.id) || new Uint8ClampedArray(w * h);
      const nextMask = applyBrushToMask(
        existing,
        w,
        h,
        pt.x,
        pt.y,
        brushRadius,
        editTool === "brush" ? "add" : "erase"
      );
      masksRef.current.set(activeSurface.id, nextMask);
      void executeRenderPipeline(project.surfaces);
    }
  };

  const handleCanvasPointerUp = () => {
    if (isPaintingRef.current && activeSurface) {
      isPaintingRef.current = false;
      const m = masksRef.current.get(activeSurface.id);
      const { width: w, height: h } = maskDimsRef.current;
      if (m && w > 0) {
        const quad = computeQuadFromMask(m, w, h);
        commitSurfaces((prev) =>
          prev.map((s) =>
            s.id === activeSurface.id
              ? { ...s, quad, hasCustomRasterMask: true, detectedBy: "manual-brush" }
              : s
          )
        );
      }
    }
    setDraggingQuadIdx(null);
  };

  const completePolygonSelection = () => {
    if (!activeSurface || polygonDraft.length < 3) return;
    const { width: w, height: h } = maskDimsRef.current;
    if (w === 0) return;
    const mask = rasterizePolygonMask(polygonDraft, w, h);
    const quad = computeQuadFromMask(mask, w, h);
    masksRef.current.set(activeSurface.id, mask);
    commitSurfaces((prev) =>
      prev.map((s) =>
        s.id === activeSurface.id
          ? { ...s, polygon: polygonDraft, quad, hasCustomRasterMask: true, detectedBy: "manual-polygon" }
          : s
      )
    );
    setPolygonDraft([]);
    setEditTool("select");
  };

  const handleMorphActiveMask = (op: "dilate" | "erode") => {
    if (!activeSurface) return;
    const m = masksRef.current.get(activeSurface.id);
    const { width: w, height: h } = maskDimsRef.current;
    if (!m || w === 0) return;
    masksRef.current.set(activeSurface.id, morphMask(m, w, h, op));
    void executeRenderPipeline(project.surfaces);
  };

  const handleApplyStoneToActiveSurface = (slug: string, customStoneId?: string) => {
    const stoneObj = findCatalogStoneBySlug(slug);
    const customObj = customStoneId ? customStones.find((c) => c.id === customStoneId) : undefined;
    if (!activeSurface) return;

    if (!customStoneId) {
      setRecentSlugs(pushRecentStoneSlug(slug));
      void trackVisualizerEvent("stone_selected", {
        stoneSlug: slug,
        application: activeSurface.application,
      });
    }

    commitSurfaces((prev) =>
      prev.map((s) => {
        if (s.id !== activeSurface.id) return s;
        return {
          ...s,
          stoneSlug: slug,
          customStoneId: customStoneId || null,
          visible: true,
          layout: {
            ...s.layout,
            slabWidthMm: customObj?.widthMm || stoneObj?.widthMm || s.layout.slabWidthMm,
            slabHeightMm: customObj?.heightMm || stoneObj?.heightMm || s.layout.slabHeightMm,
          },
        };
      })
    );
  };

  const handleAddSurface = () => {
    const newId = `surf-custom-${Date.now()}`;
    const nextIdx = project.surfaces.length + 1;
    const newSurf: VisualizerSurface = {
      id: newId,
      label: `Additional Surface ${nextIdx}`,
      surfaceType: "Interior Wall",
      application: project.application,
      polygon: [],
      quad: [
        { x: 0.2, y: 0.2 },
        { x: 0.8, y: 0.2 },
        { x: 0.8, y: 0.7 },
        { x: 0.2, y: 0.7 },
      ],
      stoneSlug: null,
      visible: true,
      bookmatch: createDefaultBookmatchConfig(activeStone),
      layout: createDefaultLayoutConfig(activeStone),
      finish: createDefaultFinishConfig(activeStone),
      detectedBy: "smart-wand",
    };
    commitSurfaces((prev) => [...prev, newSurf]);
    setActiveSurfaceId(newId);
    setEditTool("wand");
    setSegmentationBanner("Added a new independent surface layer. Click on your image with Smart Wand or Brush.");
  };

  // Download Exports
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

  const surfaceCompareQuery = useMemo(() => {
    const s = encodeURIComponent(project.spaceId || VISUALIZER_SPACES[0].id);
    const st = encodeURIComponent(activeStone?.slug || "patagonia");
    return `/ai-visualizer/compare?space=${s}&stone=${st}`;
  }, [project.spaceId, activeStone?.slug]);

  return (
    <div
      ref={workspaceStageRef}
      className={`min-h-screen bg-[#F8F5F0] text-[#252525] flex flex-col ${
        isFullscreen ? "fixed inset-0 z-[95] overflow-hidden" : "pt-16 sm:pt-20"
      }`}
    >
      {/* TOP WORKSPACE TOOLBAR */}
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

        {/* Scrollable Action Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
          <button
            type="button"
            onClick={() => setSpacePickerOpen(true)}
            className="px-2.5 py-1.5 text-[11px] font-montserrat uppercase bg-white/10 hover:bg-white/20 border border-white/20 whitespace-nowrap cursor-pointer"
          >
            Change Space
          </button>
          <button
            type="button"
            onClick={() => {
              setUploadInitialTab("upload");
              setUploadModalOpen(true);
            }}
            className="px-2.5 py-1.5 text-[11px] font-montserrat uppercase bg-[#DEB92D] text-[#35121E] font-semibold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            aria-label="Undo"
            className="p-1.5 bg-white/10 disabled:opacity-40 border border-white/20 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            aria-label="Redo"
            className="p-1.5 bg-white/10 disabled:opacity-40 border border-white/20 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setCompareMode((c) => !c);
              void trackVisualizerEvent("comparison_used");
            }}
            className={`px-2.5 py-1.5 text-[11px] font-montserrat uppercase border whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
              compareMode
                ? "bg-[#DEB92D] text-[#35121E] border-[#DEB92D] font-semibold"
                : "bg-white/10 border-white/20"
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Compare</span>
          </button>

          <Link
            href={surfaceCompareQuery}
            className="hidden md:inline-flex px-2.5 py-1.5 text-[11px] font-montserrat uppercase bg-white/10 hover:bg-white/20 border border-white/20 whitespace-nowrap"
          >
            Multi-Stone
          </Link>

          <button
            type="button"
            onClick={() => void handleManualSaveProject()}
            className="px-2.5 py-1.5 text-[11px] font-montserrat uppercase bg-white/10 hover:bg-white/20 border border-white/20 whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#DEB92D]" />
            <span>{saveFeedback || "Save"}</span>
          </button>

          <button
            type="button"
            onClick={() => setExportModalMode("versions")}
            aria-label="Version History"
            className="p-1.5 bg-white/10 hover:bg-white/20 border border-white/20 cursor-pointer"
          >
            <History className="w-4 h-4" />
          </button>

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

          <button
            type="button"
            onClick={() => setEstimateModalOpen(true)}
            className="px-2.5 py-1.5 text-[11px] font-montserrat uppercase bg-[#5A1D2F] hover:bg-white hover:text-[#35121E] border border-[#DEB92D] whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5 text-[#DEB92D]" />
            <span>Estimate</span>
          </button>
        </div>
      </header>

      {/* MAIN STUDIO WORKSPACE: LEFT SIDEBAR + PHOTOGRAPHY-FIRST CENTER CANVAS */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative">
        {/* LEFT CONTROL SIDEBAR (Desktop) / Slide Sheet (Mobile & Tablet) */}
        <aside
          className={`${
            mobileSheetOpen
              ? "fixed inset-x-0 bottom-14 top-20 z-[55] block"
              : "hidden lg:block"
          } w-full lg:w-[330px] bg-white border-r border-[#E3DED7] overflow-y-auto shrink-0 p-4 space-y-5 text-xs`}
        >
          <div className="flex items-center justify-between lg:hidden pb-2 border-b border-[#E3DED7]">
            <span className="font-montserrat text-xs uppercase font-bold text-[#5A1D2F]">
              Studio Controls
            </span>
            <button type="button" onClick={() => setMobileSheetOpen(false)}>
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 1. Selected Stone Card */}
          <div className="border border-[#DEB92D]/60 bg-[#F8F5F0] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#5A1D2F] font-semibold">
                Selected Surface Material
              </span>
              {activeSurface?.stoneSlug && (
                <button
                  type="button"
                  onClick={() =>
                    commitSurfaces((prev) =>
                      prev.map((s) => (s.id === activeSurface.id ? { ...s, stoneSlug: null } : s))
                    )
                  }
                  className="text-[10px] text-rose-700 underline cursor-pointer"
                >
                  Clear Stone
                </button>
              )}
            </div>

            {activeStoneImageUrl ? (
              <div className="flex gap-3 items-center bg-white border border-[#E3DED7] p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeStoneImageUrl}
                  alt={activeStoneName}
                  className="w-16 h-14 object-cover border border-[#E3DED7] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <strong className="font-marcellus text-sm text-[#252525] block truncate">
                    {activeStoneName}
                  </strong>
                  <span className="text-[10px] font-poppins text-[#585858] block truncate">
                    {activeStone
                      ? `${activeStone.subCategory || activeStone.category} · ${activeStone.specs.dimensions}`
                      : activeCustomStone
                      ? `Customer Slab · ${Math.round(activeCustomStone.widthMm / 25.4)}" × ${Math.round(
                          activeCustomStone.heightMm / 25.4
                        )}"`
                      : ""}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-[#585858]">No stone applied to this surface yet.</p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCatalogDrawerOpen(true)}
                className="bg-[#5A1D2F] hover:bg-[#35121E] text-white py-2 px-3 text-[11px] font-montserrat uppercase font-semibold border border-[#DEB92D] cursor-pointer"
              >
                Change Stone
              </button>
              <button
                type="button"
                onClick={() => setBookmatchModalOpen(true)}
                disabled={!activeStoneImageUrl}
                className="bg-white hover:bg-[#35121E] hover:text-white disabled:opacity-40 text-[#35121E] py-2 px-2 text-[11px] font-montserrat uppercase font-semibold border border-[#E3DED7] cursor-pointer"
              >
                Bookmatch
              </button>
            </div>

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
          </div>

          {/* 2. Architectural Application */}
          <div>
            <label className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-1.5">
              Architectural Application
            </label>
            <select
              value={activeSurface?.application || project.application}
              onChange={(e) => {
                const nextApp = e.target.value as VisualizerApplicationType;
                setProject((prev) => ({ ...prev, application: nextApp }));
                if (activeSurface) {
                  commitSurfaces((prev) =>
                    prev.map((s) => (s.id === activeSurface.id ? { ...s, application: nextApp } : s))
                  );
                }
              }}
              className="w-full bg-[#F8F5F0] border border-[#E3DED7] px-3 py-2 text-xs font-montserrat"
            >
              {APPLICATIONS.map((app) => (
                <option key={app} value={app}>
                  {app}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Multi-Surface Manager */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold">
                Detected &amp; Active Surfaces ({project.surfaces.length})
              </span>
              <button
                type="button"
                onClick={handleAddSurface}
                className="text-[11px] font-montserrat font-semibold text-[#5A1D2F] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Surface</span>
              </button>
            </div>

            {/* Quick Bulk Selectors */}
            <div className="flex flex-wrap gap-1">
              {[
                ["Auto-Detect", handleAutoDetectPlanes],
                [
                  "Walls Only",
                  () =>
                    commitSurfaces((prev) =>
                      prev.map((s) => ({
                        ...s,
                        visible: /wall|fireplace|cladding|facade|backsplash/i.test(s.surfaceType),
                      }))
                    ),
                ],
                [
                  "Floor Only",
                  () =>
                    commitSurfaces((prev) =>
                      prev.map((s) => ({ ...s, visible: /floor/i.test(s.surfaceType) }))
                    ),
                ],
                [
                  "Show All",
                  () =>
                    commitSurfaces((prev) => prev.map((s) => ({ ...s, visible: true }))),
                ],
              ].map(([label, fn]) => (
                <button
                  key={label as string}
                  type="button"
                  onClick={fn as () => void}
                  className="px-2 py-1 text-[10px] font-montserrat bg-[#F8F5F0] border border-[#E3DED7] hover:border-[#DEB92D] cursor-pointer"
                >
                  {label as string}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              {project.surfaces.map((s) => {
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
                        {s.surfaceType} · {stoneName || "Unassigned"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        aria-label="Toggle visibility"
                        onClick={() =>
                          commitSurfaces((prev) =>
                            prev.map((x) => (x.id === s.id ? { ...x, visible: !x.visible } : x))
                          )
                        }
                        className="p-1 text-[#585858] hover:text-[#5A1D2F] cursor-pointer"
                      >
                        {s.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      {activeSurface && activeSurface.id !== s.id && activeSurface.stoneSlug && (
                        <button
                          type="button"
                          title="Copy current material settings here"
                          onClick={() =>
                            commitSurfaces((prev) =>
                              prev.map((x) =>
                                x.id === s.id
                                  ? {
                                      ...x,
                                      stoneSlug: activeSurface.stoneSlug,
                                      layout: { ...activeSurface.layout },
                                      finish: { ...activeSurface.finish },
                                      visible: true,
                                    }
                                  : x
                              )
                            )
                          }
                          className="p-1 text-[#585858] hover:text-[#5A1D2F] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {project.surfaces.length > 1 && (
                        <button
                          type="button"
                          aria-label="Delete surface"
                          onClick={() =>
                            commitSurfaces((prev) => prev.filter((x) => x.id !== s.id))
                          }
                          className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Manual Surface & Edge Mask Tools */}
          <div className="space-y-2.5 pt-2 border-t border-[#E3DED7]">
            <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block">
              Surface Selection &amp; Mask Tools
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ["select", "Select", Move],
                  ["wand", "Smart Wand", Wand2],
                  ["brush", "Brush +", Paintbrush],
                  ["eraser", "Eraser -", Eraser],
                  ["polygon", "Polygon", Hexagon],
                  ["quad", "4-Pt Quad", Layers],
                ] as const
              ).map(([mode, lbl, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setEditTool(mode);
                    setPolygonDraft([]);
                  }}
                  className={`py-2 px-1.5 text-[10px] font-montserrat flex flex-col items-center gap-1 border cursor-pointer ${
                    editTool === mode
                      ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                      : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{lbl}</span>
                </button>
              ))}
            </div>

            {editTool === "wand" && (
              <div>
                <div className="flex justify-between text-[10px] text-[#585858] mb-1">
                  <span>Smart Wand Tolerance</span>
                  <span>{wandTolerance}</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={75}
                  value={wandTolerance}
                  onChange={(e) => setWandTolerance(Number(e.target.value))}
                  className="w-full accent-[#5A1D2F]"
                />
              </div>
            )}

            {(editTool === "brush" || editTool === "eraser") && (
              <div>
                <div className="flex justify-between text-[10px] text-[#585858] mb-1">
                  <span>Brush Radius</span>
                  <span>{brushRadius}px</span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={48}
                  value={brushRadius}
                  onChange={(e) => setBrushRadius(Number(e.target.value))}
                  className="w-full accent-[#5A1D2F]"
                />
              </div>
            )}

            {editTool === "polygon" && polygonDraft.length > 0 && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={completePolygonSelection}
                  disabled={polygonDraft.length < 3}
                  className="flex-1 bg-[#5A1D2F] text-white py-1.5 text-[10px] font-montserrat uppercase border border-[#DEB92D] cursor-pointer"
                >
                  Apply Polygon ({polygonDraft.length} pts)
                </button>
                <button
                  type="button"
                  onClick={() => setPolygonDraft([])}
                  className="px-2.5 py-1.5 text-[10px] border border-[#E3DED7]"
                >
                  Clear
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => handleMorphActiveMask("dilate")}
                className="py-1.5 text-[10px] font-montserrat border border-[#E3DED7] bg-white hover:border-[#DEB92D] cursor-pointer"
              >
                Expand +
              </button>
              <button
                type="button"
                onClick={() => handleMorphActiveMask("erode")}
                className="py-1.5 text-[10px] font-montserrat border border-[#E3DED7] bg-white hover:border-[#DEB92D] cursor-pointer"
              >
                Shrink −
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!activeSurface) return;
                  if (activeSurface.polygon.length >= 3 && maskDimsRef.current.width > 0) {
                    masksRef.current.set(
                      activeSurface.id,
                      rasterizePolygonMask(
                        activeSurface.polygon,
                        maskDimsRef.current.width,
                        maskDimsRef.current.height
                      )
                    );
                  } else {
                    masksRef.current.delete(activeSurface.id);
                  }
                  void executeRenderPipeline(project.surfaces);
                }}
                className="py-1.5 text-[10px] font-montserrat border border-[#E3DED7] bg-white hover:border-[#DEB92D] cursor-pointer"
              >
                Reset Mask
              </button>
            </div>
          </div>

          {/* 5. Commercial CTAs */}
          <div className="pt-3 border-t border-[#E3DED7] space-y-2">
            <button
              type="button"
              onClick={() => {
                setEnquiryType("quotation");
                setEnquiryModalOpen(true);
              }}
              className="w-full bg-[#5A1D2F] hover:bg-[#35121E] text-white py-2.5 text-[11px] font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer"
            >
              Enquire About Stone
            </button>
            <button
              type="button"
              onClick={() => {
                setEnquiryType("private-viewing");
                setEnquiryModalOpen(true);
              }}
              className="w-full bg-white hover:bg-[#F8F5F0] text-[#35121E] py-2 text-[11px] font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D]/70 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-[#5A1D2F]" />
              <span>Book Private Viewing</span>
            </button>
          </div>
        </aside>

        {/* CENTER PHOTOGRAPHY-FIRST VISUALIZATION CANVAS */}
        <main className="flex-1 bg-[#140A0E] relative flex flex-col items-center justify-center overflow-hidden p-2 sm:p-4 min-h-[420px]">
          {segmentationBanner && (
            <div className="mb-2 bg-[#35121E]/95 text-white border border-[#DEB92D]/60 px-3.5 py-2 text-[11px] font-poppins flex items-center justify-between gap-3 max-w-2xl w-full z-20">
              <span>{segmentationBanner}</span>
              <button
                type="button"
                onClick={() => setSegmentationBanner(null)}
                className="text-[#DEB92D] shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {renderError && (
            <div className="mb-2 bg-rose-900/90 text-white border border-rose-400 px-3.5 py-2 text-xs flex items-center gap-2 z-20">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{renderError}</span>
            </div>
          )}

          <div className="relative flex-1 w-full flex items-center justify-center overflow-auto">
            {compareMode ? (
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
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerLeave={handleCanvasPointerUp}
                  className={`max-h-[65vh] lg:max-h-[73vh] w-auto max-w-full block border border-[#DEB92D]/40 shadow-2xl ${
                    editTool === "wand" || editTool === "polygon"
                      ? "cursor-crosshair"
                      : editTool === "brush" || editTool === "eraser"
                      ? "cursor-cell"
                      : "cursor-pointer"
                  }`}
                />

                {/* Polygon Draft Points Overlay */}
                {editTool === "polygon" && polygonDraft.length > 0 && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <polygon
                      points={polygonDraft.map((p) => `${p.x * 100},${p.y * 100}`).join(" ")}
                      fill="rgba(222,185,45,0.28)"
                      stroke="#DEB92D"
                      strokeWidth="0.6"
                    />
                  </svg>
                )}

                {/* 4-Point Perspective Quad Calibration Handles */}
                {editTool === "quad" && activeSurface && (
                  <div className="absolute inset-0">
                    {activeSurface.quad.map((pt, qIdx) => (
                      <button
                        key={qIdx}
                        type="button"
                        aria-label={`Perspective Corner ${qIdx + 1}`}
                        onPointerDown={() => setDraggingQuadIdx(qIdx)}
                        onPointerMove={(ev) => {
                          if (draggingQuadIdx !== qIdx) return;
                          const box = ev.currentTarget.parentElement?.getBoundingClientRect();
                          if (!box) return;
                          const nx = Math.max(0, Math.min(1, (ev.clientX - box.left) / box.width));
                          const ny = Math.max(0, Math.min(1, (ev.clientY - box.top) / box.height));
                          commitSurfaces(
                            (prev) =>
                              prev.map((s) => {
                                if (s.id !== activeSurface.id) return s;
                                const nextQuad: PerspectiveQuad = [...s.quad] as PerspectiveQuad;
                                nextQuad[qIdx] = { x: nx, y: ny };
                                return { ...s, quad: nextQuad };
                              }),
                            false
                          );
                        }}
                        onPointerUp={() => setDraggingQuadIdx(null)}
                        className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#35121E] border-2 border-[#DEB92D] text-[#DEB92D] text-[9px] font-bold flex items-center justify-center shadow cursor-move"
                        style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
                      >
                        {qIdx + 1}
                      </button>
                    ))}
                  </div>
                )}

                {/* Subtle Interactive Surface Hotspots in Select Mode */}
                {editTool === "select" &&
                  project.surfaces.map((s) => {
                    const cx = (s.quad[0].x + s.quad[2].x) / 2;
                    const cy = (s.quad[0].y + s.quad[2].y) / 2;
                    const isSelected = s.id === activeSurface?.id;
                    return (
                      <button
                        key={`hs-${s.id}`}
                        type="button"
                        onClick={() => setActiveSurfaceId(s.id)}
                        className={`hidden sm:inline-flex items-center gap-1.5 -translate-x-1/2 -translate-y-1/2 absolute px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-wider border backdrop-blur-sm transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#35121E]/90 text-[#DEB92D] border-[#DEB92D] shadow-lg"
                            : "bg-black/55 text-white/90 border-white/30 hover:border-[#DEB92D]"
                        }`}
                        style={{ left: `${cx * 100}%`, top: `${cy * 100}%` }}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? "bg-[#DEB92D]" : "bg-white"
                          }`}
                        />
                        <span>{s.label}</span>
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

          {/* Floating Canvas Zoom & Fullscreen Controls */}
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
        </main>
      </div>

      {/* BOTTOM MATERIAL EDITING TOOLBAR */}
      <footer className="bg-white border-t border-[#E3DED7] px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 overflow-x-auto scrollbar-hide shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="lg:hidden px-3 py-1.5 text-[11px] font-montserrat uppercase font-semibold bg-[#5A1D2F] text-white border border-[#DEB92D] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Menu className="w-3.5 h-3.5 text-[#DEB92D]" />
            <span>Stones &amp; Surfaces</span>
          </button>

          <button
            type="button"
            onClick={() => setLayoutModalOpen(true)}
            disabled={!activeSurface}
            className="px-3 py-1.5 text-[11px] font-montserrat uppercase font-semibold bg-[#F8F5F0] hover:border-[#DEB92D] border border-[#E3DED7] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#5A1D2F]" />
            <span>Layout: {activeSurface?.layout.pattern || "Full"}</span>
          </button>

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
            className="px-3 py-1.5 text-[11px] font-montserrat uppercase bg-[#F8F5F0] hover:border-[#DEB92D] border border-[#E3DED7] inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-[#5A1D2F]" />
            <span>Rotate ({activeSurface?.layout.rotationDeg || 0}°)</span>
          </button>

          <div className="inline-flex items-center border border-[#E3DED7] bg-[#F8F5F0] shrink-0">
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
              aria-label="Decrease stone scale"
              className="px-2 py-1.5 hover:bg-white cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[10px] font-montserrat uppercase">
              Scale {activeSurface?.layout.scale.toFixed(1) || "1.0"}×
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
              aria-label="Increase stone scale"
              className="px-2 py-1.5 hover:bg-white cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setBookmatchModalOpen(true)}
            className={`px-3 py-1.5 text-[11px] font-montserrat uppercase font-semibold border inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeSurface?.bookmatch.enabled
                ? "bg-[#35121E] text-[#DEB92D] border-[#DEB92D]"
                : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Bookmatch {activeSurface?.bookmatch.enabled ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={() => setFinishModalOpen(true)}
            className="px-3 py-1.5 text-[11px] font-montserrat uppercase bg-[#F8F5F0] hover:border-[#DEB92D] border border-[#E3DED7] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Sun className="w-3.5 h-3.5 text-[#5A1D2F]" />
            <span>
              {activeSurface?.finish.finish || "Polished"} ({activeSurface?.finish.brightness || 0})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            className="px-3 py-1.5 text-[11px] font-montserrat uppercase font-semibold bg-[#DEB92D]/25 hover:bg-[#DEB92D]/40 text-[#35121E] border border-[#DEB92D] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#5A1D2F]" />
            <span>AI Tools</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            activeSurface &&
            commitSurfaces((prev) =>
              prev.map((s) =>
                s.id === activeSurface.id
                  ? {
                      ...s,
                      layout: createDefaultLayoutConfig(activeStone),
                      finish: createDefaultFinishConfig(activeStone),
                      bookmatch: createDefaultBookmatchConfig(activeStone),
                    }
                  : s
              )
            )
          }
          className="px-3 py-1.5 text-[11px] font-montserrat text-[#585858] hover:text-[#5A1D2F] inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </footer>

      {/* QUICK SPACE LIBRARY PICKER MODAL */}
      {spacePickerOpen && (
        <div
          className="fixed inset-0 z-[93] bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose Architectural Space"
        >
          <div data-lenis-prevent className="bg-[#F8F5F0] border border-[#DEB92D] max-w-4xl w-full max-h-[85dvh] flex flex-col overflow-hidden">
            <div className="bg-[#35121E] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <h3 className="font-marcellus text-lg">Choose Space from Architectural Library</h3>
              <button type="button" onClick={() => setSpacePickerOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div data-lenis-prevent className="p-4 flex-1 min-h-0 overflow-y-auto overscroll-contain grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
        onClose={() => setUploadModalOpen(false)}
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
        onSelectStone={handleApplyStoneToActiveSurface}
        onToggleFavorite={(slug) => setFavoriteSlugs(toggleFavoriteStoneSlug(slug))}
        onSaveCustomStone={(asset) => setCustomStones(saveCustomStone(asset))}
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
                    ? { ...s, layout: createDefaultLayoutConfig(activeStone) }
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
        onSaveEstimate={(est) => setProject((p) => ({ ...p, estimate: est }))}
        onRequestQuotation={(est) => {
          setProject((p) => ({ ...p, estimate: est }));
          setEstimateModalOpen(false);
          setEnquiryType("quotation");
          setEnquiryModalOpen(true);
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
        onClose={() => setEnquiryModalOpen(false)}
      />

      <AssistantToolsDrawer
        isOpen={assistantOpen}
        application={activeSurface?.application || project.application}
        currentStoneName={activeStone?.name}
        onApplyStone={(slug) => handleApplyStoneToActiveSurface(slug)}
        onOpenBookmatch={() => setBookmatchModalOpen(true)}
        onEnquireStone={(slug) => {
          handleApplyStoneToActiveSurface(slug);
          setEnquiryType("stone-specialist");
          setEnquiryModalOpen(true);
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
            stoneName:
              findCatalogStoneBySlug(s.stoneSlug)?.name || "Customer Material",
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
          } else {
            triggerDownload(renderedDataUrl, `${project.id}-visualization.jpg`);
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
        onSaveSnapshot={(label) => {
          setProject((prev) => ({
            ...prev,
            versions: [
              {
                id: `ver-${Date.now()}`,
                label,
                createdAt: new Date().toISOString(),
                surfaces: prev.surfaces,
                thumbnailDataUrl: renderedDataUrl,
              },
              ...prev.versions,
            ],
          }));
        }}
        onRestoreVersion={(vid) => {
          const found = project.versions.find((v) => v.id === vid);
          if (found) {
            commitSurfaces(() => found.surfaces);
          }
        }}
        onClose={() => setExportModalMode(null)}
      />
    </div>
  );
}
