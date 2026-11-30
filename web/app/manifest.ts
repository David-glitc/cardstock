import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StockDrop",
    short_name: "StockDrop",
    description: "Giftable, fully backed tokenized-stock cards on Base.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f5f9",
    theme_color: "#0052ff",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}