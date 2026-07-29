/** @type {import('next').NextConfig} */

const createNextIntlPlugin = require("next-intl/plugin");
const { withWorkflow } = require("workflow/next");
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Vercel injects the Live toolbar + feedback widget (vercel.live, Pusher
// realtime) on preview/development deployments only — never in production. Allow
// it there so it isn't CSP-blocked, while keeping production's CSP strict.
const vercelLive = !!process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production";
const productionBuild = process.env.NODE_ENV === "production";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${productionBuild ? "" : " 'unsafe-eval'"} https://va.vercel-scripts.com${vercelLive ? " https://vercel.live" : ""}`,
  `style-src 'self' 'unsafe-inline'${vercelLive ? " https://vercel.live" : ""}`,
  `img-src 'self' data: blob: https://*.supabase.co${vercelLive ? " https://vercel.live https://vercel.com" : ""}`,
  // Listening audio comes from Supabase; speaking-answer replay uses a local
  // blob: URL. Both must be explicit or CSP blocks the <audio> load in-browser.
  "media-src 'self' blob: https://*.supabase.co",
  `font-src 'self' data:${vercelLive ? " https://vercel.live https://assets.vercel.com" : ""}`,
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://openrouter.ai${vercelLive ? " https://vercel.live wss://ws-us3.pusher.com https://*.pusher.com" : ""}`,
  ...(vercelLive ? ["frame-src https://vercel.live"] : []),
  "frame-ancestors 'none'",
  "object-src 'none'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(productionBuild ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Strict-Transport-Security",
    // Vercel serves the app over HTTPS only; tell browsers to refuse HTTP for 2
    // years incl. subdomains. Safe because there is no HTTP-only surface.
    value: "max-age=63072000; includeSubDomains",
  },
  // microphone=(self) lets the Speaking feature call getUserMedia and trigger the
  // browser's mic permission prompt; microphone=() would block it before any prompt.
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
  { key: "Content-Security-Policy", value: csp },
];

const nextConfig = {
  // Workflow's Vercel authentication helper reads its own package path. Keep
  // these Node-only packages external so Next page-data workers do not erase
  // require.main/process.argv while bundling them (notably on Windows/Node 24).
  serverExternalPackages: ["@vercel/oidc", "@vercel/cli-config", "xdg-app-paths"],
  // Keep already-visited pages in the client router cache so switching back to a
  // tab reuses its rendered output instead of refetching from the server. Every
  // mutation that changes dashboard data already calls revalidatePath(), which
  // busts this cache, so there is no stale-data risk within the app.
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
    // Speaking sends each recorded answer to a server action as base64. A ~1-min
    // Part 2 long turn (opus) can exceed the default 1MB action body limit.
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
  async headers() {
    const immutableCache = {
      key: "Cache-Control",
      value: "public, max-age=31536000, immutable",
    };
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Filename-versioned static assets — safe to cache forever, and this
      // fixes Lighthouse's "efficient cache lifetimes" warning.
      { source: "/mascot/:path*", headers: [immutableCache] },
      { source: "/learn/news/:path*", headers: [immutableCache] },
      { source: "/icons/:path*", headers: [immutableCache] },
      { source: "/logo-emblem-v4-192.webp", headers: [immutableCache] },
    ];
  },
};

module.exports = withWorkflow(withNextIntl(nextConfig));
