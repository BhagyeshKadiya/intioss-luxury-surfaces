"use client";

import React, { useState, useMemo } from "react";
import { Calculator, X, AlertCircle, Layers } from "lucide-react";
import {
  CatalogStoneExtended,
  DimensionUnit,
  EstimateResult,
  LayoutPatternType,
} from "@/lib/visualizer/types";
import { calculateStoneEstimate } from "@/lib/visualizer/units";
import { trackVisualizerEvent } from "@/lib/visualizer/analytics";

interface EstimateModalProps {
  isOpen: boolean;
  stone?: CatalogStoneExtended;
  bookmatchActive: boolean;
  layoutPattern: LayoutPatternType;
  onSaveEstimate: (res: EstimateResult) => void;
  onRequestQuotation: (estimate: EstimateResult) => void;
  onClose: () => void;
}

export function EstimateModal({
  isOpen,
  stone,
  bookmatchActive,
  layoutPattern,
  onSaveEstimate,
  onRequestQuotation,
  onClose,
}: EstimateModalProps) {
  const [unit, setUnit] = useState<DimensionUnit>("ft");
  const [length, setLength] = useState("18");
  const [width, setWidth] = useState("14");
  const [height, setHeight] = useState("0");
  const [openingsAreaSqFt, setOpeningsAreaSqFt] = useState("0");
  const [roomCount, setRoomCount] = useState("1");
  const [wastagePercent, setWastagePercent] = useState("12");
  const [bookmatchReq, setBookmatchReq] = useState(bookmatchActive);

  const estimate = useMemo(() => {
    return calculateStoneEstimate({
      length: Number(length) || 0,
      width: Number(width) || 0,
      height: Number(height) || 0,
      unit,
      openingsAreaSqFt: Number(openingsAreaSqFt) || 0,
      roomCount: Number(roomCount) || 1,
      slabWidthMm: stone?.widthMm || 3020,
      slabHeightMm: stone?.heightMm || 1950,
      wastagePercent: Number(wastagePercent) || 12,
      layoutPattern,
      bookmatchRequired: bookmatchReq,
    });
  }, [
    length,
    width,
    height,
    unit,
    openingsAreaSqFt,
    roomCount,
    stone,
    wastagePercent,
    layoutPattern,
    bookmatchReq,
  ]);

  if (!isOpen) return null;

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[93] bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Material Estimation Calculator"
    >
      <div className="bg-[#F8F5F0] border border-[#DEB92D]/60 w-full max-w-3xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-[#35121E] text-white px-5 py-4 flex items-center justify-between border-b border-[#DEB92D]/40 shrink-0">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-5 h-5 text-[#DEB92D]" />
            <div>
              <h2 className="font-marcellus text-lg sm:text-xl">Material Quantity Estimator</h2>
              <span className="text-[10px] font-montserrat text-[#DEB92D] uppercase tracking-wider">
                {stone ? `${stone.name} · ${stone.specs.dimensions}` : "Standard INTIOSS Slab Yield"}
              </span>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close Estimator" className="text-white/80 hover:text-[#DEB92D] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 text-xs">
          {/* Inputs */}
          <div className="md:col-span-6 space-y-3 bg-white border border-[#E3DED7] p-4">
            <div className="flex items-center justify-between border-b border-[#E3DED7] pb-2">
              <span className="font-montserrat uppercase text-[10px] tracking-wider font-semibold text-[#5A1D2F]">
                Measurement Inputs
              </span>
              <div className="flex border border-[#E3DED7]">
                {(["ft", "in", "cm", "mm"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`px-2 py-0.5 text-[10px] font-montserrat uppercase cursor-pointer ${
                      unit === u ? "bg-[#5A1D2F] text-white" : "text-[#585858]"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                  Surface Length ({unit})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={length}
                  onChange={(e) => setLength(e.target.value)}
                  className="w-full border border-[#E3DED7] px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                  Surface Width ({unit})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                  className="w-full border border-[#E3DED7] px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                  Wall Height ({unit}, opt.)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  className="w-full border border-[#E3DED7] px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                  Openings Deduct (sq ft)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={openingsAreaSqFt}
                  onChange={(e) => setOpeningsAreaSqFt(e.target.value)}
                  className="w-full border border-[#E3DED7] px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                  Room Count
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={roomCount}
                  onChange={(e) => setRoomCount(e.target.value)}
                  className="w-full border border-[#E3DED7] px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] font-montserrat uppercase text-[#585858] block mb-1">
                  Cutting Wastage (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={45}
                  value={wastagePercent}
                  onChange={(e) => setWastagePercent(e.target.value)}
                  className="w-full border border-[#E3DED7] px-3 py-2 font-mono"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={bookmatchReq}
                onChange={(e) => setBookmatchReq(e.target.checked)}
              />
              <span className="font-montserrat text-[11px] text-[#252525]">
                Require Consecutive Bookmatched Pairs
              </span>
            </label>
          </div>

          {/* Calculation Results */}
          <div className="md:col-span-6 space-y-3">
            <div className="bg-white border border-[#DEB92D] p-4 space-y-2.5">
              <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#5A1D2F] font-semibold block">
                Calculated Slab Requirement
              </span>

              <div className="grid grid-cols-2 gap-2 border-b border-[#E3DED7] pb-3">
                <div>
                  <span className="text-[10px] text-[#585858] block">Gross Area</span>
                  <strong className="text-sm font-mono text-[#252525]">
                    {estimate.grossAreaSqFt} sq ft
                  </strong>
                  <span className="text-[10px] text-[#585858] block">
                    ({estimate.grossAreaSqM} sq m)
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#585858] block">Net Area (less openings)</span>
                  <strong className="text-sm font-mono text-[#252525]">
                    {estimate.netAreaSqFt} sq ft
                  </strong>
                  <span className="text-[10px] text-[#585858] block">
                    ({estimate.netAreaSqM} sq m)
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-[#585858]">Required Area (incl. wastage):</span>
                <strong className="font-mono text-[#5A1D2F]">
                  {estimate.requiredAreaSqFt} sq ft ({estimate.requiredAreaSqM} sq m)
                </strong>
              </div>

              <div className="bg-[#35121E] text-white p-3.5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#DEB92D] block">
                    Theoretical Minimum Slabs
                  </span>
                  <span className="text-[11px] text-white/80">
                    {estimate.recommendedBookmatchPairs > 0
                      ? `${estimate.recommendedBookmatchPairs} Consecutive Bookmatch Pairs`
                      : "Single-sequence slabs"}
                  </span>
                </div>
                <span className="font-marcellus text-3xl text-[#DEB92D]">
                  {estimate.theoreticalSlabCount}
                </span>
              </div>

              <ul className="space-y-1 text-[11px] text-[#585858] pt-1">
                {estimate.assumptions.map((a, idx) => (
                  <li key={idx}>• {a}</li>
                ))}
              </ul>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>{estimate.disclaimer}</span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onSaveEstimate(estimate);
                  void trackVisualizerEvent("estimate_requested", {
                    stoneSlug: stone?.slug,
                  });
                  onRequestQuotation(estimate);
                }}
                className="flex-1 bg-[#5A1D2F] hover:bg-[#35121E] text-white py-3 px-4 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Layers className="w-4 h-4 text-[#DEB92D]" />
                <span>Request a Personalized Quotation</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
