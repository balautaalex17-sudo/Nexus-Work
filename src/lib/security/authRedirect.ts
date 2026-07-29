import "server-only";

const PRODUCTION_ORIGIN = "https://nexaswork.com";

interface AuthRedirectOriginInput {
  nodeEnv?: string;
  vercelEnv?: string;
  vercelUrl?: string;
  requestOrigin?: string | null;
}

export function safeAuthRedirectPath(value: string | null | undefined): string {
  if (!value) return "/dashboard";
  return value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\") &&
    !value.includes("\\") &&
    !value.includes("://")
    ? value
    : "/dashboard";
}

function safeOrigin(value: string): URL | null {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function resolveAuthRedirectOrigin({
  nodeEnv,
  vercelEnv,
  vercelUrl,
  requestOrigin,
}: AuthRedirectOriginInput): string {
  if (vercelEnv === "preview" && vercelUrl) {
    const preview = safeOrigin(`https://${vercelUrl.trim()}`);
    if (preview?.hostname.endsWith(".vercel.app")) {
      return preview.origin;
    }
  }

  if (nodeEnv !== "production" && requestOrigin) {
    const local = safeOrigin(requestOrigin);
    if (
      local &&
      (local.hostname === "localhost" ||
        local.hostname === "127.0.0.1" ||
        local.hostname === "[::1]")
    ) {
      return local.origin;
    }
  }

  return PRODUCTION_ORIGIN;
}
