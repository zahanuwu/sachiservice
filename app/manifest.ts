import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { readSharedSettings } from "@/lib/site-settings";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  await connection();
  const settings = await readSharedSettings<{ pwaIconUrl?: string; pwaSplashColor?: string }>();
  const icon = settings?.pwaIconUrl?.trim() ? "/api/pwa/icon?v=latest" : "/icon";
  return {
    name: "Sachi Service",
    short_name: "Sachi",
    start_url: "/",
    display: "standalone",
    background_color: settings?.pwaSplashColor || "#FFF6F9",
    theme_color: settings?.pwaSplashColor || "#EC4899",
    icons: [
      { src: icon, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: icon, sizes: "180x180", type: "image/png", purpose: "maskable" },
    ],
  };
}
