import type { Metadata } from "next";
import React from "react";
import { SharedDesignView } from "@/components/visualizer/SharedDesignView";

export const metadata: Metadata = {
  title: "Shared Design Concept | INTIOSS AI Visualizer",
  robots: { index: false, follow: false },
};

export default function SharedVisualizationPage({
  params,
}: {
  params: { token: string };
}) {
  return <SharedDesignView token={params.token} />;
}
