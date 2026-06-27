import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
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

const PAYLOADS: Record<PushTrigger, PushPayload> = {
  "streak-at-risk": {
    title: "Your streak is about to slip",
    body: "A 2-minute read keeps it alive.",
    url: "/learn",
  },
  "reviews-due": {
    title: "A few words are ready to stick",
    body: "A quick review brings them back before you forget.",
    url: "/learn/review",
  },
  "win-back": {
    title: "Your next story is ready",
    body: "Pick up where you left off — just a couple of minutes.",
    url: "/learn",
  },
};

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
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }

  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("id, user_id, subscription, timezone, sent_today_count, sent_day")
    .returns<SubRow[]>();

  let sent = 0;
  let expired = 0;
  for (const s of subs ?? []) {
    const [{ data: eng }, due] = await Promise.all([
      admin
        .from("teaching_engagement")
        .select("streak_current, last_active_day")
        .eq("user_id", s.user_id)
        .maybeSingle<EngRow>(),
      getDueReviewCount(admin, s.user_id, new Date()),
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

    const result = await sendPush(s.subscription, PAYLOADS[trigger]);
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
