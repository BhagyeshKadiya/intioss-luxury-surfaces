"use client";

import React from "react";
import { X, RotateCcw, Sparkles } from "lucide-react";
import {
  FinishConfig,
  LayoutConfig,
  LayoutPatternType,
  StoneFinishOption,
} from "@/lib/visualizer/types";

const LAYOUT_PATTERNS: { id: LayoutPatternType; label: string }[] = [
  { id: "full-slab", label: "Full Slab" },
  { id: "seamless", label: "Seamless" },
  { id: "grid", label: "Grid" },
  { id: "brick", label: "Brick" },
  { id: "half-overlap", label: "1/2 Overlap" },
  { id: "third-overlap", label: "1/3 Overlap" },
  { id: "vertical-stack", label: "Vertical Stack" },
  { id: "horizontal-stack", label: "Horizontal Stack" },
  { id: "random-stagger", label: "Staggered" },
  { id: "large-format", label: "Large Format" },
  { id: "herringbone", label: "Herringbone" },
  { id: "custom", label: "Custom" },
];

const FINISH_OPTIONS: StoneFinishOption[] = [
  "Polished",
  "Gloss",
  "Honed",
  "Matte",
  "Leathered",
  "Brushed",
  "Satin",
];

export function LayoutEditorDrawer({
  isOpen,
  layout,
  onChange,
  onReset,
  onClose,
}: {
  isOpen: boolean;
  layout: LayoutConfig;
  onChange: (next: LayoutConfig) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[92] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Layout and Pattern Editor"
    >
      <div className="bg-white border border-[#DEB92D]/60 w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
        <div className="bg-[#35121E] text-white px-5 py-3.5 flex items-center justify-between border-b border-[#DEB92D]/40 shrink-0">
          <h3 className="font-marcellus text-lg">Layout &amp; Pattern Editor</h3>
          <button type="button" onClick={onClose} className="p-1 text-white/80 hover:text-[#DEB92D] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div data-lenis-prevent className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-5 text-xs">
          <div>
            <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-2">
              Layout Pattern
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {LAYOUT_PATTERNS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChange({ ...layout, pattern: p.id })}
                  className={`py-2 px-2 text-[11px] font-montserrat border cursor-pointer ${
                    layout.pattern === p.id
                      ? "bg-[#5A1D2F] text-white border-[#DEB92D] font-semibold"
                      : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-montserrat uppercase text-[10px] text-[#585858]">
                  Rotation (0–360°)
                </span>
                <span className="font-mono font-semibold text-[#5A1D2F]">{layout.rotationDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={layout.rotationDeg}
                onChange={(e) => onChange({ ...layout, rotationDeg: Number(e.target.value) })}
                className="w-full accent-[#5A1D2F]"
              />
              <div className="flex gap-1.5 mt-1.5">
                {[0, 45, 90, 180, 270].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => onChange({ ...layout, rotationDeg: deg })}
                    className="px-2 py-0.5 text-[10px] border border-[#E3DED7] hover:border-[#DEB92D] cursor-pointer"
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-montserrat uppercase text-[10px] text-[#585858]">
                  Texture Scale
                </span>
                <span className="font-mono font-semibold text-[#5A1D2F]">{layout.scale.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.05}
                value={layout.scale}
                onChange={(e) => onChange({ ...layout, scale: Number(e.target.value) })}
                className="w-full accent-[#5A1D2F]"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-montserrat uppercase text-[10px] text-[#585858]">
                  Horizontal Offset
                </span>
                <span className="font-mono">{layout.offsetX.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={layout.offsetX}
                onChange={(e) => onChange({ ...layout, offsetX: Number(e.target.value) })}
                className="w-full accent-[#5A1D2F]"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-montserrat uppercase text-[10px] text-[#585858]">
                  Vertical Offset
                </span>
                <span className="font-mono">{layout.offsetY.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={layout.offsetY}
                onChange={(e) => onChange({ ...layout, offsetY: Number(e.target.value) })}
                className="w-full accent-[#5A1D2F]"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-montserrat uppercase text-[10px] text-[#585858]">
                  Joint / Grout Width (mm)
                </span>
                <span className="font-mono">{layout.jointWidthMm} mm</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={layout.jointWidthMm}
                onChange={(e) => onChange({ ...layout, jointWidthMm: Number(e.target.value) })}
                className="w-full accent-[#5A1D2F]"
              />
            </div>

            <div>
              <span className="font-montserrat uppercase text-[10px] text-[#585858] block mb-1">
                Joint / Grout Tone
              </span>
              <div className="flex items-center gap-2">
                {["#D6CEC2", "#FFFFFF", "#8A8F98", "#252525", "#CBB597"].map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-label={`Joint color ${col}`}
                    onClick={() => onChange({ ...layout, jointColor: col })}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      layout.jointColor === col ? "border-[#5A1D2F] scale-110" : "border-[#E3DED7]"
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 bg-[#F8F5F0] border-t border-[#E3DED7] flex justify-between items-center">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-montserrat text-[#585858] hover:text-[#252525] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Layout</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bg-[#5A1D2F] text-white px-5 py-2 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function FinishEditorDrawer({
  isOpen,
  finish,
  onChange,
  onReset,
  onClose,
}: {
  isOpen: boolean;
  finish: FinishConfig;
  onChange: (next: FinishConfig) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[92] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Stone Finish and Brightness Editor"
    >
      <div className="bg-white border border-[#DEB92D]/60 w-full max-w-xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-[#35121E] text-white px-5 py-3.5 flex items-center justify-between border-b border-[#DEB92D]/40 shrink-0">
          <div>
            <h3 className="font-marcellus text-lg">Stone Finish &amp; Scene Lighting</h3>
            <span className="text-[10px] font-montserrat text-[#DEB92D] uppercase tracking-wider">
              Experimental Visual Finish Simulation
            </span>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-white/80 hover:text-[#DEB92D] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div data-lenis-prevent className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-5 text-xs">
          <div>
            <span className="text-[10px] font-montserrat uppercase tracking-wider text-[#585858] font-semibold block mb-2">
              Finish Surface Simulation
            </span>
            <div className="flex flex-wrap gap-2">
              {FINISH_OPTIONS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...finish,
                      finish: f,
                      reflectionIntensity: f === "Polished" || f === "Gloss" ? 55 : 15,
                      roughness: f === "Matte" || f === "Honed" ? 70 : 20,
                    })
                  }
                  className={`px-3 py-1.5 font-montserrat border cursor-pointer ${
                    finish.finish === f
                      ? "bg-[#5A1D2F] text-white border-[#DEB92D] font-semibold"
                      : "bg-[#F8F5F0] text-[#252525] border-[#E3DED7]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-montserrat uppercase text-[10px] text-[#585858]">
                  Scene Brightness (−5 to +5)
                </span>
                <span className="font-mono font-bold text-[#5A1D2F]">
                  {finish.brightness > 0 ? `+${finish.brightness}` : finish.brightness}
                </span>
              </div>
              <input
                type="range"
                min={-5}
                max={5}
                step={1}
                value={finish.brightness}
                onChange={(e) => onChange({ ...finish, brightness: Number(e.target.value) })}
                className="w-full accent-[#5A1D2F]"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-montserrat uppercase text-[10px] text-[#585858]">
                  Reflection / Specular Highlight
                </span>
                <span className="font-mono">{finish.reflectionIntensity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={finish.reflectionIntensity}
                onChange={(e) =>
                  onChange({ ...finish, reflectionIntensity: Number(e.target.value) })
                }
                className="w-full accent-[#5A1D2F]"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-montserrat uppercase text-[10px] text-[#585858]">
                  Surface Roughness Dampening
                </span>
                <span className="font-mono">{finish.roughness}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={finish.roughness}
                onChange={(e) => onChange({ ...finish, roughness: Number(e.target.value) })}
                className="w-full accent-[#5A1D2F]"
              />
            </div>
          </div>

          <p className="text-[11px] font-poppins text-[#585858] bg-[#F8F5F0] border border-[#E3DED7] p-3 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[#DEB92D] shrink-0 mt-0.5" />
            <span>
              Adjustments apply to rendering parameters only and never overwrite the natural quarry slab photograph. Inspect physical finish samples in person at INTIOSS stockyards.
            </span>
          </p>
        </div>

        <div className="px-5 py-3 bg-[#F8F5F0] border-t border-[#E3DED7] flex justify-between items-center">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-montserrat text-[#585858] hover:text-[#252525] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Finish</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bg-[#5A1D2F] text-white px-5 py-2 text-xs font-montserrat uppercase tracking-wider font-semibold border border-[#DEB92D] cursor-pointer"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
