import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Operations | INTIOSS AI Visualizer",
  robots: { index: false, follow: false },
};

export default function AdminVisualizerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
