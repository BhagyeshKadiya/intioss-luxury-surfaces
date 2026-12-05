import { notFound } from "next/navigation";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import { getExtendedCatalog } from "@/lib/visualizer/catalogBridge";
import LightingLabClient from "@/components/visualizer/LightingLabClient";

export const dynamic = "force-dynamic";

export default function DevLightingLabPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <LightingLabClient
      spaces={VISUALIZER_SPACES}
      stones={getExtendedCatalog()}
    />
  );
}
