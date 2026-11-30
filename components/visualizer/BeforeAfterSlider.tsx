"use client";

import React, { useState, useRef } from "react";
import { MoveHorizontal, MoveVertical, Columns } from "lucide-react";

interface BeforeAfterSliderProps {
  originalUrl: string;
  modifiedUrl: string;
  originalLabel?: string;
  modifiedLabel?: string;
  className?: string;
}

export function BeforeAfterSlider({
  originalUrl,
  modifiedUrl,
  originalLabel = "Original",
  modifiedLabel = "Modified",
  className = "",
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);
  const [orientation, setOrientation] = useState<"horizontal" | "vertical" | "side-by-side">(
    "horizontal"
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClient = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (orientation === "horizontal") {
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setPosition(Math.max(2, Math.min(98, Math.round(pct * 10) / 10)));
    } else if (orientation === "vertical") {
      const pct = ((clientY - rect.top) / rect.height) * 100;
      setPosition(Math.max(2, Math.min(98, Math.round(pct * 10) / 10)));
    }
  };

  if (orientation === "side-by-side") {
    return (
      <div className={`w-full flex flex-col gap-3 ${className}`}>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setOrientation("horizontal")}
            className="px-3 py-1.5 text-[11px] font-montserrat uppercase tracking-wider border border-[#E3DED7] bg-white text-[#252525] hover:border-[#DEB92D] cursor-pointer"
          >
            <MoveHorizontal className="w-3.5 h-3.5 inline mr-1.5 text-[#5A1D2F]" />
            Horizontal Split
          </button>
          <button
            type="button"
            onClick={() => setOrientation("vertical")}
            className="px-3 py-1.5 text-[11px] font-montserrat uppercase tracking-wider border border-[#E3DED7] bg-white text-[#252525] hover:border-[#DEB92D] cursor-pointer"
          >
            <MoveVertical className="w-3.5 h-3.5 inline mr-1.5 text-[#5A1D2F]" />
            Vertical Split
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="relative bg-[#140A0E] border border-[#E3DED7]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={originalUrl}
              alt={originalLabel}
              className="w-full h-full object-contain max-h-[540px]"
            />
            <span className="absolute top-3 left-3 bg-black/75 text-white px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-widest border border-white/20">
              {originalLabel}
            </span>
          </div>
          <div className="relative bg-[#140A0E] border border-[#DEB92D]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={modifiedUrl}
              alt={modifiedLabel}
              className="w-full h-full object-contain max-h-[540px]"
            />
            <span className="absolute top-3 right-3 bg-[#35121E]/90 text-[#DEB92D] px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-widest border border-[#DEB92D]/50">
              {modifiedLabel}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full flex flex-col gap-2 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-montserrat uppercase tracking-widest text-[#585858]">
          Drag divider or use arrow keys ({Math.round(position)}%)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOrientation("horizontal")}
            className={`px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-wider border cursor-pointer ${
              orientation === "horizontal"
                ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                : "bg-white text-[#252525] border-[#E3DED7]"
            }`}
          >
            <MoveHorizontal className="w-3 h-3 inline mr-1" />
            H-Split
          </button>
          <button
            type="button"
            onClick={() => setOrientation("vertical")}
            className={`px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-wider border cursor-pointer ${
              orientation === "vertical"
                ? "bg-[#5A1D2F] text-white border-[#DEB92D]"
                : "bg-white text-[#252525] border-[#E3DED7]"
            }`}
          >
            <MoveVertical className="w-3 h-3 inline mr-1" />
            V-Split
          </button>
          <button
            type="button"
            onClick={() => setOrientation("side-by-side")}
            className="px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-wider border bg-white text-[#252525] border-[#E3DED7] hover:border-[#DEB92D] cursor-pointer"
          >
            <Columns className="w-3 h-3 inline mr-1" />
            Side-by-Side
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label="Before and after stone visualization comparison slider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            setPosition((p) => Math.max(2, p - 4));
          } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            setPosition((p) => Math.min(98, p + 4));
          }
        }}
        onPointerDown={(e) => {
          draggingRef.current = true;
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerLeave={() => {
          draggingRef.current = false;
        }}
        className="relative w-full overflow-hidden border border-[#DEB92D]/70 bg-[#140A0E] select-none touch-none cursor-ew-resize"
      >
        {/* Bottom Layer: Modified */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={modifiedUrl}
          alt={modifiedLabel}
          className="w-full h-auto block pointer-events-none"
        />

        {/* Top Clipped Layer: Original */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            clipPath:
              orientation === "horizontal"
                ? `inset(0 ${100 - position}% 0 0)`
                : `inset(0 0 ${100 - position}% 0)`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={originalUrl} alt={originalLabel} className="w-full h-full object-cover" />
        </div>

        {/* Labels */}
        <span className="absolute top-3 left-3 bg-black/75 text-white px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-widest border border-white/25 pointer-events-none">
          {originalLabel}
        </span>
        <span className="absolute top-3 right-3 bg-[#35121E]/90 text-[#DEB92D] px-2.5 py-1 text-[10px] font-montserrat uppercase tracking-widest border border-[#DEB92D]/50 pointer-events-none">
          {modifiedLabel}
        </span>

        {/* Divider Line & Handle */}
        {orientation === "horizontal" ? (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#DEB92D] shadow-[0_0_12px_rgba(0,0,0,0.7)] pointer-events-none"
            style={{ left: `${position}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#35121E] border-2 border-[#DEB92D] text-[#DEB92D] flex items-center justify-center shadow-lg">
              <MoveHorizontal className="w-4 h-4" />
            </div>
          </div>
        ) : (
          <div
            className="absolute left-0 right-0 h-0.5 bg-[#DEB92D] shadow-[0_0_12px_rgba(0,0,0,0.7)] pointer-events-none"
            style={{ top: `${position}%` }}
          >
            <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#35121E] border-2 border-[#DEB92D] text-[#DEB92D] flex items-center justify-center shadow-lg">
              <MoveVertical className="w-4 h-4" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
