import "server-only";
import { createHmac } from "crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

const MIN_CAP = (() => {
  const raw = Number(process.env.AUTH_RATE_LIMIT_PER_MINUTE);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 5;
})();

const HOUR_CAP = (() => {
  const raw = Number(process.env.AUTH_RATE_LIMIT_PER_HOUR);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 20;
})();

const HASH_SECRET =
  process.env.AUTH_RATE_LIMIT_SALT?.trim() ||
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  "nexus-local-development-only";

export interface AuthQuotaResult {
  allowed: boolean;
  reason: "minute_cap" | "hour_cap" | "invalid_key" | "quota_check_failed" | null;
}

interface AuthQuotaRow {
  allowed: boolean;
  minute_count: number;
  hour_count: number;
  reason: string | null;
}

async function deriveClientKey(): Promise<string | null> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const realIp = h.get("x-real-ip");
  const raw = (forwarded?.split(",")[0] ?? realIp ?? "").trim();
  if (!raw) return null;
  return createHmac("sha256", HASH_SECRET).update(raw).digest("hex");
}

export async function consumeAuthQuota(): Promise<AuthQuotaResult> {
  try {
    const clientKey = await deriveClientKey();
    if (!clientKey) {
      return { allowed: false, reason: "quota_check_failed" };
    }

    // This RPC is deliberately service-role-only. Anonymous callers must go
    // through these server actions instead of incrementing arbitrary counters
    // directly through PostgREST.
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("consume_auth_quota", {
      p_client_key: clientKey,
      p_minute_cap: MIN_CAP,
      p_hour_cap: HOUR_CAP,
    });

    if (error) {
      return { allowed: false, reason: "quota_check_failed" };
    }

    const row: AuthQuotaRow | undefined = Array.isArray(data) ? data[0] : data;
    if (!row) return { allowed: false, reason: "quota_check_failed" };

    const reason =
      row.reason === "minute_cap" || row.reason === "hour_cap" || row.reason === "invalid_key"
        ? row.reason
        : null;

    return { allowed: Boolean(row.allowed), reason };
  } catch {
    return { allowed: false, reason: "quota_check_failed" };
  }
}

export function authQuotaErrorMessage(result: AuthQuotaResult): string {
  if (result.reason === "minute_cap") {
    return `Too many attempts. Wait a minute and try again (limit: ${MIN_CAP}/min).`;
  }
  if (result.reason === "hour_cap") {
    return `Too many attempts from this network. Try again in an hour (limit: ${HOUR_CAP}/hr).`;
  }
  return "Could not verify rate limit. Try again.";
}
