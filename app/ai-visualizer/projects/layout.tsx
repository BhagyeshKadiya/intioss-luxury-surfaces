import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Saved Visualizations | INTIOSS AI Visualizer",
  robots: { index: false, follow: false },
};

export default function ProjectsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
