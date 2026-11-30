"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Trash2, Sparkles, ArrowRight, Layers } from "lucide-react";
import {
  getFavoriteSpaceIds,
  getFavoriteStoneSlugs,
  loadLocalProjects,
  saveLocalProject,
  toggleFavoriteSpaceId,
  toggleFavoriteStoneSlug,
} from "@/lib/visualizer/clientStorage";
import { getExtendedCatalog } from "@/lib/visualizer/catalogBridge";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import { CatalogStoneExtended, VisualizerProject, VisualizerSpace } from "@/lib/visualizer/types";

export default function VisualizerFavoritesPage() {
  const [stoneSlugs, setStoneSlugs] = useState<string[]>([]);
  const [spaceIds, setSpaceIds] = useState<string[]>([]);
  const [projects, setProjects] = useState<VisualizerProject[]>([]);
  const catalog = getExtendedCatalog();

  useEffect(() => {
    setStoneSlugs(getFavoriteStoneSlugs());
    setSpaceIds(getFavoriteSpaceIds());
    setProjects(loadLocalProjects().filter((p) => p.favorite));
  }, []);

  const favStones: CatalogStoneExtended[] = stoneSlugs
    .map((slug) => catalog.find((s) => s.slug === slug))
    .filter((s): s is CatalogStoneExtended => Boolean(s));

  const favSpaces: VisualizerSpace[] = spaceIds
    .map((id) => VISUALIZER_SPACES.find((sp) => sp.id === id))
    .filter((sp): sp is VisualizerSpace => Boolean(sp));

  const handleToggleProjFav = (proj: VisualizerProject) => {
    saveLocalProject({ ...proj, favorite: false, updatedAt: new Date().toISOString() });
    setProjects(loadLocalProjects().filter((p) => p.favorite));
  };

  return (
    <div className="min-h-screen bg-[#F8F5F0] text-[#252525] pt-24 sm:pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E3DED7] pb-6">
          <div>
            <span className="font-montserrat text-[11px] uppercase tracking-[0.26em] text-[#5A1D2F] font-semibold block">
              Curated Shortlist
            </span>
            <h1 className="font-marcellus text-3xl sm:text-4xl text-[#252525] mt-1">
              Favorite Stones, Spaces &amp; Designs
            </h1>
            <p className="text-sm text-[#585858] mt-1 max-w-2xl">
              Your shortlisted INTIOSS stones, architectural environments, and favorite saved studio visualizations.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/ai-visualizer/compare"
              className="px-4 py-2.5 text-xs font-montserrat uppercase tracking-widest border border-[#E3DED7] bg-white hover:border-[#DEB92D]"
            >
              Compare Side by Side
            </Link>
            <Link
              href="/ai-visualizer/studio/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-montserrat uppercase tracking-widest font-semibold bg-[#541B2A] hover:bg-[#35121E] text-white"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#DEB92D]" />
              Open Studio
            </Link>
          </div>
        </div>

        {/* Favorite Stones */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-marcellus text-2xl text-[#252525]">
              Shortlisted Stones ({favStones.length})
            </h2>
            <Link
              href="/products"
              className="text-xs font-montserrat uppercase tracking-widest text-[#5A1D2F] hover:text-[#DEB92D]"
            >
              Explore Full Collection →
            </Link>
          </div>

          {favStones.length === 0 ? (
            <div className="bg-white border border-[#E3DED7] p-8 text-center">
              <Heart className="w-7 h-7 text-[#988276] mx-auto mb-2" />
              <p className="text-sm text-[#585858]">
                No favorite stones saved yet. Heart any stone inside the Studio Catalog Drawer to shortlist it here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {favStones.map((stone) => (
                <div
                  key={stone.slug}
                  className="bg-white border border-[#E3DED7] hover:border-[#DEB92D] transition-all flex flex-col"
                >
                  <div className="relative h-48 bg-[#252525] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={stone.primaryImage}
                      alt={stone.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setStoneSlugs(toggleFavoriteStoneSlug(stone.slug))}
                      aria-label={`Remove ${stone.name} from favorites`}
                      className="absolute top-3 right-3 w-8 h-8 bg-white/95 border border-[#E3DED7] flex items-center justify-center text-[#5A1D2F] hover:bg-[#5A1D2F] hover:text-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 text-[10px] font-montserrat uppercase tracking-wider bg-[#35121E]/90 text-[#DEB92D]">
                      {stone.subCategory || stone.category}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="font-marcellus text-lg text-[#252525]">{stone.name}</h3>
                      <p className="text-xs text-[#585858] mt-1">
                        {stone.specs?.dimensions || "Verified slab"} · {stone.colorFamily}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-[#F0EBE4]">
                      <Link
                        href={`/ai-visualizer/studio/new?stone=${stone.slug}`}
                        className="flex-1 text-center py-2 text-[11px] font-montserrat uppercase tracking-wider font-semibold bg-[#541B2A] hover:bg-[#35121E] text-white"
                      >
                        Visualize
                      </Link>
                      <Link
                        href={`/products/${stone.slug}`}
                        className="px-3 py-2 text-[11px] font-montserrat uppercase tracking-wider border border-[#E3DED7] hover:border-[#5A1D2F]"
                      >
                        Specs
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Favorite Architectural Spaces */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-marcellus text-2xl text-[#252525]">
              Favorite Curated Spaces ({favSpaces.length})
            </h2>
            <Link
              href="/ai-visualizer/spaces"
              className="text-xs font-montserrat uppercase tracking-widest text-[#5A1D2F] hover:text-[#DEB92D]"
            >
              Browse Space Library →
            </Link>
          </div>

          {favSpaces.length === 0 ? (
            <div className="bg-white border border-[#E3DED7] p-8 text-center">
              <Layers className="w-7 h-7 text-[#988276] mx-auto mb-2" />
              <p className="text-sm text-[#585858]">
                No favorite curated spaces yet. Visit the{" "}
                <Link href="/ai-visualizer/spaces" className="text-[#5A1D2F] underline">
                  Space Library
                </Link>{" "}
                to bookmark rooms for instant testing.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {favSpaces.map((sp) => (
                <div
                  key={sp.id}
                  className="bg-white border border-[#E3DED7] hover:border-[#DEB92D] transition-all flex flex-col"
                >
                  <div className="relative h-44 bg-[#252525] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sp.imageUrl}
                      alt={sp.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setSpaceIds(toggleFavoriteSpaceId(sp.id))}
                      aria-label={`Remove ${sp.name} from favorites`}
                      className="absolute top-3 right-3 w-8 h-8 bg-white/95 border border-[#E3DED7] flex items-center justify-center text-[#5A1D2F] hover:bg-[#5A1D2F] hover:text-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-montserrat uppercase tracking-widest text-[#5A1D2F]">
                        {sp.category}
                      </span>
                      <h3 className="font-marcellus text-base text-[#252525]">{sp.name}</h3>
                    </div>
                    <Link
                      href={`/ai-visualizer/studio/new?space=${sp.slug}`}
                      className="inline-flex items-center gap-1 px-3 py-2 text-[11px] font-montserrat uppercase tracking-wider font-semibold bg-[#541B2A] text-white shrink-0"
                    >
                      Open
                      <ArrowRight className="w-3 h-3 text-[#DEB92D]" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Favorite Saved Studio Designs */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-marcellus text-2xl text-[#252525]">
              Favorite Studio Designs ({projects.length})
            </h2>
            <Link
              href="/ai-visualizer/projects"
              className="text-xs font-montserrat uppercase tracking-widest text-[#5A1D2F] hover:text-[#DEB92D]"
            >
              All Saved Projects →
            </Link>
          </div>

          {projects.length === 0 ? (
            <div className="bg-white border border-[#E3DED7] p-8 text-center">
              <p className="text-sm text-[#585858]">
                Mark any saved project as a favorite inside My Projects to highlight your top concepts here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((proj) => (
                <div key={proj.id} className="bg-white border border-[#E3DED7] flex flex-col">
                  <div className="relative h-44 bg-[#140A0E] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={proj.thumbnailDataUrl || proj.spaceImageUrl}
                      alt={proj.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleToggleProjFav(proj)}
                      aria-label={`Unfavorite ${proj.name}`}
                      className="absolute top-3 right-3 w-8 h-8 bg-white/95 border border-[#E3DED7] flex items-center justify-center text-[#5A1D2F] cursor-pointer"
                    >
                      <Heart className="w-3.5 h-3.5 fill-current" />
                    </button>
                  </div>
                  <div className="p-4 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-marcellus text-base text-[#252525] truncate">{proj.name}</h3>
                      <p className="text-[11px] text-[#585858]">{proj.application}</p>
                    </div>
                    <Link
                      href={`/ai-visualizer/studio/${proj.id}`}
                      className="px-3 py-2 text-[11px] font-montserrat uppercase tracking-wider font-semibold bg-[#541B2A] text-white shrink-0"
                    >
                      Resume
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
