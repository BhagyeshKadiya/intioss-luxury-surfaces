"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import { StoneProduct } from "@/lib/types";
import { extractPureSlabCanvas } from "@/lib/visualizer/cv/bookmatch";
import {
  X,
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Pipette,
  Move,
  Copy,
  Check,
  Pin,
  Trash2,
  Lightbulb,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface SlabInspectorModalProps {
  product: StoneProduct;
  isOpen: boolean;
  onClose: () => void;
  initialBacklightOn?: boolean;
}

interface SampledColor {
  r: number;
  g: number;
  b: number;
  hex: string;
  rgb: string;
  hsl: string;
  cmyk: string;
  px: number;
  py: number;
}

interface PinnedSwatch extends SampledColor {
  id: string;
}

type SourceMode = "pure" | "full";
type SampleKernel = 1 | 5;
type TouchMode = "pick" | "pan";

const MIN_ZOOM = 1;
const MAX_ZOOM = 8;
const ZOOM_PRESETS = [1, 2, 4, 6];
const MAX_PINNED = 8;
const DRAG_THRESHOLD_PX = 4;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHsl(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = ((gn - bn) / delta) % 6;
        break;
      case gn:
        h = (bn - rn) / delta + 2;
        break;
      default:
        h = (rn - gn) / delta + 4;
        break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return `hsl(${Math.round(h)}°, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function rgbToCmyk(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1 - 1e-6) {
    return "0% 0% 0% 100%";
  }
  const c = (1 - rn - k) / (1 - k);
  const m = (1 - gn - k) / (1 - k);
  const y = (1 - bn - k) / (1 - k);
  return `${Math.round(c * 100)}% ${Math.round(m * 100)}% ${Math.round(y * 100)}% ${Math.round(k * 100)}%`;
}

function buildSample(r: number, g: number, b: number, px: number, py: number): SampledColor {
  const rr = clamp(Math.round(r), 0, 255);
  const gg = clamp(Math.round(g), 0, 255);
  const bb = clamp(Math.round(b), 0, 255);
  return {
    r: rr,
    g: gg,
    b: bb,
    hex: rgbToHex(rr, gg, bb),
    rgb: `rgb(${rr}, ${gg}, ${bb})`,
    hsl: rgbToHsl(rr, gg, bb),
    cmyk: rgbToCmyk(rr, gg, bb),
    px,
    py,
  };
}

function isLightColor(r: number, g: number, b: number): boolean {
  return 0.299 * r + 0.587 * g + 0.114 * b > 155;
}

export function SlabInspectorModal({
  product,
  isOpen,
  onClose,
  initialBacklightOn = false,
}: SlabInspectorModalProps) {
  const [mounted, setMounted] = useState(false);
  const [sourceMode, setSourceMode] = useState<SourceMode>("pure");
  const [backlightOn, setBacklightOn] = useState(Boolean(initialBacklightOn));
  const [sampleKernel, setSampleKernel] = useState<SampleKernel>(1);
  const [touchMode, setTouchMode] = useState<TouchMode>("pick");

  const hasBacklightSlab = Boolean(
    product.backlight?.enabled && product.backlight.onImages?.[product.primaryImage]
  );
  const activeSlabSrc =
    hasBacklightSlab && backlightOn
      ? product.backlight!.onImages[product.primaryImage]
      : product.primaryImage;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeColor, setActiveColor] = useState<SampledColor | null>(null);
  const [pinned, setPinned] = useState<PinnedSwatch[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [loupe, setLoupe] = useState<{
    visible: boolean;
    screenX: number;
    screenY: number;
    px: number;
    py: number;
    hex: string;
  }>({
    visible: false,
    screenX: 0,
    screenY: 0,
    px: 0,
    py: 0,
    hex: "#000000",
  });

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageDataRef = useRef<ImageData | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);
  const savedScrollYRef = useRef<number>(0);

  // Pointer drag / pinch state
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    pointerType: string;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originPanX: 0,
    originPanY: 0,
    pointerType: "mouse",
  });

  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
  }>({
    active: false,
    startDist: 0,
    startZoom: 1,
  });

  useEffect(() => {
    setMounted(true);
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const flashCopied = useCallback((key: string) => {
    setCopiedKey(key);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1500);
  }, []);

  const copyText = useCallback(
    async (text: string, key: string) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        }
        flashCopied(key);
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    },
    [flashCopied]
  );

  // Sample RGB at pixel (px, py) from cached ImageData
  const sampleAtPixel = useCallback(
    (px: number, py: number, kernelOverride?: SampleKernel): SampledColor | null => {
      const dataObj = imageDataRef.current;
      if (!dataObj) return null;
      const { data, width, height } = dataObj;
      const k = kernelOverride ?? sampleKernel;
      const half = Math.floor(k / 2);

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;

      for (let dy = -half; dy <= half; dy++) {
        const y = clamp(py + dy, 0, height - 1);
        for (let dx = -half; dx <= half; dx++) {
          const x = clamp(px + dx, 0, width - 1);
          const idx = (y * width + x) * 4;
          rSum += data[idx];
          gSum += data[idx + 1];
          bSum += data[idx + 2];
          count++;
        }
      }

      if (count === 0) return null;
      return buildSample(rSum / count, gSum / count, bSum / count, px, py);
    },
    [sampleKernel]
  );

  // Draw the active backing canvas onto the visible display canvas
  const renderSourceToCanvas = useCallback(
    (img: HTMLImageElement, mode: SourceMode) => {
      let backing: HTMLCanvasElement;
      if (mode === "pure") {
        backing = extractPureSlabCanvas(img);
      } else {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth || img.width || 1;
        c.height = img.naturalHeight || img.height || 1;
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, c.width, c.height);
        }
        backing = c;
      }

      sourceCanvasRef.current = backing;
      setNaturalDims({ w: backing.width, h: backing.height });

      const bctx = backing.getContext("2d", { willReadFrequently: true });
      if (bctx) {
        try {
          imageDataRef.current = bctx.getImageData(0, 0, backing.width, backing.height);
        } catch {
          imageDataRef.current = null;
        }
      }

      const display = displayCanvasRef.current;
      if (display) {
        display.width = backing.width;
        display.height = backing.height;
        const dctx = display.getContext("2d");
        if (dctx) {
          dctx.clearRect(0, 0, display.width, display.height);
          dctx.drawImage(backing, 0, 0);
        }
      }

      // Initialize active color sample from center of slab
      const cx = Math.floor(backing.width / 2);
      const cy = Math.floor(backing.height / 2);
      const centerSample = sampleAtPixel(cx, cy);
      if (centerSample) {
        setActiveColor(centerSample);
      }
    },
    [sampleAtPixel]
  );

  // Lock body scroll & pause Lenis while modal is open
  useEffect(() => {
    if (!isOpen) return;
    prevFocusedRef.current = document.activeElement as HTMLElement | null;
    savedScrollYRef.current = window.scrollY || document.documentElement.scrollTop || 0;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("lightbox-active");
    document.body.classList.add("mobile-sheet-open");
    const lenis = (
      window as unknown as {
        __lenis?: {
          stop?: () => void;
          start?: () => void;
          scrollTo?: (v: number, o: { immediate: boolean }) => void;
        };
      }
    ).__lenis;
    lenis?.stop?.();

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 60);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = originalOverflow;
      document.body.classList.remove("lightbox-active");
      document.body.classList.remove("mobile-sheet-open");
      lenis?.start?.();
      const restoreY = savedScrollYRef.current;
      const prevEl = prevFocusedRef.current;
      window.requestAnimationFrame(() => {
        lenis?.scrollTo?.(restoreY, { immediate: true });
        window.scrollTo(0, restoreY);
        prevEl?.focus?.();
      });
    };
  }, [isOpen]);

  // Sync backlight mode when modal opens
  useEffect(() => {
    if (isOpen) setBacklightOn(Boolean(initialBacklightOn));
  }, [isOpen, initialBacklightOn]);

  // Reset transient state and load primary image when opened or backlight changes
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setTouchMode("pick");
    setLoupe((prev) => ({ ...prev, visible: false }));

    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      // Wait a frame to guarantee displayCanvasRef is attached in portal
      window.requestAnimationFrame(() => {
        if (cancelled) return;
        renderSourceToCanvas(img, sourceMode);
        setLoading(false);
      });
    };
    img.onerror = () => {
      if (cancelled) return;
      setLoadError("Unable to load the full-resolution slab photograph.");
      setLoading(false);
    };
    img.src = activeSlabSrc;

    return () => {
      cancelled = true;
    };
    // Intentionally omit sourceMode so switching mode reuses imgRef without refetching
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeSlabSrc]);

  // Re-render when toggling Pure Stone / Full Photo once image is loaded
  useEffect(() => {
    if (!isOpen || !imgRef.current || loading) return;
    renderSourceToCanvas(imgRef.current, sourceMode);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setLoupe((prev) => ({ ...prev, visible: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceMode]);

  // Re-sample active pixel when sample kernel changes (1×1 vs 5×5)
  useEffect(() => {
    if (!activeColor) return;
    const updated = sampleAtPixel(activeColor.px, activeColor.py, sampleKernel);
    if (updated) setActiveColor(updated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampleKernel]);

  // Draw floating magnifier loupe when visible
  useEffect(() => {
    if (!loupe.visible || !sourceCanvasRef.current || !loupeCanvasRef.current) return;
    const lCanvas = loupeCanvasRef.current;
    const lctx = lCanvas.getContext("2d");
    if (!lctx) return;

    const grid = 11; // 11×11 pixel neighborhood
    const half = Math.floor(grid / 2);
    const size = lCanvas.width;
    const cell = size / grid;
    const src = sourceCanvasRef.current;

    lctx.clearRect(0, 0, size, size);
    lctx.fillStyle = "#1A1715";
    lctx.fillRect(0, 0, size, size);
    lctx.imageSmoothingEnabled = false;
    lctx.drawImage(
      src,
      loupe.px - half,
      loupe.py - half,
      grid,
      grid,
      0,
      0,
      size,
      size
    );

    // Subtle pixel grid
    lctx.strokeStyle = "rgba(255,255,255,0.12)";
    lctx.lineWidth = 0.75;
    for (let i = 1; i < grid; i++) {
      const p = i * cell;
      lctx.beginPath();
      lctx.moveTo(p, 0);
      lctx.lineTo(p, size);
      lctx.stroke();
      lctx.beginPath();
      lctx.moveTo(0, p);
      lctx.lineTo(size, p);
      lctx.stroke();
    }

    // Center crosshair highlight
    const centerPos = half * cell;
    lctx.strokeStyle = "#DDB62B";
    lctx.lineWidth = 1.75;
    lctx.strokeRect(centerPos, centerPos, cell, cell);
  }, [loupe]);

  const handleClose = useCallback(() => {
    setLoupe((prev) => ({ ...prev, visible: false }));
    onClose();
  }, [onClose]);

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const applyZoom = useCallback(
    (nextZoomRaw: number, focalClientX?: number, focalClientY?: number) => {
      const nextZoom = clamp(nextZoomRaw, MIN_ZOOM, MAX_ZOOM);
      if (nextZoom <= 1.001) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }

      if (
        focalClientX !== undefined &&
        focalClientY !== undefined &&
        stageRef.current
      ) {
        const stageRect = stageRef.current.getBoundingClientRect();
        const fx = focalClientX - (stageRect.left + stageRect.width / 2);
        const fy = focalClientY - (stageRect.top + stageRect.height / 2);
        setZoom((prevZoom) => {
          const ratio = nextZoom / prevZoom;
          setPan((prevPan) => ({
            x: fx - (fx - prevPan.x) * ratio,
            y: fy - (fy - prevPan.y) * ratio,
          }));
          return nextZoom;
        });
      } else {
        setZoom(nextZoom);
      }
    },
    []
  );

  // Keyboard shortcuts & focus trap
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        applyZoom(zoom * 1.25);
        return;
      }
      if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        applyZoom(zoom / 1.25);
        return;
      }
      if (e.key === "0") {
        e.preventDefault();
        handleResetView();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, zoom, applyZoom, handleClose, handleResetView]);

  const pinColor = useCallback((sample: SampledColor | null) => {
    if (!sample) return;
    setPinned((prev) => {
      const next: PinnedSwatch = {
        ...sample,
        id: `${sample.hex}-${sample.px}-${sample.py}-${Date.now()}`,
      };
      // Deduplicate identical HEX at top so palette stays useful
      const filtered = prev.filter((item) => item.hex !== sample.hex);
      return [next, ...filtered].slice(0, MAX_PINNED);
    });
  }, []);

  // Convert screen pointer coordinates into exact source pixel + sample
  const clientToSample = useCallback(
    (clientX: number, clientY: number): SampledColor | null => {
      const canvas = displayCanvasRef.current;
      const src = sourceCanvasRef.current;
      if (!canvas || !src) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const u = (clientX - rect.left) / rect.width;
      const v = (clientY - rect.top) / rect.height;
      if (u < 0 || u > 1 || v < 0 || v > 1) return null;
      const px = clamp(Math.floor(u * src.width), 0, src.width - 1);
      const py = clamp(Math.floor(v * src.height), 0, src.height - 1);
      return sampleAtPixel(px, py);
    },
    [sampleAtPixel]
  );

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    applyZoom(zoom * factor, e.clientX, e.clientY);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: pan.x,
      originPanY: pan.y,
      pointerType: e.pointerType,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);

    // On touch pick mode, immediately sample under finger
    if (e.pointerType !== "mouse" && touchMode === "pick") {
      const sample = clientToSample(e.clientX, e.clientY);
      if (sample) setActiveColor(sample);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const isMouse = e.pointerType === "mouse";

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        dragRef.current.moved = true;
      }

      const shouldPan = isMouse ? zoom > 1 : touchMode === "pan" || zoom > 1;
      if (shouldPan && dragRef.current.moved && (isMouse || touchMode === "pan")) {
        setPan({
          x: dragRef.current.originPanX + dx,
          y: dragRef.current.originPanY + dy,
        });
        setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }
    }

    const sample = clientToSample(e.clientX, e.clientY);
    if (sample) {
      setActiveColor(sample);
      if (isMouse) {
        setLoupe({
          visible: true,
          screenX: e.clientX,
          screenY: e.clientY,
          px: sample.px,
          py: sample.py,
          hex: sample.hex,
        });
      }
    } else if (loupe.visible) {
      setLoupe((prev) => ({ ...prev, visible: false }));
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasDragging = dragRef.current.active;
    const moved = dragRef.current.moved;
    const pointerType = dragRef.current.pointerType;
    dragRef.current.active = false;
    dragRef.current.moved = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    if (!wasDragging) return;

    // A crisp click/tap (<= 4px move) pins the sampled swatch
    if (!moved && (pointerType === "mouse" || touchMode === "pick")) {
      const sample = clientToSample(e.clientX, e.clientY);
      if (sample) {
        setActiveColor(sample);
        pinColor(sample);
      }
    }
  };

  const handleCanvasPointerLeave = () => {
    dragRef.current.active = false;
    setLoupe((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  };

  // Two-finger pinch-to-zoom on touch screens
  const handleStageTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current = {
        active: true,
        startDist: Math.hypot(dx, dy),
        startZoom: zoom,
      };
      dragRef.current.active = false;
      dragRef.current.moved = true;
    }
  };

  const handleStageTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (pinchRef.current.active && e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchRef.current.startDist > 0) {
        const nextZoom = pinchRef.current.startZoom * (dist / pinchRef.current.startDist);
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        applyZoom(nextZoom, midX, midY);
      }
    }
  };

  const handleStageTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchRef.current.active = false;
    }
  };

  const zoomPercent = Math.round(zoom * 100);
  const loupeOffsetX =
    typeof window !== "undefined" && loupe.screenX + 130 > window.innerWidth
      ? loupe.screenX - 116
      : loupe.screenX + 22;
  const loupeOffsetY =
    typeof window !== "undefined" && loupe.screenY - 125 < 0
      ? loupe.screenY + 26
      : loupe.screenY - 118;

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Full-screen slab inspector for ${product.name}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 h-screen-dvh z-[999999] bg-[#141210] text-ivory flex flex-col overflow-hidden select-none"
          style={{
            paddingTop: "env(safe-area-inset-top, 0px)",
            paddingBottom: "env(safe-area-inset-bottom, 0px)",
          }}
        >
          {/* TOP TOOLBAR */}
          <div data-inspector-toolbar className="shrink-0 bg-maroon-deep border-b border-gold/40 px-2.5 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 z-20">
            <div className="flex items-center gap-2 min-w-0">
              <button
                ref={closeBtnRef}
                type="button"
                onClick={handleClose}
                aria-label="Close slab inspector"
                className="min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 bg-maroon hover:bg-[#5E1A24] text-ivory border border-gold/50 rounded-xs text-[11px] font-montserrat uppercase tracking-wider font-semibold transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4 text-gold shrink-0" />
                <span className="hidden sm:inline">Back</span>
              </button>
              <div className="min-w-0">
                <span className="block text-[9px] sm:text-[10px] font-montserrat uppercase tracking-[0.18em] text-gold leading-tight truncate">
                  Slab Inspector · Color Picker
                </span>
                <h2 className="font-marcellus text-sm sm:text-base text-ivory truncate leading-tight">
                  {product.name}
                </h2>
              </div>
            </div>

            {/* Source Mode, Backlight & Sample Kernel Toggles */}
            <div className="flex items-center gap-1.5 sm:gap-2 order-3 lg:order-2 w-full lg:w-auto justify-between lg:justify-center overflow-x-auto scrollbar-hide">
              {hasBacklightSlab && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={backlightOn}
                  data-inspector-backlight-toggle
                  onClick={() => setBacklightOn((prev) => !prev)}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs border text-[10px] font-montserrat uppercase tracking-wider font-semibold transition-colors cursor-pointer shrink-0 ${
                    backlightOn
                      ? "bg-gold text-maroon-deep border-gold"
                      : "bg-black/25 text-ivory/90 border-gold/40 hover:border-gold"
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{backlightOn ? "Light ON" : "Light OFF"}</span>
                </button>
              )}
              <div
                className="inline-flex rounded-xs border border-gold/40 overflow-hidden shrink-0"
                role="group"
                aria-label="Slab photograph mode"
              >
                <button
                  type="button"
                  data-inspector-source="pure"
                  onClick={() => setSourceMode("pure")}
                  aria-pressed={sourceMode === "pure"}
                  className={`min-h-[36px] px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-wider font-semibold transition-colors cursor-pointer ${
                    sourceMode === "pure"
                      ? "bg-gold text-maroon-deep"
                      : "bg-black/25 text-ivory/85 hover:text-gold"
                  }`}
                >
                  Pure Stone
                </button>
                <button
                  type="button"
                  data-inspector-source="full"
                  onClick={() => setSourceMode("full")}
                  aria-pressed={sourceMode === "full"}
                  className={`min-h-[36px] px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-wider font-semibold transition-colors cursor-pointer border-l border-gold/40 ${
                    sourceMode === "full"
                      ? "bg-gold text-maroon-deep"
                      : "bg-black/25 text-ivory/85 hover:text-gold"
                  }`}
                >
                  Full Photo
                </button>
              </div>

              <div
                className="inline-flex rounded-xs border border-gold/40 overflow-hidden shrink-0"
                role="group"
                aria-label="Color sample size"
              >
                <button
                  type="button"
                  onClick={() => setSampleKernel(1)}
                  aria-pressed={sampleKernel === 1}
                  title="Sample exact single pixel"
                  className={`min-h-[36px] px-2 py-1 text-[10px] font-montserrat uppercase tracking-wider font-semibold transition-colors cursor-pointer ${
                    sampleKernel === 1
                      ? "bg-ivory text-maroon-deep"
                      : "bg-black/25 text-ivory/85 hover:text-gold"
                  }`}
                >
                  1×1
                </button>
                <button
                  type="button"
                  onClick={() => setSampleKernel(5)}
                  aria-pressed={sampleKernel === 5}
                  title="Average 5×5 pixel neighborhood"
                  className={`min-h-[36px] px-2 py-1 text-[10px] font-montserrat uppercase tracking-wider font-semibold transition-colors cursor-pointer border-l border-gold/40 ${
                    sampleKernel === 5
                      ? "bg-ivory text-maroon-deep"
                      : "bg-black/25 text-ivory/85 hover:text-gold"
                  }`}
                >
                  5×5 Avg
                </button>
              </div>

              {/* Mobile Touch Mode Toggle (Pick Color vs Pan) */}
              <div
                className="inline-flex lg:hidden rounded-xs border border-gold/40 overflow-hidden shrink-0"
                role="group"
                aria-label="Touch interaction mode"
              >
                <button
                  type="button"
                  onClick={() => setTouchMode("pick")}
                  aria-pressed={touchMode === "pick"}
                  className={`min-h-[36px] inline-flex items-center gap-1 px-2 py-1 text-[10px] font-montserrat uppercase tracking-wider font-semibold cursor-pointer ${
                    touchMode === "pick"
                      ? "bg-gold text-maroon-deep"
                      : "bg-black/25 text-ivory/85"
                  }`}
                >
                  <Pipette className="w-3 h-3" />
                  <span>Pick</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTouchMode("pan")}
                  aria-pressed={touchMode === "pan"}
                  className={`min-h-[36px] inline-flex items-center gap-1 px-2 py-1 text-[10px] font-montserrat uppercase tracking-wider font-semibold cursor-pointer border-l border-gold/40 ${
                    touchMode === "pan"
                      ? "bg-gold text-maroon-deep"
                      : "bg-black/25 text-ivory/85"
                  }`}
                >
                  <Move className="w-3 h-3" />
                  <span>Pan</span>
                </button>
              </div>
            </div>

            {/* Zoom Controls & Close */}
            <div className="flex items-center gap-1 sm:gap-1.5 order-2 lg:order-3 shrink-0">
              <button
                type="button"
                aria-label="Zoom out"
                disabled={zoom <= MIN_ZOOM + 0.01}
                onClick={() => applyZoom(zoom / 1.25)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xs bg-black/25 hover:bg-black/45 disabled:opacity-35 border border-gold/40 text-ivory cursor-pointer"
                title="Zoom Out (-)"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <span
                data-inspector-zoom
                className="min-w-[46px] text-center font-montserrat text-[11px] font-semibold tabular-nums text-gold"
              >
                {zoomPercent}%
              </span>

              <button
                type="button"
                aria-label="Zoom in"
                disabled={zoom >= MAX_ZOOM - 0.01}
                onClick={() => applyZoom(zoom * 1.25)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xs bg-black/25 hover:bg-black/45 disabled:opacity-35 border border-gold/40 text-ivory cursor-pointer"
                title="Zoom In (+)"
              >
                <ZoomIn className="w-4 h-4 text-gold" />
              </button>

              <div className="hidden lg:flex items-center gap-1 ml-1">
                {ZOOM_PRESETS.map((preset) => {
                  const active = Math.abs(zoom - preset) < 0.08;
                  return (
                    <button
                      key={preset}
                      type="button"
                      data-inspector-zoom-preset={preset}
                      onClick={() => applyZoom(preset)}
                      className={`min-h-[32px] px-2 rounded-xs text-[10px] font-montserrat font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-gold text-maroon-deep border-gold"
                          : "bg-black/25 text-ivory/85 border-gold/30 hover:border-gold"
                      }`}
                    >
                      {preset}×
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                data-inspector-reset
                onClick={handleResetView}
                aria-label="Reset zoom and position"
                title="Reset View (0)"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xs bg-black/25 hover:bg-black/45 border border-gold/40 text-ivory cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close"
                title="Close (Esc)"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center gap-1 px-2.5 rounded-xs bg-black/35 hover:bg-black/55 border border-gold/50 text-ivory hover:text-gold text-[11px] font-montserrat uppercase tracking-wider font-semibold cursor-pointer ml-0.5"
              >
                <X className="w-4 h-4 text-gold" />
                <span className="hidden md:inline">Close</span>
              </button>
            </div>
          </div>

          {/* MAIN WORKSPACE: CANVAS STAGE + COLOR PICKER PANEL */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* INTERACTIVE CANVAS STAGE (neutral dark charcoal background for accurate color perception) */}
            <div
              ref={stageRef}
              data-lenis-prevent="true"
              onWheel={handleStageWheel}
              onTouchStart={handleStageTouchStart}
              onTouchMove={handleStageTouchMove}
              onTouchEnd={handleStageTouchEnd}
              className="relative flex-1 min-h-[240px] lg:min-h-0 bg-[#1A1715] overflow-hidden flex items-center justify-center p-2 sm:p-4 touch-none"
            >
              {loading && (
                <div className="flex flex-col items-center gap-3 text-ivory/80 font-montserrat text-xs uppercase tracking-[0.18em]">
                  <div className="w-8 h-8 rounded-full border-2 border-gold/30 border-t-gold animate-spin" />
                  <span>Loading full-resolution slab...</span>
                </div>
              )}

              {loadError && !loading && (
                <div className="max-w-sm text-center p-6 border border-gold/40 bg-maroon-deep/60 rounded-xs">
                  <p className="font-montserrat text-sm text-ivory mb-3">{loadError}</p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2 bg-gold text-maroon-deep font-montserrat text-xs uppercase tracking-wider font-semibold rounded-xs cursor-pointer"
                  >
                    Return to Product
                  </button>
                </div>
              )}

              <canvas
                ref={displayCanvasRef}
                data-inspector-canvas
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerLeave}
                onPointerLeave={handleCanvasPointerLeave}
                className={`max-w-full max-h-full w-auto h-auto shadow-2xl border border-white/10 transition-opacity duration-200 ${
                  loading || loadError ? "opacity-0 pointer-events-none absolute" : "opacity-100"
                } ${
                  touchMode === "pan"
                    ? "cursor-grab active:cursor-grabbing"
                    : "cursor-crosshair"
                }`}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transformOrigin: "center center",
                  willChange: "transform",
                }}
              />

              {/* Subtle helper hint overlay */}
              {!loading && !loadError && (
                <div className="hidden sm:flex absolute bottom-3 left-3 items-center gap-2 bg-black/70 border border-gold/30 px-2.5 py-1 rounded-xs text-[10px] font-montserrat text-ivory/85 tracking-wide pointer-events-none">
                  <Pipette className="w-3 h-3 text-gold shrink-0" />
                  <span>
                    Hover to inspect · Click to pin swatch · Scroll to zoom · Drag to pan when zoomed
                  </span>
                </div>
              )}

              {!loading && !loadError && naturalDims.w > 0 && (
                <div className="hidden md:block absolute top-3 left-3 bg-black/65 border border-white/15 px-2 py-0.5 rounded-xs text-[10px] font-montserrat text-stone-300 tabular-nums pointer-events-none">
                  {naturalDims.w} × {naturalDims.h} px · {sourceMode === "pure" ? "Pure Stone" : "Full Photo"}
                </div>
              )}
            </div>

            {/* COLOR PICKER SIDEBAR (Desktop) / BOTTOM PANEL (Mobile) */}
            <aside
              data-inspector-color-panel
              data-lenis-prevent="true"
              tabIndex={0}
              aria-label="Sampled color codes and palette"
              onWheel={(e) => e.stopPropagation()}
              className="shrink-0 w-full lg:w-80 xl:w-[340px] max-h-[44dvh] lg:max-h-none bg-[#1B1215] border-t lg:border-t-0 lg:border-l border-gold/35 overflow-y-auto overscroll-contain luxury-scrollbar flex flex-col justify-between p-3 sm:p-4 gap-3 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold"
            >
              <div className="space-y-3">
                {/* Large Live Color Swatch */}
                <div className="flex items-stretch gap-3">
                  <div
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-xs border border-gold/50 shadow-inner shrink-0 flex items-end justify-end p-1.5 transition-colors duration-75"
                    style={{
                      backgroundColor: activeColor?.hex || "#3A332E",
                    }}
                  >
                    {activeColor && (
                      <span
                        className={`text-[9px] font-montserrat font-semibold tracking-wider ${
                          isLightColor(activeColor.r, activeColor.g, activeColor.b)
                            ? "text-stone-900"
                            : "text-ivory"
                        }`}
                      >
                        {sampleKernel}×{sampleKernel}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="block text-[10px] font-montserrat uppercase tracking-[0.16em] text-gold font-semibold">
                        Live Sample
                      </span>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span
                          data-inspector-hex
                          className="font-montserrat text-xl sm:text-2xl font-semibold tracking-tight text-ivory tabular-nums"
                        >
                          {activeColor?.hex || "#------"}
                        </span>
                        <button
                          type="button"
                          disabled={!activeColor}
                          onClick={() => activeColor && copyText(activeColor.hex, "hex-hero")}
                          aria-label="Copy HEX color code"
                          className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-xs bg-maroon-deep hover:bg-maroon border border-gold/40 text-gold disabled:opacity-40 cursor-pointer shrink-0"
                          title="Copy HEX"
                        >
                          {copiedKey === "hex-hero" ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-[10px] font-montserrat text-stone-300 tabular-nums">
                        {activeColor ? `px (${activeColor.px}, ${activeColor.py})` : "Move cursor over slab"}
                      </span>
                      <button
                        type="button"
                        disabled={!activeColor}
                        onClick={() => pinColor(activeColor)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-xs bg-gold hover:bg-gold-light text-maroon-deep text-[10px] font-montserrat uppercase tracking-wider font-semibold disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        <Pin className="w-3 h-3" aria-hidden="true" />
                        <span>Pin Tone</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Color Code Rows */}
                <div className="space-y-1.5 border-t border-white/10 pt-2.5">
                  {[
                    {
                      label: "HEX",
                      value: activeColor?.hex || "—",
                      key: "hex",
                      attr: { "data-inspector-hex-row": "true" },
                    },
                    {
                      label: "RGB",
                      value: activeColor?.rgb || "—",
                      key: "rgb",
                      attr: { "data-inspector-rgb": "true" },
                    },
                    {
                      label: "HSL",
                      value: activeColor?.hsl || "—",
                      key: "hsl",
                      attr: { "data-inspector-hsl": "true" },
                    },
                    {
                      label: "CMYK",
                      value: activeColor?.cmyk || "—",
                      key: "cmyk",
                      attr: { "data-inspector-cmyk": "true" },
                    },
                  ].map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-black/30 border border-white/10 rounded-xs"
                    >
                      <span className="text-[10px] font-montserrat uppercase tracking-[0.16em] text-gold font-semibold w-10 shrink-0">
                        {row.label}
                      </span>
                      <span
                        {...row.attr}
                        className="font-montserrat text-[11px] sm:text-xs text-ivory tabular-nums truncate flex-1"
                      >
                        {row.value}
                      </span>
                      <button
                        type="button"
                        disabled={!activeColor}
                        onClick={() => activeColor && copyText(row.value, row.key)}
                        aria-label={`Copy ${row.label} value`}
                        className="min-w-[28px] min-h-[28px] inline-flex items-center justify-center rounded-xs hover:bg-white/10 text-ivory/80 hover:text-gold disabled:opacity-40 cursor-pointer shrink-0"
                        title={`Copy ${row.label}`}
                      >
                        {copiedKey === row.key ? (
                          <Check className="w-3.5 h-3.5 text-gold" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>

                {/* Pinned Palette */}
                <div className="border-t border-white/10 pt-2.5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-montserrat uppercase tracking-[0.16em] text-gold font-semibold">
                      Pinned Palette ({pinned.length}/{MAX_PINNED})
                    </span>
                    {pinned.length > 0 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              pinned.map((s) => s.hex).join(", "),
                              "all-hex"
                            )
                          }
                          className="text-[10px] font-montserrat uppercase tracking-wider text-ivory/90 hover:text-gold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedKey === "all-hex" ? (
                            <>
                              <Check className="w-3 h-3 text-gold" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy All HEX</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPinned([])}
                          aria-label="Clear pinned palette"
                          className="text-[10px] font-montserrat text-stone-400 hover:text-ivory inline-flex items-center cursor-pointer"
                          title="Clear Palette"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {pinned.length === 0 ? (
                    <p className="text-[11px] font-jost text-stone-300 leading-relaxed">
                      Click or tap anywhere on the slab to pin stone tones here for comparing paint, timber, or metal pairings.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      {pinned.map((swatch) => (
                        <div
                          key={swatch.id}
                          data-pinned-swatch
                          className="flex items-center gap-1.5 p-1.5 bg-black/35 border border-white/10 rounded-xs group"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveColor(swatch);
                              copyText(swatch.hex, swatch.id);
                            }}
                            aria-label={`Copy pinned color ${swatch.hex}`}
                            className="w-7 h-7 rounded-xs border border-gold/40 shrink-0 cursor-pointer"
                            style={{ backgroundColor: swatch.hex }}
                            title={`Click to copy ${swatch.hex}`}
                          />
                          <button
                            type="button"
                            onClick={() => copyText(swatch.hex, swatch.id)}
                            className="text-[10px] font-montserrat text-ivory tabular-nums truncate flex-1 text-left cursor-pointer hover:text-gold"
                          >
                            {copiedKey === swatch.id ? "Copied" : swatch.hex}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPinned((prev) =>
                                prev.filter((item) => item.id !== swatch.id)
                              )
                            }
                            aria-label={`Remove ${swatch.hex}`}
                            className="text-stone-400 hover:text-ivory p-0.5 cursor-pointer shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Calm factual accuracy notice */}
              <p className="text-[10px] leading-relaxed font-jost text-stone-300 border-t border-white/10 pt-2.5">
                Screen colours are indicative and can vary by lighting and display. Confirm final tone against the physical slab.
              </p>
            </aside>
          </div>

          {/* FLOATING MAGNIFIER LOUPE (pointer hover on desktop only) */}
          {loupe.visible && (
            <div
              className="hidden sm:flex fixed pointer-events-none z-[1000000] flex-col items-center gap-1"
              style={{
                left: `${loupeOffsetX}px`,
                top: `${loupeOffsetY}px`,
              }}
            >
              <div
                className="w-[92px] h-[92px] rounded-full overflow-hidden shadow-2xl bg-[#1A1715]"
                style={{
                  border: `3px solid ${loupe.hex}`,
                  boxShadow: "0 0 0 1px rgba(221,182,43,0.85), 0 12px 28px rgba(0,0,0,0.65)",
                }}
              >
                <canvas
                  ref={loupeCanvasRef}
                  width={88}
                  height={88}
                  className="w-full h-full block"
                />
              </div>
              <span className="px-2 py-0.5 rounded-xs bg-black/90 border border-gold/60 text-ivory font-montserrat text-[10px] font-semibold tracking-wider tabular-nums shadow-lg">
                {loupe.hex}
              </span>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
