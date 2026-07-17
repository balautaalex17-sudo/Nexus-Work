import { NextResponse } from "next/server";
import { start } from "workflow/api";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  NEWS_EDITION_VERSION,
  NEWS_TIMEZONE,
  editionDate,
  newsEditionKey,
} from "@/lib/teaching/news/generation";
import { warmDisabled } from "@/lib/teaching/news/warmGuards";
import { refreshDailyNewsWorkflow } from "@/workflows/daily-news";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface BeginEditionRow {
  should_start: boolean;
  edition_status: string;
  attempt_token: string;
  correlation_id: string;
}

async function authorized(req: Request): Promise<boolean> {
  const authorization = req.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return false;
  if (process.env.CRON_SECRET && token === process.env.CRON_SECRET) return true;
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("verify_news_scheduler_token", { p_token: token });
  return !error && data === true;
}

async function dispatch(req: Request) {
  if (!(await authorized(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (warmDisabled()) return NextResponse.json({ ok: true, disabled: true });

  const now = new Date();
  const key = newsEditionKey(now);
  const date = editionDate(now);
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("begin_news_edition", {
    p_edition_key: key,
    p_edition_date: date,
    p_timezone: NEWS_TIMEZONE,
    p_generation_version: NEWS_EDITION_VERSION,
    p_planned_cells: [],
  });
  if (error) {
    console.error("[news-edition] claim failed", { editionKey: key, error: error.message });
    return NextResponse.json({ error: "edition_claim_failed" }, { status: 503 });
  }
  const claim = (data as BeginEditionRow[] | null)?.[0];
  if (!claim) return NextResponse.json({ error: "edition_claim_missing" }, { status: 503 });

  if (!claim.should_start) {
    return NextResponse.json({
      ok: true,
      editionKey: key,
      status: claim.edition_status,
      deduplicated: true,
      correlationId: claim.correlation_id,
    });
  }

  try {
    const run = await start(refreshDailyNewsWorkflow, [
      {
        editionKey: key,
        editionDate: date,
        timezone: NEWS_TIMEZONE,
        generationVersion: NEWS_EDITION_VERSION,
        attemptToken: claim.attempt_token,
        correlationId: claim.correlation_id,
      },
    ]);
    const { error: attachError } = await admin
      .from("news_editions")
      .update({ workflow_run_id: run.runId, updated_at: new Date().toISOString() })
      .eq("edition_key", key)
      .eq("attempt_token", claim.attempt_token)
      .eq("workflow_run_id", "starting");
    if (attachError) throw attachError;
    return NextResponse.json(
      {
        ok: true,
        accepted: true,
        editionKey: key,
        status: "starting",
        correlationId: claim.correlation_id,
      },
      { status: 202 },
    );
  } catch (startError) {
    await admin.rpc("fail_news_edition", {
      p_edition_key: key,
      p_attempt_token: claim.attempt_token,
      p_error_code: "WORKFLOW_START_FAILED",
      p_error_message: startError instanceof Error ? startError.message : String(startError),
    });
    return NextResponse.json({ error: "workflow_start_failed" }, { status: 503 });
  }
}

export async function GET(req: Request) {
  return dispatch(req);
}

export async function POST(req: Request) {
  return dispatch(req);
}
