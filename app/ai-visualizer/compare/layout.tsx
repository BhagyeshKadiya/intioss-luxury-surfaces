import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Side-by-Side Stone Comparison | INTIOSS AI Visualizer",
  robots: { index: false, follow: false },
};

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
