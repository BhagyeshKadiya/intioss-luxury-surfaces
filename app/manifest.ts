import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "INTIOSS – Luxury Surfaces",
    short_name: "INTIOSS",
    description:
      "Rare Italian marble, exotic quartzite, semi-precious gemstones, and bespoke architectural stone surfaces across Mumbai, Silvassa, and Kishangarh.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF7F2",
    theme_color: "#300C16",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
