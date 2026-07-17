import { FatalError } from "workflow";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchAndStoreFeed } from "@/lib/teaching/news/feed";
import {
  DEFAULT_ARTICLE_TUNING,
  levelForLanguage,
  tuningForLanguage,
  type ArticleTuning,
} from "@/lib/teaching/articleProfiles";
import { normalizeLearnLang } from "@/lib/teaching/language";

export interface DailyNewsWorkflowInput {
  editionKey: string;
  editionDate: string;
  timezone: string;
  generationVersion: string;
  attemptToken: string;
  correlationId: string;
}

interface EditionCell {
  topic: string;
  level: string;
  language: string;
  tuning: ArticleTuning;
}

interface ProfileRow {
  cefr_level: string | null;
  preferences: {
    learn?: {
      topic?: string;
      contentLanguage?: string;
      levelByLanguage?: Record<string, unknown>;
      articleTuningByLanguage?: Record<string, unknown>;
    };
  } | null;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function editionHeartbeat(
  input: DailyNewsWorkflowInput,
  stage: string,
  durationMs: number | null = null,
  details: Record<string, unknown> = {},
) {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("heartbeat_news_edition", {
    p_edition_key: input.editionKey,
    p_attempt_token: input.attemptToken,
    p_stage: stage,
    p_duration_ms: durationMs,
    p_details: details,
  });
  if (error) throw error;
  if (data !== true) throw new FatalError("STALE_OR_EXPIRED_EDITION_ATTEMPT");
}

function cellKey(cell: EditionCell) {
  return `${cell.topic}|${cell.level}|${cell.language}|${cell.tuning.length}|${cell.tuning.difficulty}`;
}

async function buildEditionPlanStep(input: DailyNewsWorkflowInput): Promise<EditionCell[]> {
  "use step";
  const startedAt = Date.now();
  const admin = createAdminClient();
  const cells = new Map<string, EditionCell>();
  const add = (cell: EditionCell) => cells.set(cellKey(cell), cell);

  // Common editions exist even before a learner has an activity history.
  for (const topic of ["world", "technology", "science"]) {
    for (const level of ["B1", "C1", "C2"]) {
      add({ topic, level, language: "en", tuning: { ...DEFAULT_ARTICLE_TUNING } });
    }
  }

  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const { data: sessions, error: sessionError } = await admin
    .from("teaching_sessions")
    .select("user_id, started_at")
    .gte("started_at", since)
    .order("started_at", { ascending: false })
    .limit(500)
    .returns<{ user_id: string; started_at: string }[]>();
  if (sessionError) throw sessionError;
  const userIds = [...new Set((sessions ?? []).map((row) => row.user_id))].slice(0, 30);
  if (userIds.length > 0) {
    const { data: profiles, error: profileError } = await admin
      .from("profiles")
      .select("cefr_level, preferences")
      .in("id", userIds)
      .returns<ProfileRow[]>();
    if (profileError) throw profileError;
    for (const profile of profiles ?? []) {
      const learn = profile.preferences?.learn;
      const topic = learn?.topic?.trim().toLowerCase();
      if (!topic) continue;
      const language = normalizeLearnLang(learn?.contentLanguage);
      add({
        topic,
        language,
        level: levelForLanguage(language, learn?.levelByLanguage, profile.cefr_level),
        tuning: tuningForLanguage(language, learn?.articleTuningByLanguage),
      });
    }
  }

  const plan = [...cells.values()].slice(0, 24);
  const { error: updateError } = await admin
    .from("news_editions")
    .update({ planned_cells: plan, updated_at: new Date().toISOString() })
    .eq("edition_key", input.editionKey)
    .eq("attempt_token", input.attemptToken);
  if (updateError) throw updateError;
  await editionHeartbeat(input, "plan_ready", Date.now() - startedAt, { cellCount: plan.length });
  return plan;
}
buildEditionPlanStep.maxRetries = 1;

async function refreshEditionCellStep(
  input: DailyNewsWorkflowInput,
  cell: EditionCell,
  index: number,
): Promise<number> {
  "use step";
  const startedAt = Date.now();
  await editionHeartbeat(input, `refreshing_cell_${index + 1}`);
  const articles = await fetchAndStoreFeed(
    cell.topic,
    cell.level,
    cell.language,
    new Set(),
    undefined,
    cell.tuning,
    input.editionKey,
  );
  if (articles.length === 0) {
    throw new Error(`EMPTY_NEWS_SOURCE:${cell.topic}:${cell.level}:${cell.language}`);
  }
  await editionHeartbeat(input, `cell_${index + 1}_ready`, Date.now() - startedAt, {
    topic: cell.topic,
    level: cell.level,
    language: cell.language,
    articleCount: articles.length,
  });
  return articles.length;
}
refreshEditionCellStep.maxRetries = 1;

async function publishEditionStep(input: DailyNewsWorkflowInput): Promise<number> {
  "use step";
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("publish_news_edition", {
    p_edition_key: input.editionKey,
    p_attempt_token: input.attemptToken,
  });
  if (error) throw error;
  if (data !== true) throw new FatalError("EDITION_ATOMIC_PUBLICATION_REJECTED");
  const { data: edition } = await admin
    .from("news_editions")
    .select("article_count")
    .eq("edition_key", input.editionKey)
    .single<{ article_count: number }>();
  return edition?.article_count ?? 0;
}
publishEditionStep.maxRetries = 1;

async function failEditionStep(input: DailyNewsWorkflowInput, errorText: string): Promise<void> {
  "use step";
  const admin = createAdminClient();
  const code = errorText.startsWith("EMPTY_NEWS_SOURCE") ? "EMPTY_NEWS_SOURCE" : "EDITION_REFRESH_FAILED";
  const { error } = await admin.rpc("fail_news_edition", {
    p_edition_key: input.editionKey,
    p_attempt_token: input.attemptToken,
    p_error_code: code,
    p_error_message: errorText,
  });
  if (error) throw error;
}
failEditionStep.maxRetries = 2;

export async function refreshDailyNewsWorkflow(input: DailyNewsWorkflowInput) {
  "use workflow";
  try {
    const plan = await buildEditionPlanStep(input);
    let generated = 0;
    for (let index = 0; index < plan.length; index += 1) {
      generated += await refreshEditionCellStep(input, plan[index], index);
    }
    const published = await publishEditionStep(input);
    return { status: "published" as const, generated, published };
  } catch (error) {
    await failEditionStep(input, message(error));
    return { status: "failed" as const, error: message(error) };
  }
}
