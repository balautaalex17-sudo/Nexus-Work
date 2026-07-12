// Postbuild guard for the manual font preloads in src/lib/fontPreload.ts.
// The preloaded /_next/static/media/*.p.woff2 paths are content-hashed by
// next/font; they only change if Google revs the font files. If that happens,
// this check fails the build with the new expected action instead of silently
// shipping preloads that 404 (wasted requests + no LCP benefit).
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(path.join(root, "src", "lib", "fontPreload.ts"), "utf8");

const hrefs = [...source.matchAll(/["'](\/_next\/static\/media\/[^"']+)["']/g)].map(
  (m) => m[1]
);

if (hrefs.length === 0) {
  console.error("check-font-preload: no /_next/static/media/ paths found in src/lib/fontPreload.ts");
  process.exit(1);
}

let failed = false;
for (const href of hrefs) {
  const file = path.join(root, ".next", "static", "media", path.basename(href));
  if (existsSync(file)) {
    console.log(`check-font-preload: OK ${href}`);
  } else {
    failed = true;
    console.error(
      `check-font-preload: MISSING ${href} — the built font hash changed (Google revved the font). ` +
        `Update PRELOAD_FONTS in src/lib/fontPreload.ts with the new .p.woff2 latin-slice URLs ` +
        `from .next/static/css/*.css (@font-face blocks for Fraunces/Nunito normal, unicode-range u+00??).`
    );
  }
}

process.exit(failed ? 1 : 0);
