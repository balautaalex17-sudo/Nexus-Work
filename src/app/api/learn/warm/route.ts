import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFeed } from "@/lib/teaching/news/feed";
import { warmArticles, prewarmLearnLanguage } from "@/lib/teaching/news/warm";
import { warmDisabled } from "@/lib/teaching/news/warmGuards";
import { predictOpens } from "@/lib/teaching/news/predictOpens";
import { nativeLangFromProfile } from "@/lib/teaching/nativeLang";
import { LEARN_LANGUAGES, normalizeLearnLang } from "@/lib/teaching/language";
import { levelForLanguage, tuningForLanguage } from "@/lib/teaching/articleProfiles";

// Instant Learn cron topper (spec §5): once daily (Vercel Hobby caps crons at
// once/day — an hourly schedule is REJECTED at deploy and silently produces no
// deployment), refresh each recently-active learner's anchor-topic feed and
// pre-warm its top items at their level/content-language/L1, so even the day's
// first visit is instant. Public to middleware; enforces CRON_SECRET here.
// Crons run on PRODUCTION only; on a preview, call manually with the secret.

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ACTIVE_DAYS = 7;
const USER_CAP = 20; // bounded run; budget + locks bound spend further
const WARM_PER_USER = 3;
const ALT_LANG_USER_CAP = 5; // F2: only the first few users also get their OTHER languages banked

interface ProfRow {
  id: string;
  cefr_level: string | null;
  native_language: string | null;
  ui_language: string | null;
  preferences: {
    learn?: {
      topic?: string;
      contentLanguage?: string;
      levelByLanguage?: Record<string, unknown>;
      articleTuningByLanguage?: Record<string, unknown>;
    };
  } | null;
}

export async function GET(req: Request) {
  // Fail CLOSED: a missing CRON_SECRET must not leave this public route open
  // (both cron routes are in the middleware publicPrefixes). No secret => 401.
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (warmDisabled()) return NextResponse.json({ ok: true, disabled: true });

  const admin = createAdminClient();
  const sinceIso = new Date(Date.now() - ACTIVE_DAYS * 24 * 60 * 60 * 1000).toISOString();

  // Recently-active learners (any teaching session in the window), deduped.
  const { data: sessions } = await admin
    .from("teaching_sessions")
    .select("user_id, started_at")
    .gte("started_at", sinceIso)
    .order("started_at", { ascending: false })
    .limit(500)
    .returns<{ user_id: string; started_at: string }[]>();
  const userIds = [...new Set((sessions ?? []).map((s) => s.user_id))].slice(0, USER_CAP);

  let warmed = 0;
  for (let i = 0; i < userIds.length; i++) {
    const userId = userIds[i];
    try {
      const { data: prof } = await admin
        .from("profiles")
        .select("id, cefr_level, native_language, ui_language, preferences")
        .eq("id", userId)
        .maybeSingle<ProfRow>();
      const anchor = prof?.preferences?.learn?.topic?.trim();
      if (!anchor) continue;
      const learn = prof?.preferences?.learn;
      const language = normalizeLearnLang(learn?.contentLanguage);
      const level = levelForLanguage(language, learn?.levelByLanguage, prof?.cefr_level);
      const tuning = tuningForLanguage(language, learn?.articleTuningByLanguage);
      // Cron has no request locale — the shared request-free tiers only.
      const l1 = nativeLangFromProfile(prof?.native_language, prof?.ui_language);

      // Bank-first getFeed; when the bank is thin the cold path runs HERE, in
      // the cron, off any user's clock. (after() also works in route handlers,
      // so getFeed's own staleness top-up still fires when the feed is merely
      // stale-but-viable.)
      const feed = await getFeed(anchor, level, language, { tuning });
      if (feed.length === 0) continue;
      const ids = predictOpens(
        feed.map((a, i) => ({ id: a.id, index: i, topic: a.sourceTopic ?? "", hasPhoto: Boolean(a.image) })),
        { anchorTopic: anchor, affinityTopics: [] },
        WARM_PER_USER,
      );
      await warmArticles(ids, l1); // synchronous here — the cron IS the background
      warmed += ids.length;

      // F2: also bank this learner's OTHER content languages, bounded to the
      // first few users — peek-first in prewarmLearnLanguage makes this ~free
      // on days the cells are already banked; budget + locks bound cold bursts.
      if (i < ALT_LANG_USER_CAP) {
        for (const alt of LEARN_LANGUAGES) {
          if (alt.code === language) continue;
          const altLevel = levelForLanguage(alt.code, learn?.levelByLanguage, prof?.cefr_level);
          const altTuning = tuningForLanguage(alt.code, learn?.articleTuningByLanguage);
          await prewarmLearnLanguage(alt.code, [anchor], altLevel, l1, altTuning);
        }
      }
    } catch (error) {
      console.error("[warm] cron user failed", userId, error);
    }
  }

  return NextResponse.json({ ok: true, users: userIds.length, warmed });
}
