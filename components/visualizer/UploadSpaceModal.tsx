"use client";

import React, { useState, useRef, useEffect } from "react";
import QRCode from "qrcode";
import {
  Upload,
  Camera,
  QrCode,
  RotateCw,
  Crop,
  X,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Shield,
  Loader2,
} from "lucide-react";

interface UploadSpaceModalProps {
  isOpen: boolean;
  initialTab?: "upload" | "qr";
  projectId?: string;
  onClose: () => void;
  onConfirmSpace: (payload: {
    imageDataUrl: string;
    fileName: string;
    source: "upload" | "camera" | "qr";
  }) => void;
}

export function UploadSpaceModal({
  isOpen,
  initialTab = "upload",
  projectId,
  onClose,
  onConfirmSpace,
}: UploadSpaceModalProps) {
  const [tab, setTab] = useState<"upload" | "qr">(initialTab);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("custom-space.jpg");
  const [rotationDeg, setRotationDeg] = useState(0);
  const [cropPreset, setCropPreset] = useState<"original" | "16:9" | "4:3">("original");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  // QR Mobile session state
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrExpiresAt, setQrExpiresAt] = useState<string | null>(null);
  const [qrStatus, setQrStatus] = useState<"idle" | "pending" | "uploaded" | "expired" | "cancelled">("idle");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Poll active QR session
  useEffect(() => {
    if (!isOpen || tab !== "qr" || !qrToken || qrStatus !== "pending") return;

    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/visualizer/qr/session/${qrToken}`);
        if (!res.ok) return;
        const data = await res.json();
        const s = data.session;
        if (!s) return;
        if (s.status === "uploaded" && s.imageDataUrl) {
          setQrStatus("uploaded");
          setPreviewUrl(s.imageDataUrl);
          setFileName(s.fileName || "mobile-capture.jpg");
          onConfirmSpace({
            imageDataUrl: s.imageDataUrl,
            fileName: s.fileName || "mobile-capture.jpg",
            source: "qr",
          });
          onClose();
        } else if (s.status === "expired") {
          setQrStatus("expired");
        } else if (s.status === "cancelled") {
          setQrStatus("cancelled");
        }
      } catch {
        // retry next tick
      }
    }, 2500);

    return () => clearInterval(timer);
  }, [isOpen, tab, qrToken, qrStatus, onConfirmSpace, onClose]);

  const startQrSession = async () => {
    setErrorMsg(null);
    setQrStatus("pending");
    try {
      const res = await fetch("/api/visualizer/qr/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        throw new Error(data.error || "Unable to create QR session");
      }
      setQrToken(data.token);
      setQrExpiresAt(data.expiresAt);
      const origin = typeof window !== "undefined" ? window.location.origin : "https://intioss.com";
      const fullUrl = `${origin}${data.mobilePath}`;
      const qrImg = await QRCode.toDataURL(fullUrl, {
        width: 240,
        margin: 1,
        color: { dark: "#35121E", light: "#F8F5F0" },
      });
      setQrDataUrl(qrImg);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to initialize QR code.");
      setQrStatus("idle");
    }
  };

  useEffect(() => {
    if (isOpen && tab === "qr" && !qrToken) {
      void startQrSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, tab]);

  const cancelQrSession = async () => {
    if (!qrToken) return;
    await fetch(`/api/visualizer/qr/session/${qrToken}`, { method: "DELETE" });
    setQrStatus("cancelled");
    setQrToken(null);
    setQrDataUrl(null);
  };

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setValidating(true);
    setUploadProgress(15);

    const maxBytes = 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMsg("File exceeds 25 MB limit. Please upload a lighter photograph.");
      setValidating(false);
      setUploadProgress(0);
      return;
    }

    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      setErrorMsg("Only JPEG, PNG, and WebP photographs are supported.");
      setValidating(false);
      setUploadProgress(0);
      return;
    }

    try {
      abortRef.current = new AbortController();
      const form = new FormData();
      // Only send the leading header bytes + declared file size to verify signature quickly without hitting serverless payload ceilings
      form.append("file", file.slice(0, 64), file.name);
      form.append("declaredSize", String(file.size));
      setUploadProgress(40);

      const valRes = await fetch("/api/visualizer/uploads/validate", {
        method: "POST",
        body: form,
        signal: abortRef.current.signal,
      });
      const valData = await valRes.json();
      if (!valRes.ok || !valData.valid) {
        throw new Error(valData.error || "Image signature validation failed.");
      }

      setUploadProgress(70);

      // Re-encode via canvas to strip EXIF metadata & normalize orientation cleanly
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (img.width < 320 || img.height < 240) {
          setErrorMsg("Photograph resolution is too low (< 320×240 px). Please upload a clearer space photo.");
          setValidating(false);
          setUploadProgress(0);
          URL.revokeObjectURL(objectUrl);
          return;
        }
        const maxDim = 1800;
        const scale = Math.max(img.width, img.height) > maxDim ? maxDim / Math.max(img.width, img.height) : 1;
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        const ctx = c.getContext("2d");
        ctx?.drawImage(img, 0, 0, c.width, c.height);
        const strippedUrl = c.toDataURL("image/jpeg", 0.9);
        URL.revokeObjectURL(objectUrl);

        setPreviewUrl(strippedUrl);
        setFileName(file.name);
        setRotationDeg(0);
        setCropPreset("original");
        setUploadProgress(100);
        setValidating(false);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        setErrorMsg("Unable to decode image file. It may be corrupted.");
        setValidating(false);
        setUploadProgress(0);
      };
      img.src = objectUrl;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
      setValidating(false);
      setUploadProgress(0);
    }
  };

  const applyTransformAndConfirm = () => {
    if (!previewUrl) return;
    if (rotationDeg === 0 && cropPreset === "original") {
      onConfirmSpace({ imageDataUrl: previewUrl, fileName, source: "upload" });
      onClose();
      return;
    }

    const img = new Image();
    img.onload = () => {
      const rotRad = (rotationDeg * Math.PI) / 180;
      const swapped = rotationDeg % 180 !== 0;
      const baseW = swapped ? img.height : img.width;
      const baseH = swapped ? img.width : img.height;

      const rotCanvas = document.createElement("canvas");
      rotCanvas.width = baseW;
      rotCanvas.height = baseH;
      const rctx = rotCanvas.getContext("2d");
      if (rctx) {
        rctx.translate(baseW / 2, baseH / 2);
        rctx.rotate(rotRad);
        rctx.drawImage(img, -img.width / 2, -img.height / 2);
      }

      if (cropPreset === "original") {
        onConfirmSpace({
          imageDataUrl: rotCanvas.toDataURL("image/jpeg", 0.9),
          fileName,
          source: "upload",
        });
        onClose();
        return;
      }

      const targetRatio = cropPreset === "16:9" ? 16 / 9 : 4 / 3;
      let cw = baseW;
      let ch = Math.round(cw / targetRatio);
      if (ch > baseH) {
        ch = baseH;
        cw = Math.round(ch * targetRatio);
      }
      const sx = Math.round((baseW - cw) / 2);
      const sy = Math.round((baseH - ch) / 2);

      const out = document.createElement("canvas");
      out.width = cw;
      out.height = ch;
      out.getContext("2d")?.drawImage(rotCanvas, sx, sy, cw, ch, 0, 0, cw, ch);
      onConfirmSpace({
        imageDataUrl: out.toDataURL("image/jpeg", 0.9),
        fileName,
        source: "upload",
      });
      onClose();
    };
    img.src = previewUrl;
  };

  if (!isOpen) return null;

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[92] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Upload Your Architectural Space"
    >
      <div className="bg-[#F8F5F0] border border-[#DEB92D]/60 w-full max-w-3xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#35121E] text-white px-5 py-4 flex items-center justify-between border-b border-[#DEB92D]/40 shrink-0">
          <div>
            <span className="text-[10px] font-montserrat uppercase tracking-[0.22em] text-[#DEB92D] block">
              INTIOSS AI Visualizer Studio
            </span>
            <h2 className="font-marcellus text-lg sm:text-xl">
              Upload Your Architectural Space
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="p-1.5 text-white/80 hover:text-[#DEB92D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex border-b border-[#E3DED7] bg-white shrink-0">
          <button
            type="button"
            onClick={() => setTab("upload")}
            className={`flex-1 py-3 px-4 text-xs font-montserrat uppercase tracking-wider font-semibold flex items-center justify-center gap-2 border-b-2 cursor-pointer ${
              tab === "upload"
                ? "border-[#5A1D2F] text-[#5A1D2F] bg-[#F8F5F0]/60"
                : "border-transparent text-[#585858]"
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Upload / Camera</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("qr")}
            className={`flex-1 py-3 px-4 text-xs font-montserrat uppercase tracking-wider font-semibold flex items-center justify-center gap-2 border-b-2 cursor-pointer ${
              tab === "qr"
                ? "border-[#5A1D2F] text-[#5A1D2F] bg-[#F8F5F0]/60"
                : "border-transparent text-[#585858]"
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Scan QR (Mobile Upload)</span>
          </button>
        </div>

        <div
          data-lenis-prevent
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5"
        >
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-300 text-rose-900 px-4 py-3 text-xs font-poppins flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {tab === "upload" && (
            <>
              {!previewUrl ? (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) void handleFile(f);
                  }}
                  className="border-2 border-dashed border-[#DEB92D]/70 bg-white p-8 sm:p-10 text-center space-y-4"
                >
                  <Upload className="w-10 h-10 text-[#5A1D2F] mx-auto" />
                  <div>
                    <p className="font-marcellus text-lg text-[#252525]">
                      Drag &amp; drop a room or exterior photograph
                    </p>
                    <p className="font-poppins text-xs text-[#585858] mt-1">
                      JPEG, PNG, or WebP · Up to 25 MB · Location EXIF automatically stripped
                    </p>
                  </div>

                  {validating && (
                    <div className="max-w-xs mx-auto space-y-1.5">
                      <div className="h-1.5 w-full bg-[#E3DED7] overflow-hidden">
                        <div
                          className="h-full bg-[#5A1D2F] transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          abortRef.current?.abort();
                          setValidating(false);
                          setUploadProgress(0);
                        }}
                        className="text-[11px] font-montserrat text-[#585858] underline"
                      >
                        Cancel Upload
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-[#5A1D2F] hover:bg-[#35121E] text-white px-5 py-2.5 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer"
                    >
                      Browse Local Files
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="bg-white hover:bg-[#F8F5F0] text-[#35121E] px-5 py-2.5 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#E3DED7] hover:border-[#DEB92D] inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#5A1D2F]" />
                      <span>Use Camera</span>
                    </button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFile(f);
                    }}
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFile(f);
                    }}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative bg-[#140A0E] border border-[#E3DED7] flex items-center justify-center max-h-[260px] sm:max-h-[290px] overflow-hidden p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Uploaded room preview"
                      className="max-h-[240px] sm:max-h-[270px] w-auto object-contain transition-transform"
                      style={{ transform: `rotate(${rotationDeg}deg)` }}
                    />
                  </div>

                  {/* Crop & Rotate Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E3DED7] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-montserrat border border-[#E3DED7] hover:border-[#DEB92D] cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5 text-[#5A1D2F]" />
                        <span>Rotate 90° ({rotationDeg}°)</span>
                      </button>

                      <div className="inline-flex items-center gap-1 border border-[#E3DED7] px-2 py-1">
                        <Crop className="w-3.5 h-3.5 text-[#585858] mr-1" />
                        {(["original", "16:9", "4:3"] as const).map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setCropPreset(preset)}
                            className={`px-2 py-0.5 text-[11px] font-montserrat uppercase cursor-pointer ${
                              cropPreset === preset
                                ? "bg-[#5A1D2F] text-white"
                                : "text-[#585858]"
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setPreviewUrl(null);
                        setUploadProgress(0);
                      }}
                      className="text-xs font-montserrat text-[#5A1D2F] underline cursor-pointer"
                    >
                      Replace Photograph
                    </button>
                  </div>
                </div>
              )}

              {/* Photography Guidance & Privacy */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E3DED7] text-xs font-poppins text-[#585858]">
                <div className="bg-white border border-[#E3DED7] p-3.5">
                  <span className="font-montserrat text-[10px] uppercase tracking-wider text-[#5A1D2F] font-semibold block mb-1.5">
                    Photography Guidance
                  </span>
                  <ul className="space-y-1 text-[11px]">
                    <li>• Use a clear architectural photograph</li>
                    <li>• Ensure target floors, walls, or counters are unobstructed</li>
                    <li>• Avoid heavy motion blur and shoot in balanced lighting</li>
                  </ul>
                </div>
                <div className="bg-white border border-[#E3DED7] p-3.5 flex items-start gap-2.5">
                  <Shield className="w-4 h-4 text-[#5A1D2F] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-montserrat text-[10px] uppercase tracking-wider text-[#5A1D2F] font-semibold block mb-1">
                      Image Privacy &amp; EXIF Stripping
                    </span>
                    <p className="text-[11px] leading-relaxed">
                      Personal space uploads remain private to your session and are never published to search engines or public training datasets.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === "qr" && (
            <div className="bg-white border border-[#E3DED7] p-6 text-center space-y-4">
              {qrDataUrl ? (
                <>
                  <div className="inline-block p-3 bg-[#F8F5F0] border border-[#DEB92D]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt="Scan QR to upload photograph from phone"
                      className="w-48 h-48 mx-auto"
                    />
                  </div>
                  <div>
                    <p className="font-marcellus text-lg text-[#252525]">
                      Scan with your mobile camera to upload directly
                    </p>
                    <p className="font-poppins text-xs text-[#585858] mt-1">
                      Single-use signed token{" "}
                      {qrExpiresAt
                        ? `· Valid until ${new Date(qrExpiresAt).toLocaleTimeString()}`
                        : ""}
                    </p>
                    <p className="text-[11px] font-mono text-[#5A1D2F] mt-2 break-all">
                      {typeof window !== "undefined"
                        ? `${window.location.origin}/ai-visualizer/upload/mobile/${qrToken}`
                        : `/ai-visualizer/upload/mobile/${qrToken}`}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-montserrat text-[#585858]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#DEB92D]" />
                      <span>Status: {qrStatus.toUpperCase()}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void startQrSession()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-montserrat border border-[#E3DED7] hover:border-[#DEB92D] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Regenerate QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void cancelQrSession()}
                      className="px-3 py-1.5 text-xs font-montserrat text-rose-700 border border-rose-200 hover:bg-rose-50 cursor-pointer"
                    >
                      Cancel Session
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-8 space-y-3">
                  <QrCode className="w-10 h-10 text-[#5A1D2F] mx-auto" />
                  <p className="font-poppins text-xs text-[#585858]">
                    Session {qrStatus === "cancelled" ? "cancelled" : "inactive"}.
                  </p>
                  <button
                    type="button"
                    onClick={() => void startQrSession()}
                    className="bg-[#5A1D2F] text-white px-5 py-2.5 text-xs font-montserrat uppercase tracking-wider border border-[#DEB92D] cursor-pointer"
                  >
                    Generate New QR Session
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {tab === "upload" && previewUrl && (
          <div className="bg-white border-t border-[#E3DED7] px-4 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0">
            <span className="text-[11px] font-poppins text-[#585858] truncate">
              Ready: {fileName}
            </span>
            <button
              type="button"
              onClick={applyTransformAndConfirm}
              className="bg-[#5A1D2F] hover:bg-[#35121E] text-white px-5 py-2.5 text-xs font-montserrat uppercase tracking-[0.16em] font-semibold border border-[#DEB92D] inline-flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#DEB92D]" />
              <span>Proceed to Surface Detection</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
