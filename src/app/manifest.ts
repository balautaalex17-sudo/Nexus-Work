import type { MetadataRoute } from "next";

// Web app manifest (Next file convention -> served at /manifest.webmanifest and
// auto-linked from <head>). start_url is the dashboard; if the visitor isn't
// signed in, middleware redirects it to /login, so the installed app always
// opens on a sensible authed entry point. theme/background match the paper bg
// (also set as themeColor in the root layout viewport).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nexas Work",
    short_name: "Nexas Work",
    description:
      "Cambridge, IELTS, TOEFL, DELE and DELF exam practice, marked the moment you finish.",
    start_url: "/dashboard",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fdfcf8",
    theme_color: "#fdfcf8",
    lang: "en",
    dir: "ltr",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
