import { NextResponse } from "next/server";
import { VISUALIZER_SPACES } from "@/data/visualizerSpaces";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const environment = searchParams.get("environment");
  const roomSize = searchParams.get("roomSize");
  const q = searchParams.get("q")?.trim().toLowerCase();

  let list = VISUALIZER_SPACES;

  if (category && category !== "All Spaces") {
    list = list.filter(
      (s) => s.category === category || s.categories.includes(category as never)
    );
  }

  if (environment && (environment === "Interior" || environment === "Exterior")) {
    list = list.filter((s) => s.environment === environment);
  }

  if (roomSize && (roomSize === "Compact" || roomSize === "Medium" || roomSize === "Grand")) {
    list = list.filter((s) => s.roomSize === roomSize);
  }

  if (q) {
    list = list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.categories.some((c) => c.toLowerCase().includes(q))
    );
  }

  return NextResponse.json({
    success: true,
    total: list.length,
    spaces: list,
  });
}
