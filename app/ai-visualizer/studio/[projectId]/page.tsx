import type { Metadata } from "next";
import React, { Suspense } from "react";
import { VisualizerStudioWorkspace } from "@/components/visualizer/VisualizerStudioWorkspace";

export const metadata: Metadata = {
  title: "Studio Workspace | INTIOSS AI Visualizer",
  robots: { index: false, follow: false },
};

export default function VisualizerStudioPage({
  params,
}: {
  params: { projectId: string };
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F5F0] pt-28 flex items-center justify-center">
          <span className="font-montserrat text-xs uppercase tracking-widest text-[#5A1D2F]">
            Initializing INTIOSS AI Visualizer Studio...
          </span>
        </div>
      }
    >
      <VisualizerStudioWorkspace projectId={params.projectId} />
    </Suspense>
  );
}
