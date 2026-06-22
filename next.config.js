/** @type {import('next').NextConfig} */

const createNextIntlPlugin = require("next-intl/plugin");
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  // Listening audio is served from the Supabase Storage CDN; without media-src
  // it falls back to default-src 'self' and the browser blocks every <audio> load.
  "media-src 'self' https://*.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://openrouter.ai",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // microphone=(self) lets the Speaking feature call getUserMedia and trigger the
  // browser's mic permission prompt; microphone=() would block it before any prompt.
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
  { key: "Content-Security-Policy", value: csp },
];

const nextConfig = {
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
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

module.exports = withNextIntl(nextConfig);
