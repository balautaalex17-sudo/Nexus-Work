"use client";

import { useEffect } from "react";

// Registers the service worker in production only (so `next dev` HMR is never
// served from a cache). Registration failure is non-fatal — the app works fine
// without the SW; it just loses offline support and precaching. Mounted once in
// the root layout.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* non-fatal */
      });
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
      return () => window.removeEventListener("load", register);
    }
  }, []);

  return null;
}
