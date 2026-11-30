"use client";

import React, { useState } from "react";
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
  MessageSquare,
  Mail,
  Trash2,
  History,
  FileText,
  Image as ImageIcon,
} from "lucide-react";
import { ProjectVersion } from "@/lib/visualizer/types";

export function ShareDesignModal({
  isOpen,
  projectId,
  projectName,
  spaceImageUrl,
  renderedImageUrl,
  primaryStoneSlug,
  surfacesSummary,
  onClose,
}: {
  isOpen: boolean;
  projectId: string;
  projectName: string;
  spaceImageUrl: string;
  renderedImageUrl: string;
  primaryStoneSlug: string | null;
  surfacesSummary: Array<{
    label: string;
    stoneName: string;
    stoneSlug: string;
    finish: string;
    layout: string;
  }>;
  onClose: () => void;
}) {
  const [expiresHours, setExpiresHours] = useState<string>("168");
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [creating, setCreating] = useState(false);
  const [revokedMsg, setRevokedMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const createLink = async () => {
    setCreating(true);
    setRevokedMsg(null);
    try {
      const res = await fetch("/api/visualizer/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          projectName,
          spaceImageUrl,
          renderedImageUrl,
          primaryStoneSlug,
          surfacesSummary,
          expiresInHours: expiresHours === "never" ? null : Number(expiresHours),
        }),
      });
      const data = await res.json();
      if (data.success && data.sharePath) {
        const origin = typeof window !== "undefined" ? window.location.origin : "https://intioss.com";
        setShareUrl(`${origin}${data.sharePath}`);
        setShareToken(data.token);
      }
    } finally {
      setCreating(false);
    }
  };

  const revokeLink = async () => {
    if (!shareToken) return;
    await fetch(`/api/visualizer/share/${shareToken}`, { method: "DELETE" });
    setShareUrl(null);
    setShareToken(null);
    setRevokedMsg("Share link has been revoked and is no longer accessible.");
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[94] bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Visualization Design"
    >
      <div className="bg-[#F8F5F0] border border-[#DEB92D]/60 w-full max-w-lg max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-[#35121E] text-white px-5 py-4 flex items-center justify-between border-b border-[#DEB92D]/40 shrink-0">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#DEB92D]" />
            <h2 className="font-marcellus text-lg">Share Visualization</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close Share" className="text-white/80 hover:text-[#DEB92D] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4 text-xs">
          <p className="font-poppins text-[#585858]">
            Private visualizations are excluded from search engines (`noindex`) and accessible only via signed share tokens that you can revoke anytime.
          </p>

          <div>
            <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
              Link Expiration
            </label>
            <select
              value={expiresHours}
              onChange={(e) => setExpiresHours(e.target.value)}
              className="w-full bg-white border border-[#E3DED7] px-3 py-2"
            >
              <option value="24">24 Hours</option>
              <option value="168">7 Days</option>
              <option value="720">30 Days</option>
              <option value="never">No Expiration (Until Revoked)</option>
            </select>
          </div>

          {!shareUrl ? (
            <button
              type="button"
              onClick={() => void createLink()}
              disabled={creating}
              className="w-full bg-[#5A1D2F] hover:bg-[#35121E] text-white py-3 font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer"
            >
              {creating ? "Generating Secure Token..." : "Generate Secure Share Link"}
            </button>
          ) : (
            <div className="bg-white border border-[#DEB92D] p-4 space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="flex-1 border border-[#E3DED7] px-2.5 py-1.5 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(shareUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="px-3 py-1.5 bg-[#35121E] text-[#DEB92D] border border-[#DEB92D] cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Review my INTIOSS stone visualization (${projectName}): ${shareUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3 bg-emerald-700 text-white text-center font-montserrat uppercase text-[11px] flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={`mailto:?subject=${encodeURIComponent(
                    `INTIOSS Visualization: ${projectName}`
                  )}&body=${encodeURIComponent(shareUrl)}`}
                  className="py-2 px-3 border border-[#E3DED7] text-[#252525] text-center font-montserrat uppercase text-[11px] flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => void revokeLink()}
                className="w-full py-2 border border-rose-300 text-rose-700 hover:bg-rose-50 font-montserrat text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Revoke This Share Link</span>
              </button>
            </div>
          )}

          {revokedMsg && (
            <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 p-3">
              {revokedMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function ExportVersionsModal({
  isOpen,
  mode,
  versions,
  onDownloadModified,
  onDownloadOriginal,
  onDownloadBeforeAfter,
  onDownloadBookmatch,
  onDownloadPdf,
  onSaveSnapshot,
  onRestoreVersion,
  onClose,
}: {
  isOpen: boolean;
  mode: "export" | "versions";
  versions: ProjectVersion[];
  onDownloadModified: (highRes: boolean) => void;
  onDownloadOriginal: () => void;
  onDownloadBeforeAfter: () => void;
  onDownloadBookmatch: () => void;
  onDownloadPdf: () => void;
  onSaveSnapshot: (label: string) => void;
  onRestoreVersion: (versionId: string) => void;
  onClose: () => void;
}) {
  const [versionLabel, setVersionLabel] = useState("");
  if (!isOpen) return null;

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[94] bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "export" ? "Download and Export Visualization" : "Project Version History"}
    >
      <div className="bg-[#F8F5F0] border border-[#DEB92D]/60 w-full max-w-lg max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-[#35121E] text-white px-5 py-4 flex items-center justify-between border-b border-[#DEB92D]/40 shrink-0">
          <div className="flex items-center gap-2">
            {mode === "export" ? (
              <Download className="w-4 h-4 text-[#DEB92D]" />
            ) : (
              <History className="w-4 h-4 text-[#DEB92D]" />
            )}
            <h2 className="font-marcellus text-lg">
              {mode === "export" ? "Download & Export Suite" : "Design Version History"}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="text-white/80 hover:text-[#DEB92D] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3 text-xs">
          {mode === "export" ? (
            <>
              <button
                type="button"
                onClick={onDownloadPdf}
                className="w-full flex items-center justify-between p-3.5 bg-[#5A1D2F] text-white border border-[#DEB92D] font-montserrat uppercase tracking-wider font-semibold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#DEB92D]" />
                  <span>Project Specification PDF (Full Dossier)</span>
                </span>
                <Download className="w-4 h-4 text-[#DEB92D]" />
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onDownloadModified(false)}
                  className="p-3 bg-white border border-[#E3DED7] hover:border-[#DEB92D] text-left cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4 text-[#5A1D2F] mb-1" />
                  <div className="font-montserrat font-semibold text-[#252525]">Standard Render</div>
                  <div className="text-[10px] text-[#585858]">Web-optimized JPEG</div>
                </button>
                <button
                  type="button"
                  onClick={() => onDownloadModified(true)}
                  className="p-3 bg-white border border-[#E3DED7] hover:border-[#DEB92D] text-left cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4 text-[#5A1D2F] mb-1" />
                  <div className="font-montserrat font-semibold text-[#252525]">Source-Scale PNG</div>
                  <div className="text-[10px] text-[#585858]">Original resolution match</div>
                </button>
                <button
                  type="button"
                  onClick={onDownloadBeforeAfter}
                  className="p-3 bg-white border border-[#E3DED7] hover:border-[#DEB92D] text-left cursor-pointer"
                >
                  <div className="font-montserrat font-semibold text-[#252525]">Before &amp; After Composite</div>
                  <div className="text-[10px] text-[#585858]">Side-by-side comparison</div>
                </button>
                <button
                  type="button"
                  onClick={onDownloadBookmatch}
                  className="p-3 bg-white border border-[#E3DED7] hover:border-[#DEB92D] text-left cursor-pointer"
                >
                  <div className="font-montserrat font-semibold text-[#252525]">Bookmatch Composition</div>
                  <div className="text-[10px] text-[#585858]">Mirrored slab sheet</div>
                </button>
              </div>

              <button
                type="button"
                onClick={onDownloadOriginal}
                className="w-full py-2 border border-[#E3DED7] bg-white text-[#585858] hover:text-[#252525] font-montserrat text-[11px] cursor-pointer"
              >
                Download Clean Original Space Photo
              </button>
            </>
          ) : (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveSnapshot(versionLabel || `Design Snapshot ${versions.length + 1}`);
                  setVersionLabel("");
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={versionLabel}
                  onChange={(e) => setVersionLabel(e.target.value)}
                  placeholder="Version name (e.g. Option B — Bookmatched Wall)"
                  className="flex-1 bg-white border border-[#E3DED7] px-3 py-2"
                />
                <button
                  type="submit"
                  className="bg-[#5A1D2F] text-white px-4 py-2 font-montserrat uppercase text-[11px] border border-[#DEB92D] cursor-pointer"
                >
                  Save Version
                </button>
              </form>

              <div className="max-h-64 overflow-y-auto space-y-2">
                {versions.length === 0 ? (
                  <p className="text-center text-[#585858] py-6">No manual snapshots saved yet.</p>
                ) : (
                  versions.map((v) => (
                    <div key={v.id} className="bg-white border border-[#E3DED7] p-3 flex items-center justify-between gap-2">
                      <div>
                        <strong className="font-marcellus text-sm text-[#252525] block">{v.label}</strong>
                        <span className="text-[10px] text-[#585858]">
                          {new Date(v.createdAt).toLocaleString()} · {v.surfaces.length} surfaces
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreVersion(v.id);
                          onClose();
                        }}
                        className="px-3 py-1.5 bg-[#35121E] text-[#DEB92D] border border-[#DEB92D] text-[10px] font-montserrat uppercase cursor-pointer"
                      >
                        Restore
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
