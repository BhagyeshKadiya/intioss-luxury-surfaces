"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Columns, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { getExtendedCatalog, findCatalogStoneBySlug } from "@/lib/visualizer/catalogBridge";
import { loadLocalProjects } from "@/lib/visualizer/clientStorage";
import { BeforeAfterSlider } from "@/components/visualizer/BeforeAfterSlider";
import { CatalogStoneExtended, VisualizerProject } from "@/lib/visualizer/types";

export default function VisualizerComparePage() {
  const catalog = getExtendedCatalog();
  const [projects, setProjects] = useState<VisualizerProject[]>([]);
  const [viewMode, setViewMode] = useState<"projects" | "stones">("stones");
  const [selectedStoneSlugs, setSelectedStoneSlugs] = useState<string[]>([
    catalog[0]?.slug || "patagonia",
    catalog[1]?.slug || "panda-white",
  ]);
  const [selectedProjIds, setSelectedProjIds] = useState<string[]>([]);

  useEffect(() => {
    const loaded = loadLocalProjects();
    setProjects(loaded);
    if (loaded.length >= 2) {
      setSelectedProjIds([loaded[0].id, loaded[1].id]);
    } else if (loaded.length === 1) {
      setSelectedProjIds([loaded[0].id]);
    }
  }, []);

  const toggleStoneSlug = (slug: string) => {
    setSelectedStoneSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.length > 2 ? prev.filter((s) => s !== slug) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), slug];
      }
      return [...prev, slug];
    });
  };

  const toggleProjectId = (id: string) => {
    setSelectedProjIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((p) => p !== id) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const comparedStones = selectedStoneSlugs
    .map((s) => findCatalogStoneBySlug(s))
    .filter((s): s is CatalogStoneExtended => Boolean(s));

  const comparedProjects = selectedProjIds
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is VisualizerProject => Boolean(p));

  return (
    <div className="min-h-screen bg-[#F8F5F0] text-[#252525] pt-24 sm:pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E3DED7] pb-6">
          <div>
            <span className="font-montserrat text-[11px] uppercase tracking-[0.26em] text-[#5A1D2F] font-semibold block">
              Architectural Decision Matrix
            </span>
            <h1 className="font-marcellus text-3xl sm:text-4xl text-[#252525] mt-1">
              Side-by-Side Comparison
            </h1>
            <p className="text-sm text-[#585858] mt-1 max-w-2xl">
              Compare 2 to 4 genuine INTIOSS natural stones or saved visualization concepts side by side with verified dimensional specifications.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setViewMode("stones")}
              className={`px-4 py-2 text-xs font-montserrat uppercase tracking-widest border cursor-pointer ${
                viewMode === "stones"
                  ? "bg-[#541B2A] text-white border-[#541B2A]"
                  : "bg-white text-[#252525] border-[#E3DED7]"
              }`}
            >
              Compare Catalog Stones
            </button>
            <button
              type="button"
              onClick={() => setViewMode("projects")}
              className={`px-4 py-2 text-xs font-montserrat uppercase tracking-widest border cursor-pointer ${
                viewMode === "projects"
                  ? "bg-[#541B2A] text-white border-[#541B2A]"
                  : "bg-white text-[#252525] border-[#E3DED7]"
              }`}
            >
              Compare Saved Renders ({projects.length})
            </button>
          </div>
        </div>

        {viewMode === "stones" ? (
          <>
            {/* Selector Strip */}
            <div className="bg-white border border-[#E3DED7] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-montserrat uppercase tracking-widest text-[#5A1D2F] font-semibold">
                  Select 2 to 4 Stones ({comparedStones.length}/4 active)
                </span>
                <span className="text-[11px] text-[#585858]">
                  Click any stone pill to add or swap
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {catalog.map((s) => {
                  const active = selectedStoneSlugs.includes(s.slug);
                  return (
                    <button
                      key={s.slug}
                      type="button"
                      onClick={() => toggleStoneSlug(s.slug)}
                      className={`px-3 py-1.5 text-[11px] font-montserrat border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#541B2A] text-white border-[#541B2A]"
                          : "bg-[#FAF7F2] text-[#252525] border-[#E3DED7] hover:border-[#DEB92D]"
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Comparison Grid */}
            <div
              className={`grid grid-cols-1 ${
                comparedStones.length === 2
                  ? "md:grid-cols-2"
                  : comparedStones.length === 3
                  ? "md:grid-cols-3"
                  : "md:grid-cols-2 lg:grid-cols-4"
              } gap-5`}
            >
              {comparedStones.map((stone) => (
                <div
                  key={stone.slug}
                  className="bg-white border border-[#E3DED7] flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-56 bg-[#140A0E] overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={stone.primaryImage}
                        alt={stone.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 bg-[#35121E]/90 text-[#DEB92D] px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-widest">
                        {stone.subCategory || stone.category}
                      </span>
                    </div>
                    <div className="p-5 space-y-3">
                      <h2 className="font-marcellus text-2xl text-[#252525]">{stone.name}</h2>
                      <dl className="divide-y divide-[#F0EBE4] text-xs">
                        <div className="py-2 flex justify-between gap-2">
                          <dt className="text-[#585858]">Slab Dimensions</dt>
                          <dd className="font-medium text-right">
                            {stone.specs?.dimensions || "On Request"}
                          </dd>
                        </div>
                        <div className="py-2 flex justify-between gap-2">
                          <dt className="text-[#585858]">Thicknesses</dt>
                          <dd className="font-medium text-right">
                            {stone.thicknesses.join(", ")}
                          </dd>
                        </div>
                        <div className="py-2 flex justify-between gap-2">
                          <dt className="text-[#585858]">Finishes</dt>
                          <dd className="font-medium text-right">
                            {stone.finishes.join(", ")}
                          </dd>
                        </div>
                        <div className="py-2 flex justify-between gap-2">
                          <dt className="text-[#585858]">Bookmatch</dt>
                          <dd className="font-medium text-right">
                            {stone.bookmatchAvailable ? "Available" : "Standard Vein"}
                          </dd>
                        </div>
                        <div className="py-2 flex justify-between gap-2">
                          <dt className="text-[#585858]">Color Family</dt>
                          <dd className="font-medium text-right">{stone.colorFamily}</dd>
                        </div>
                        <div className="py-2 flex justify-between gap-2">
                          <dt className="text-[#585858]">Applications</dt>
                          <dd className="font-medium text-right">
                            {stone.applications.join(", ")}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="p-4 border-t border-[#E3DED7] flex items-center gap-2 bg-[#FAF7F2]">
                    <Link
                      href={`/ai-visualizer/studio/new?stone=${stone.slug}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-montserrat uppercase tracking-wider font-semibold bg-[#541B2A] hover:bg-[#35121E] text-white"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#DEB92D]" />
                      Visualize
                    </Link>
                    <Link
                      href={`/contact?stone=${encodeURIComponent(stone.name)}`}
                      className="px-3 py-2.5 text-[11px] font-montserrat uppercase tracking-wider border border-[#E3DED7] bg-white hover:border-[#5A1D2F]"
                    >
                      Enquire
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : projects.length === 0 ? (
          <div className="bg-white border border-[#E3DED7] p-12 text-center space-y-4">
            <Columns className="w-10 h-10 text-[#988276] mx-auto" />
            <h2 className="font-marcellus text-2xl text-[#252525]">
              No Saved Studio Renders Yet
            </h2>
            <p className="text-sm text-[#585858] max-w-md mx-auto">
              Save two or more concepts in the AI Visualizer Studio to compare your actual room renders side by side.
            </p>
            <Link
              href="/ai-visualizer/studio/new"
              className="inline-flex items-center gap-2 px-6 py-3 text-xs font-montserrat uppercase tracking-widest font-semibold bg-[#541B2A] text-white"
            >
              Launch AI Studio
              <ArrowRight className="w-3.5 h-3.5 text-[#DEB92D]" />
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white border border-[#E3DED7] p-4 flex flex-wrap gap-2 items-center">
              <span className="text-xs font-montserrat uppercase tracking-widest text-[#5A1D2F] font-semibold mr-2">
                Select Projects:
              </span>
              {projects.map((p) => {
                const active = selectedProjIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProjectId(p.id)}
                    className={`px-3 py-1.5 text-xs font-montserrat border cursor-pointer ${
                      active
                        ? "bg-[#541B2A] text-white border-[#541B2A]"
                        : "bg-[#FAF7F2] text-[#252525] border-[#E3DED7]"
                    }`}
                  >
                    {active && <CheckCircle2 className="w-3 h-3 inline mr-1.5 text-[#DEB92D]" />}
                    {p.name}
                  </button>
                );
              })}
            </div>

            {comparedProjects.length === 2 &&
              comparedProjects[0].thumbnailDataUrl &&
              comparedProjects[1].thumbnailDataUrl && (
                <div className="bg-white border border-[#E3DED7] p-5 space-y-3">
                  <h2 className="font-marcellus text-xl text-[#252525]">
                    Interactive Split Comparison
                  </h2>
                  <BeforeAfterSlider
                    originalUrl={comparedProjects[0].thumbnailDataUrl}
                    modifiedUrl={comparedProjects[1].thumbnailDataUrl}
                    originalLabel={comparedProjects[0].name}
                    modifiedLabel={comparedProjects[1].name}
                  />
                </div>
              )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {comparedProjects.map((proj) => (
                <div key={proj.id} className="bg-white border border-[#E3DED7] p-4 space-y-3">
                  <div className="relative h-64 bg-[#140A0E] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={proj.thumbnailDataUrl || proj.spaceImageUrl}
                      alt={proj.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-marcellus text-lg text-[#252525]">{proj.name}</h3>
                      <p className="text-xs text-[#585858]">
                        {proj.application} · {proj.surfaces.length} surface(s)
                      </p>
                    </div>
                    <Link
                      href={`/ai-visualizer/studio/${proj.id}`}
                      className="px-4 py-2 text-xs font-montserrat uppercase tracking-wider bg-[#541B2A] text-white"
                    >
                      Open Studio
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
