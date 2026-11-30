import { NextResponse } from "next/server";
import { getExtendedCatalog } from "@/lib/visualizer/catalogBridge";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim().toLowerCase();
  const collection = searchParams.get("collection");
  const color = searchParams.get("color");
  const shade = searchParams.get("shade");
  const application = searchParams.get("application");
  const finish = searchParams.get("finish");
  const bookmatch = searchParams.get("bookmatch");

  let list = getExtendedCatalog();

  if (collection) {
    list = list.filter(
      (s) => s.category === collection || s.subCategory === collection
    );
  }
  if (color) {
    list = list.filter((s) => s.colorFamily.toLowerCase() === color.toLowerCase());
  }
  if (shade) {
    list = list.filter((s) => s.shade.toLowerCase() === shade.toLowerCase());
  }
  if (application) {
    list = list.filter((s) =>
      s.applications.some((a) => a.toLowerCase().includes(application.toLowerCase()))
    );
  }
  if (finish) {
    list = list.filter((s) =>
      s.finishes.some((f) => f.toLowerCase() === finish.toLowerCase())
    );
  }
  if (bookmatch === "true") {
    list = list.filter((s) => s.bookmatchAvailable);
  }
  if (q) {
    list = list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.origin.toLowerCase().includes(q) ||
        (s.subCategory || "").toLowerCase().includes(q) ||
        s.colorFamily.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({
    success: true,
    total: list.length,
    stones: list,
  });
}
