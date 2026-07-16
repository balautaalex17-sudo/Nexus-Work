/* Nexas Work service worker (hand-rolled, no next-pwa).
 *
 * Strategy (deploy-safe + auth-safe by construction):
 *   - Navigations (HTML): NETWORK-FIRST, falling back to the cached /offline
 *     page. HTML is never cache-first, so a new deploy is never blocked by a
 *     stale worker and personal pages aren't served from cache.
 *   - Static assets (/_next/static, icons, fonts, same-origin css/js/img):
 *     CACHE-FIRST under a versioned cache for instant repeat loads.
 *   - BYPASS (network-only, never cached): every non-GET request, all
 *     cross-origin requests (Supabase data + audio CDN, OpenRouter), /auth,
 *     and audio/video — so auth tokens, user data, and AI responses never
 *     enter the cache.
 *
 * Bump CACHE to invalidate the static cache on a breaking change.
 */
const CACHE = "nexus-static-v7";
const OFFLINE_URL = "/offline";
const PRECACHE = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isBypassed(url, request) {
  if (request.method !== "GET") return true;
  // Cross-origin (Supabase data/audio CDN, OpenRouter, etc.) -> always network.
  if (url.origin !== self.location.origin) return true;
  if (url.pathname.startsWith("/auth")) return true;
  // Loader mascot sprites: load natively (never SW cache-first) so the image
  // request carries auth exactly like the document and can't fall back to the
  // hand-drawn SVG on an SSO-gated preview.
  if (url.pathname.startsWith("/mascot/")) return true;
  if (request.destination === "audio" || request.destination === "video") return true;
  return false;
}

function isStaticAsset(url, request) {
  if (url.pathname.startsWith("/_next/static/")) return true;
  if (url.pathname.startsWith("/icons/")) return true;
  const dest = request.destination;
  return dest === "style" || dest === "script" || dest === "font" || dest === "image";
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (isBypassed(url, request)) return; // let the browser do its default

  // Navigations: network-first, offline page as the fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(OFFLINE_URL).then((cached) => cached || Response.error()),
      ),
    );
    return;
  }

  // Static assets: cache-first, populate on miss (only cache OK same-origin).
  if (isStaticAsset(url, request)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
    return;
  }

  // Everything else: default network handling (no caching).
});

// ── Web Push (Teaching Mode re-engagement) ───────────────────────────────────
// Additive: does not touch the fetch/cache strategy above.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = data.title || "Nexas Work";
  const options = {
    body: data.body || "",
    tag: data.tag || "nexus-learn",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    data: { url: data.url || "/learn" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/learn";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          if ("navigate" in client) client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
