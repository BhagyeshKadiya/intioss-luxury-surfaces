"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Copy,
  Trash2,
  Edit3,
  Heart,
  Plus,
  ExternalLink,
  Check,
} from "lucide-react";
import {
  deleteLocalProject,
  loadLocalProjects,
  saveLocalProject,
} from "@/lib/visualizer/clientStorage";
import { VisualizerProject } from "@/lib/visualizer/types";
import { findCatalogStoneBySlug } from "@/lib/visualizer/catalogBridge";

export default function VisualizerProjectsPage() {
  const [projects, setProjects] = useState<VisualizerProject[]>([]);
  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<"all" | "7days">("all");
  const [favOnly, setFavOnly] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");

  useEffect(() => {
    setProjects(loadLocalProjects());
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();
    return projects.filter((p) => {
      if (favOnly && !p.favorite) return false;
      if (dateFilter === "7days" && now - new Date(p.updatedAt).getTime() > 7 * 86400 * 1000) {
        return false;
      }
      if (q && !`${p.name} ${p.application}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [projects, query, dateFilter, favOnly]);

  const handleRename = (id: string) => {
    const target = projects.find((p) => p.id === id);
    if (!target || !renameVal.trim()) return;
    const next = { ...target, name: renameVal.trim(), updatedAt: new Date().toISOString() };
    saveLocalProject(next);
    setProjects(loadLocalProjects());
    setEditingId(null);
  };

  const handleDuplicate = (proj: VisualizerProject) => {
    const copy: VisualizerProject = {
      ...proj,
      id: `proj-${Date.now()}`,
      name: `${proj.name} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveLocalProject(copy);
    setProjects(loadLocalProjects());
  };

  const handleDelete = (id: string) => {
    deleteLocalProject(id);
    setProjects(loadLocalProjects());
  };

  const toggleFav = (proj: VisualizerProject) => {
    saveLocalProject({ ...proj, favorite: !proj.favorite });
    setProjects(loadLocalProjects());
  };

  return (
    <div className="min-h-screen bg-[#F8F5F0] text-[#252525] pt-24 sm:pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E3DED7] pb-5">
          <div>
            <span className="text-[11px] font-montserrat uppercase tracking-[0.25em] text-[#5A1D2F] font-semibold block">
              My Uploads &amp; Saved Visualizations
            </span>
            <h1 className="font-marcellus text-3xl sm:text-5xl text-[#35121E] mt-1">
              Project Library ({projects.length})
            </h1>
            <p className="font-poppins text-xs text-[#585858] mt-1">
              Guest projects are persisted securely in your browser session with instant reopen, duplication, and version snapshots.
            </p>
          </div>
          <Link
            href="/ai-visualizer/studio/new"
            className="inline-flex items-center gap-2 bg-[#5A1D2F] hover:bg-[#35121E] text-white px-5 py-3 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D]"
          >
            <Plus className="w-4 h-4 text-[#DEB92D]" />
            <span>New Studio Project</span>
          </Link>
        </div>

        {/* Filters */}
        <div className="bg-white border border-[#E3DED7] p-4 flex flex-wrap items-center gap-3 text-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#585858] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved projects..."
              className="w-full border border-[#E3DED7] pl-9 pr-3 py-2"
            />
          </div>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as "all" | "7days")}
            className="border border-[#E3DED7] px-3 py-2 bg-[#F8F5F0]"
          >
            <option value="all">All Dates</option>
            <option value="7days">Last 7 Days</option>
          </select>
          <button
            type="button"
            onClick={() => setFavOnly((f) => !f)}
            className={`px-3 py-2 border inline-flex items-center gap-1.5 cursor-pointer ${
              favOnly ? "bg-[#5A1D2F] text-white border-[#DEB92D]" : "bg-[#F8F5F0] border-[#E3DED7]"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${favOnly ? "fill-[#DEB92D]" : ""}`} />
            <span>Favorites Only</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-[#E3DED7] p-12 text-center space-y-4">
            <h2 className="font-marcellus text-2xl text-[#35121E]">No Saved Projects Yet</h2>
            <p className="font-poppins text-xs text-[#585858]">
              Open the AI Visualizer Studio and apply any INTIOSS stone to create your first saved architectural design.
            </p>
            <Link
              href="/ai-visualizer/studio/new"
              className="inline-block bg-[#5A1D2F] text-white px-6 py-3 text-xs font-montserrat uppercase border border-[#DEB92D]"
            >
              Launch AI Visualizer
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p) => {
              const stonesUsed = p.surfaces
                .map((s) => findCatalogStoneBySlug(s.stoneSlug)?.name)
                .filter((x): x is string => Boolean(x));

              return (
                <div key={p.id} className="bg-white border border-[#E3DED7] flex flex-col overflow-hidden">
                  <div className="relative aspect-[16/10] bg-[#140A0E]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.thumbnailDataUrl || p.spaceImageUrl}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => toggleFav(p)}
                      className="absolute top-2.5 right-2.5 p-2 bg-white/90 text-[#5A1D2F] border border-[#E3DED7] cursor-pointer"
                    >
                      <Heart className={`w-3.5 h-3.5 ${p.favorite ? "fill-[#5A1D2F]" : ""}`} />
                    </button>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3 text-xs">
                    <div>
                      {editingId === p.id ? (
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={renameVal}
                            onChange={(e) => setRenameVal(e.target.value)}
                            className="flex-1 border border-[#5A1D2F] px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleRename(p.id)}
                            className="px-2 py-1 bg-[#5A1D2F] text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <h3 className="font-marcellus text-lg text-[#252525] truncate">{p.name}</h3>
                      )}

                      <p className="text-[11px] text-[#585858] mt-1">
                        Stones: {stonesUsed.length > 0 ? stonesUsed.join(", ") : "Unassigned"}
                      </p>
                      <p className="text-[10px] text-[#585858] mt-0.5">
                        Modified: {new Date(p.updatedAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E3DED7]">
                      <Link
                        href={`/ai-visualizer/studio/${p.id}`}
                        className="flex-1 bg-[#5A1D2F] text-white py-2 text-center font-montserrat uppercase text-[11px] border border-[#DEB92D] inline-flex items-center justify-center gap-1"
                      >
                        <span>Reopen</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      <button
                        type="button"
                        aria-label="Rename project"
                        onClick={() => {
                          setEditingId(p.id);
                          setRenameVal(p.name);
                        }}
                        className="p-2 border border-[#E3DED7] hover:border-[#DEB92D] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Duplicate project"
                        onClick={() => handleDuplicate(p)}
                        className="p-2 border border-[#E3DED7] hover:border-[#DEB92D] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete project"
                        onClick={() => handleDelete(p.id)}
                        className="p-2 border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
