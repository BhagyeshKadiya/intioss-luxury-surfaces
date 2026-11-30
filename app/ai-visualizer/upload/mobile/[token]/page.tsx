"use client";

import React, { useEffect, useState } from "react";
import { Camera, Upload, CheckCircle2, AlertTriangle } from "lucide-react";
import { IntiossLogo } from "@/components/brand/IntiossLogo";

export default function MobileQrUploadPage({
  params,
}: {
  params: { token: string };
}) {
  const [status, setStatus] = useState<"loading" | "pending" | "uploaded" | "expired" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/visualizer/qr/session/${params.token}`);
        const data = await res.json();
        if (!res.ok || !data.session) {
          setStatus("expired");
          setErrorMsg(data.error || "Session invalid or expired.");
          return;
        }
        setStatus(data.session.status === "uploaded" ? "uploaded" : data.session.status === "pending" ? "pending" : "expired");
      } catch {
        setStatus("error");
        setErrorMsg("Network error connecting to INTIOSS studio.");
      }
    })();
  }, [params.token]);

  const handleMobileFile = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) {
      setErrorMsg("Photo exceeds 25 MB limit.");
      return;
    }
    setUploading(true);
    setErrorMsg(null);

    try {
      // Strip EXIF & normalize resolution before upload
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = async () => {
        const maxD = 1800;
        const sc = Math.max(img.width, img.height) > maxD ? maxD / Math.max(img.width, img.height) : 1;
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * sc);
        c.height = Math.round(img.height * sc);
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL("image/jpeg", 0.9);
        URL.revokeObjectURL(objUrl);

        const res = await fetch(`/api/visualizer/qr/session/${params.token}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageDataUrl: dataUrl,
            fileName: file.name,
            width: c.width,
            height: c.height,
          }),
        });
        const resData = await res.json();
        if (!res.ok || !resData.success) {
          setErrorMsg(resData.error || "Upload failed.");
          setUploading(false);
          return;
        }
        setStatus("uploaded");
        setUploading(false);
      };
      img.src = objUrl;
    } catch {
      setErrorMsg("Could not process mobile photo.");
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F5F0] text-[#252525] pt-24 pb-16 px-4 flex items-center justify-center">
      <div className="bg-white border border-[#DEB92D] max-w-md w-full p-6 text-center space-y-5 shadow-xl">
        <IntiossLogo theme="light" size="sm" asLink={false} className="mx-auto" />
        <span className="text-[10px] font-montserrat uppercase tracking-[0.22em] text-[#5A1D2F] font-semibold block">
          Mobile Space Capture Session
        </span>

        {status === "loading" && <p className="text-xs font-poppins text-[#585858]">Verifying token...</p>}

        {status === "pending" && (
          <>
            <h1 className="font-marcellus text-2xl text-[#35121E]">
              Capture or Select Your Space
            </h1>
            <p className="font-poppins text-xs text-[#585858]">
              Once uploaded, your photo will automatically open in your desktop INTIOSS AI Visualizer session.
            </p>
            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">{errorMsg}</div>
            )}
            <div className="flex flex-col gap-3">
              <label className="bg-[#5A1D2F] text-white py-3.5 px-4 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] flex items-center justify-center gap-2 cursor-pointer">
                <Camera className="w-4 h-4 text-[#DEB92D]" />
                <span>{uploading ? "Uploading..." : "Take Photo Now"}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleMobileFile(f);
                  }}
                />
              </label>

              <label className="bg-[#F8F5F0] text-[#35121E] py-3 px-4 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#E3DED7] flex items-center justify-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4 text-[#5A1D2F]" />
                <span>Choose from Phone Gallery</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleMobileFile(f);
                  }}
                />
              </label>
            </div>
          </>
        )}

        {status === "uploaded" && (
          <div className="space-y-3 py-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
            <h2 className="font-marcellus text-2xl text-[#35121E]">Sent to Desktop Studio</h2>
            <p className="font-poppins text-xs text-[#585858]">
              Your photograph has been securely transferred. You may return to your desktop screen.
            </p>
          </div>
        )}

        {(status === "expired" || status === "error") && (
          <div className="space-y-3 py-4">
            <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
            <h2 className="font-marcellus text-xl text-[#35121E]">Session Unavailable</h2>
            <p className="font-poppins text-xs text-[#585858]">{errorMsg || "Token expired or cancelled."}</p>
          </div>
        )}
      </div>
    </div>
  );
}
