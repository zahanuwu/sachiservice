import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sachi Service",
    short_name: "Sachi",
    start_url: "/",
    display: "standalone",
    background_color: "#FFF6F9",
    theme_color: "#EC4899",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png", purpose: "any" },
    ],
  };
}
