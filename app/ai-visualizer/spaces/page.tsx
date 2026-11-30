"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Search, Heart, ArrowRight, Upload, SlidersHorizontal } from "lucide-react";
import {
  SPACE_LIBRARY_CATEGORIES,
  VISUALIZER_SPACES,
} from "@/data/visualizerSpaces";
import { SpaceCategory } from "@/lib/visualizer/types";
import {
  getFavoriteSpaceIds,
  toggleFavoriteSpaceId,
} from "@/lib/visualizer/clientStorage";

export default function SpaceLibraryPage() {
  const [category, setCategory] = useState<SpaceCategory>("All Spaces");
  const [environment, setEnvironment] = useState<"All" | "Interior" | "Exterior">("All");
  const [roomSize, setRoomSize] = useState<"All" | "Compact" | "Medium" | "Grand">("All");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [favIds, setFavIds] = useState<string[]>([]);

  useEffect(() => {
    setFavIds(getFavoriteSpaceIds());
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VISUALIZER_SPACES.filter((sp) => {
      if (category !== "All Spaces" && sp.category !== category && !sp.categories.includes(category)) {
        return false;
      }
      if (environment !== "All" && sp.environment !== environment) return false;
      if (roomSize !== "All" && sp.roomSize !== roomSize) return false;
      if (favoritesOnly && !favIds.includes(sp.id)) return false;
      if (
        q &&
        !`${sp.name} ${sp.category} ${sp.categories.join(" ")}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [category, environment, roomSize, favoritesOnly, favIds, query]);

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="min-h-screen bg-[#F8F5F0] text-[#252525] pt-24 sm:pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E3DED7] pb-6">
          <div>
            <span className="font-montserrat text-[11px] uppercase tracking-[0.26em] text-[#5A1D2F] font-semibold block">
              INTIOSS Architectural Library ({VISUALIZER_SPACES.length} Curated Spaces)
            </span>
            <h1 className="font-marcellus text-3xl sm:text-5xl text-[#35121E] mt-1">
              Explore Our Space Library
            </h1>
            <p className="font-poppins text-xs sm:text-sm text-[#585858] mt-2 max-w-2xl">
              Select a pre-mapped luxury interior or exterior space for instant perspective marble &amp; quartzite rendering, or upload your own photograph.
            </p>
          </div>
          <Link
            href="/ai-visualizer/studio/new?upload=upload"
            className="inline-flex items-center gap-2 bg-[#5A1D2F] hover:bg-[#35121E] text-white px-5 py-3 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] shrink-0"
          >
            <Upload className="w-4 h-4 text-[#DEB92D]" />
            <span>Upload Your Own Space</span>
          </Link>
        </div>

        {/* Category Pills Scroll Strip */}
        <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-hide">
          {SPACE_LIBRARY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
              className={`px-3.5 py-2 text-[11px] font-montserrat uppercase tracking-wider border whitespace-nowrap cursor-pointer ${
                category === cat
                  ? "bg-[#5A1D2F] text-white border-[#DEB92D] font-semibold"
                  : "bg-white text-[#252525] border-[#E3DED7] hover:border-[#DEB92D]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search & Secondary Filters */}
        <div className="bg-white border border-[#E3DED7] p-4 flex flex-wrap items-center gap-3 text-xs">
          <div className="relative w-full sm:w-auto sm:flex-1 sm:min-w-[220px]">
            <Search className="w-4 h-4 text-[#585858] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search living room, waterfall kitchen, hotel lobby, fireplace..."
              className="w-full border border-[#E3DED7] pl-9 pr-3 py-2 focus:outline-none focus:border-[#5A1D2F]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#5A1D2F] hidden sm:inline" />
            <select
              value={environment}
              onChange={(e) => {
                setEnvironment(e.target.value as "All" | "Interior" | "Exterior");
                setPage(1);
              }}
              aria-label="Filter interior or exterior"
              className="border border-[#E3DED7] px-2.5 py-2 bg-[#F8F5F0] max-w-full"
            >
              <option value="All">All Environments</option>
              <option value="Interior">Interior Spaces</option>
              <option value="Exterior">Exterior Spaces</option>
            </select>

            <select
              value={roomSize}
              onChange={(e) => {
                setRoomSize(e.target.value as "All" | "Compact" | "Medium" | "Grand");
                setPage(1);
              }}
              aria-label="Filter room scale"
              className="border border-[#E3DED7] px-2.5 py-2 bg-[#F8F5F0] max-w-full"
            >
              <option value="All">All Room Scales</option>
              <option value="Compact">Compact</option>
              <option value="Medium">Medium</option>
              <option value="Grand">Grand Architectural</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setFavoritesOnly((f) => !f);
                setPage(1);
              }}
              className={`px-3 py-2 border inline-flex items-center gap-1.5 cursor-pointer ${
                favoritesOnly
                  ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                  : "bg-[#F8F5F0] border-[#E3DED7]"
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${favoritesOnly ? "fill-[#DEB92D]" : ""}`} />
              <span>Favorites ({favIds.length})</span>
            </button>
          </div>
        </div>

        {/* Spaces Grid */}
        {paginated.length === 0 ? (
          <div className="bg-white border border-[#E3DED7] p-12 text-center space-y-3">
            <p className="font-marcellus text-xl text-[#35121E]">
              No architectural spaces match those filter settings.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("All Spaces");
                setEnvironment("All");
                setRoomSize("All");
                setFavoritesOnly(false);
                setQuery("");
              }}
              className="bg-[#5A1D2F] text-white px-5 py-2.5 text-xs font-montserrat uppercase border border-[#DEB92D] cursor-pointer"
            >
              Reset Space Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginated.map((sp) => {
              const isFav = favIds.includes(sp.id);
              return (
                <div
                  key={sp.id}
                  className="bg-white border border-[#E3DED7] hover:border-[#DEB92D] transition-all flex flex-col overflow-hidden"
                >
                  <div className="relative aspect-[16/10] bg-[#140A0E] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sp.imageUrl}
                      alt={sp.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setFavIds(toggleFavoriteSpaceId(sp.id))}
                      aria-label={`Favorite ${sp.name}`}
                      className="absolute top-3 right-3 p-2 bg-white/90 text-[#5A1D2F] border border-[#E3DED7] cursor-pointer"
                    >
                      <Heart className={`w-4 h-4 ${isFav ? "fill-[#5A1D2F]" : ""}`} />
                    </button>
                    <span className="absolute bottom-2.5 left-2.5 bg-[#35121E]/90 text-[#DEB92D] px-2.5 py-0.5 text-[10px] font-montserrat uppercase tracking-wider border border-[#DEB92D]/40">
                      {sp.category} · {sp.predefinedSurfaces.length} Mapped Surfaces
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] block">
                        {sp.environment} · {sp.roomSize} Scale
                      </span>
                      <h2 className="font-marcellus text-lg text-[#252525] mt-1">{sp.name}</h2>
                    </div>

                    <Link
                      href={`/ai-visualizer/studio/new?space=${sp.slug}`}
                      className="w-full bg-[#5A1D2F] hover:bg-[#35121E] text-white py-2.5 px-4 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] inline-flex items-center justify-center gap-2"
                    >
                      <span>Visualize in This Space</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#DEB92D]" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 pt-4">
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
              <button
                key={pNum}
                type="button"
                onClick={() => setPage(pNum)}
                className={`w-9 h-9 text-xs font-montserrat border cursor-pointer ${
                  page === pNum
                    ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                    : "bg-white text-[#252525] border-[#E3DED7]"
                }`}
              >
                {pNum}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
