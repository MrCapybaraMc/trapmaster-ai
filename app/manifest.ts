import type { MetadataRoute } from "next";

// Lets the site be installed as an app on Linux, macOS, Android, iPhone and Windows.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "TrapMasters", short_name: "TrapMasters", description: "Trapy i schematy Minecraft",
    start_url: "/", scope: "/", display: "standalone", background_color: "#0a0506", theme_color: "#0a0506", lang: "pl", categories: ["games"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
