import React from "react";
import { IntiossHexagon } from "@/components/brand/IntiossHexagon";

export default function Loading() {
  return (
    <div
      className="min-h-[100dvh] w-full bg-ivory flex flex-col items-center justify-center gap-4"
      role="status"
      aria-label="Loading INTIOSS Luxury Surfaces"
    >
      <div className="animate-pulse">
        <IntiossHexagon size={44} fillMaroon strokeColor="#DDB62B" strokeWidth={2} />
      </div>
      <span className="font-montserrat text-[10px] uppercase tracking-[0.28em] text-[#541B2A]/70 font-semibold">
        Loading Surfaces…
      </span>
    </div>
  );
}
