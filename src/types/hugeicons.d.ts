// @hugeicons/core-free-icons ships per-icon subpath JS modules
// (dist/esm/<Name>.js) but no matching per-icon .d.ts files — only the
// combined dist/types/index.d.ts barrel is typed. This wildcard ambient
// declaration covers every "@hugeicons/core-free-icons/<Name>" subpath
// import we use across the app.
declare module "@hugeicons/core-free-icons/*" {
  import type { IconSvgElement } from "@hugeicons/react";

  const icon: IconSvgElement;
  export default icon;
}
