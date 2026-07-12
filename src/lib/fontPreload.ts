// Latin .p.woff2 slices of the two above-the-fold families, preloaded manually
// because next/font emits no <link rel="preload"> on this dynamic root layout
// (verified: zero as="font" links in served HTML). Hashes are content-hashes of
// the Google font files — they rot ONLY if Google revs the font; the postbuild
// check (scripts/check-font-preload.mjs) fails the build when that happens.
export const PRELOAD_FONTS = [
  "/_next/static/media/af4bf8399d1aacdf-s.p.woff2", // Fraunces normal, latin
  "/_next/static/media/ee40bb094c99a29a-s.p.woff2", // Nunito normal, latin
];
