// Latin .p.woff2 slices of the two above-the-fold families. next/font preload
// is disabled so italic and mono faces do not compete with critical CSS and
// these two normal faces. Hashes are content hashes of the Google font files;
// the postbuild check fails if a future font update changes them.
export const PRELOAD_FONTS = [
  "/_next/static/media/af4bf8399d1aacdf-s.woff2", // Fraunces normal, latin
  "/_next/static/media/ee40bb094c99a29a-s.woff2", // Nunito normal, latin
];
