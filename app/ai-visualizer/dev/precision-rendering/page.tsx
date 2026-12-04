import { notFound } from "next/navigation";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";
import { getExtendedCatalog } from "@/lib/visualizer/catalogBridge";
import PrecisionRenderingLabClient from "@/components/visualizer/PrecisionRenderingLabClient";

export const dynamic = "force-dynamic";

export default function DevPrecisionRenderingPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const spaces = VISUALIZER_SPACES;
  const stones = getExtendedCatalog();
  return <PrecisionRenderingLabClient spaces={spaces} stones={stones} />;
}
