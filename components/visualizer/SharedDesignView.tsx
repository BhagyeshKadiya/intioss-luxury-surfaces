"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, Sparkles, Calendar, Trash2, ArrowRight, CheckCircle2 } from "lucide-react";
import { BeforeAfterSlider } from "@/components/visualizer/BeforeAfterSlider";
import { ShareLinkRecord } from "@/lib/visualizer/types";
import { findCatalogStoneBySlug } from "@/lib/visualizer/catalogBridge";
import { EnquiryModal } from "@/components/visualizer/EnquiryModal";

export function SharedDesignView({ token }: { token: string }) {
  const [loading, setLoading] = useState(true);
  const [share, setShare] = useState<ShareLinkRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revoked, setRevoked] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/visualizer/share/${token}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok || !data.success) {
          setError(data.error || "Shared visualization unavailable.");
        } else {
          setShare(data.share);
        }
      } catch {
        if (active) setError("Could not load shared visualization.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const handleRevoke = async () => {
    const res = await fetch(`/api/visualizer/share/${token}`, { method: "DELETE" });
    if (res.ok) {
      setRevoked(true);
      setShare(null);
      setError("This share link has been revoked.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F5F0] pt-32 flex items-center justify-center">
        <span className="font-montserrat text-xs uppercase tracking-widest text-[#5A1D2F]">
          Loading Shared Concept...
        </span>
      </div>
    );
  }

  if (error || !share) {
    return (
      <div className="min-h-screen bg-[#F8F5F0] text-[#252525] pt-32 px-4">
        <div className="max-w-lg mx-auto bg-white border border-[#E3DED7] p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#5A1D2F] mx-auto" />
          <h1 className="font-marcellus text-2xl text-[#252525]">
            {revoked ? "Share Link Revoked" : "Shared Concept Unavailable"}
          </h1>
          <p className="text-sm text-[#585858]">{error}</p>
          <Link
            href="/ai-visualizer/studio/new"
            className="inline-flex items-center gap-2 px-6 py-3 text-xs font-montserrat uppercase tracking-widest font-semibold bg-[#541B2A] text-white"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#DEB92D]" />
            Launch AI Visualizer Studio
          </Link>
        </div>
      </div>
    );
  }

  const primaryStone = findCatalogStoneBySlug(share.primaryStoneSlug);

  return (
    <div className="min-h-screen bg-[#F8F5F0] text-[#252525] pt-24 sm:pt-28 pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E3DED7] pb-6">
          <div>
            <span className="font-montserrat text-[11px] uppercase tracking-[0.26em] text-[#5A1D2F] font-semibold block">
              INTIOSS Shared Visualization Concept
            </span>
            <h1 className="font-marcellus text-3xl sm:text-4xl text-[#252525] mt-1">
              {share.projectName}
            </h1>
            <p className="text-xs text-[#585858] mt-1">
              Created {new Date(share.createdAt).toLocaleString()} · Concept Render
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setEnquiryOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-montserrat uppercase tracking-widest font-semibold bg-[#541B2A] hover:bg-[#35121E] text-white cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-[#DEB92D]" />
              Request Quotation / Viewing
            </button>
            <button
              type="button"
              onClick={handleRevoke}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-montserrat uppercase tracking-wider border border-[#E3DED7] bg-white hover:border-[#8B2020] hover:text-[#8B2020] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Revoke Link
            </button>
          </div>
        </div>

        {/* Before/After Interactive Render */}
        <div className="bg-white border border-[#E3DED7] p-4 sm:p-6">
          <BeforeAfterSlider
            originalUrl={share.spaceImageUrl}
            modifiedUrl={share.renderedImageUrl}
            originalLabel="Original Space"
            modifiedLabel={primaryStone ? primaryStone.name : "Visualized Stone"}
          />
        </div>

        {/* Applied Stone & Surface Specifications */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E3DED7] p-6 space-y-4">
            <h2 className="font-marcellus text-xl text-[#252525]">
              Visualized Surface Schedule
            </h2>
            {share.surfacesSummary.length === 0 ? (
              <p className="text-sm text-[#585858]">No surface schedule metadata attached.</p>
            ) : (
              <ul className="divide-y divide-[#F0EBE4]">
                {share.surfacesSummary.map((item, idx) => (
                  <li key={idx} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium text-[#252525] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#5A1D2F]" />
                        {item.label}
                      </p>
                      <p className="text-xs text-[#585858]">
                        {item.finish} Finish · {item.layout}
                      </p>
                    </div>
                    <Link
                      href={`/products/${item.stoneSlug}`}
                      className="text-xs font-montserrat uppercase tracking-wider text-[#5A1D2F] hover:text-[#DEB92D] shrink-0"
                    >
                      {item.stoneName} →
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {primaryStone && (
            <div className="bg-white border border-[#E3DED7] p-6 flex flex-col justify-between gap-4">
              <div className="flex gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={primaryStone.primaryImage}
                  alt={primaryStone.name}
                  className="w-24 h-24 object-cover border border-[#E3DED7] shrink-0"
                />
                <div>
                  <span className="text-[10px] font-montserrat uppercase tracking-widest text-[#5A1D2F]">
                    Featured Material
                  </span>
                  <h3 className="font-marcellus text-xl text-[#252525]">{primaryStone.name}</h3>
                  <p className="text-xs text-[#585858] mt-1">
                    {primaryStone.specs?.dimensions || "Verified Slab Dimensions"} ·{" "}
                    {primaryStone.thicknesses.join(", ")}
                  </p>
                  <p className="text-xs text-[#585858] mt-1">{primaryStone.subCategory}</p>
                </div>
              </div>
              <Link
                href={`/ai-visualizer/studio/new?stone=${primaryStone.slug}`}
                className="inline-flex items-center justify-center gap-2 py-3 text-xs font-montserrat uppercase tracking-widest font-semibold bg-[#35121E] hover:bg-[#541B2A] text-white"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#DEB92D]" />
                Try {primaryStone.name} in Your Own Space
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>

      <EnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        requestType="quotation"
        selectedStoneName={primaryStone?.name || "INTIOSS Natural Stone"}
        selectedStoneSlug={primaryStone?.slug || null}
        application="Shared Visualization Concept"
        projectId={share.projectId}
        thumbnailDataUrl={share.renderedImageUrl}
      />
    </div>
  );
}
