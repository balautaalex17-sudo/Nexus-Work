import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupportedLocale } from "@/i18n/config";
import { selectPushTrigger, type PushTrigger } from "@/lib/teaching/retention/pushTriggers";
import { getDueReviewCount } from "@/lib/teaching/graph/knownWords";
import { sendPush, type PushPayload } from "@/lib/teaching/push/send";

// Web Push dispatch (Phase F / U11). Vercel Cron hits this DAILY at 17:00 UTC
// (see vercel.json — the Hobby plan caps crons at once/day; an hourly schedule is
// rejected at deploy). 17:00 UTC ~ evening in the target (Europe/Bucharest), so
// the streak-at-risk evening window fires there. Sends each opted-in subscriber
// the SINGLE honest notification they are due, respecting the per-day cap + quiet
// hours in their own timezone (the pure selectPushTrigger logic). Dead endpoints
// are pruned. Public to middleware but enforces CRON_SECRET here. Crons only run
// on the PRODUCTION deployment; on a preview, call it manually with the secret.

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function hourInTimezone(tz: string | null): number {
  try {
    const h = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: tz || "UTC",
    }).format(new Date());
    return parseInt(h, 10) % 24;
  } catch {
    return new Date().getUTCHours();
  }
}

const URL_BY_TRIGGER: Record<PushTrigger, string> = {
  "streak-at-risk": "/learn",
  "reviews-due": "/learn/review",
  "win-back": "/learn",
};

type PushCopy = Record<PushTrigger, { title: string; body: string }>;

// Notifications are localized to each subscriber's stored interface language
// (profiles.ui_language), NOT the request context (a cron has no cookie). The
// getRequestConfig resolver ignores an explicit locale, so read the catalog
// directly (same dynamic-import pattern as src/i18n/request.ts), falling back to
// English for missing/unsupported locales. Module imports are cached per path.
async function pushCopyFor(locale: string | null | undefined): Promise<PushCopy> {
  const loc = isSupportedLocale(locale) ? locale : "en";
  try {
    return (await import(`../../../../../messages/${loc}/learn.json`)).default.push as PushCopy;
  } catch {
    return (await import(`../../../../../messages/en/learn.json`)).default.push as PushCopy;
  }
}

interface SubRow {
  id: string;
  user_id: string;
  subscription: unknown;
  timezone: string | null;
  sent_today_count: number;
  sent_day: string | null;
}

interface EngRow {
  streak_current: number;
  last_active_day: string | null;
}

export async function GET(req: Request) {
  // Fail CLOSED: a missing CRON_SECRET must not leave this public route open
  // (both cron routes are in the middleware publicPrefixes). No secret => 401.
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);

  // Bounded run: 3 queries/row inside maxDuration=60s, so cap the batch rather
  // than silently truncate mid-list as subscriptions grow. Raise + paginate if
  // the subscriber base ever approaches this.
  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("id, user_id, subscription, timezone, sent_today_count, sent_day")
    .limit(1000)
    .returns<SubRow[]>();

  let sent = 0;
  let expired = 0;
  for (const s of subs ?? []) {
    const [{ data: eng }, due, { data: prof }] = await Promise.all([
      admin
        .from("teaching_engagement")
        .select("streak_current, last_active_day")
        .eq("user_id", s.user_id)
        .maybeSingle<EngRow>(),
      getDueReviewCount(admin, s.user_id, new Date()),
      admin
        .from("profiles")
        .select("ui_language")
        .eq("id", s.user_id)
        .maybeSingle<{ ui_language: string | null }>(),
    ]);

    const sentToday = s.sent_day === today ? s.sent_today_count : 0;
    const trigger = selectPushTrigger({
      optedIn: true,
      hasSessionToday: eng?.last_active_day === today,
      streakCurrent: eng?.streak_current ?? 0,
      dueReviews: due,
      lastActiveDay: eng?.last_active_day ?? null,
      today,
      localHour: hourInTimezone(s.timezone),
      sentTodayCount: sentToday,
      dailyCap: 1,
      quietStart: 22,
      quietEnd: 8,
    });
    if (!trigger) continue;

    const copy = await pushCopyFor(prof?.ui_language);
    const payload: PushPayload = {
      title: copy[trigger].title,
      body: copy[trigger].body,
      url: URL_BY_TRIGGER[trigger],
    };
    const result = await sendPush(s.subscription, payload);
    if (result === "expired") {
      await admin.from("push_subscriptions").delete().eq("id", s.id);
      expired++;
    } else if (result === "ok") {
      await admin
        .from("push_subscriptions")
        .update({ sent_today_count: sentToday + 1, sent_day: today })
        .eq("id", s.id);
      sent++;
    }
  }

  return NextResponse.json({ ok: true, total: subs?.length ?? 0, sent, expired });
}
