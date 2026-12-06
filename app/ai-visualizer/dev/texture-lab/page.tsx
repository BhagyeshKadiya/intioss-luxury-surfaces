import { notFound } from "next/navigation";
import { getExtendedCatalog } from "@/lib/visualizer/catalogBridge";
import TextureLabClient from "@/components/visualizer/TextureLabClient";

export const dynamic = "force-dynamic";

export default function DevTextureLabPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const stones = getExtendedCatalog();
  return <TextureLabClient stones={stones} />;
}
