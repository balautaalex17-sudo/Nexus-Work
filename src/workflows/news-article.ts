import { FatalError, getStepMetadata } from "workflow";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchArticleContext } from "@/lib/teaching/news/enrich";
import { levelArticleBody, type LeveledBody } from "@/lib/teaching/news/leveling";
import {
  assembleLongArticle,
  enrichLongArticle,
  generateLongArticlePlan,
  generateLongArticleSection,
  validateLongArticleCore,
  type GeneratedLongSection,
  type GenerationSource,
  type LongArticlePlan,
} from "@/lib/teaching/news/generation";
import { generationModelFor } from "@/lib/gemini/client";
import { normalizeArticleTuning } from "@/lib/teaching/articleProfiles";
import { learnLangName } from "@/lib/teaching/language";

export interface NewsArticleWorkflowInput {
  jobId: string;
  articleId: string;
  attemptToken: string;
  correlationId: string;
}

interface ArticleRow {
  id: string;
  level: string;
  title: string;
  source_url: string | null;
  body: {
    raw_title?: string;
    raw_description?: string;
    language?: string;
    length_adjustment?: number;
    difficulty_adjustment?: number;
  } | null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function heartbeat(
  input: NewsArticleWorkflowInput,
  stage: string,
  durationMs: number | null = null,
  providerAttempts = 0,
  preview: Record<string, unknown> | null = null,
  details: Record<string, unknown> = {},
): Promise<void> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("heartbeat_news_article_job", {
    p_job_id: input.jobId,
    p_attempt_token: input.attemptToken,
    p_stage: stage,
    p_duration_ms: durationMs,
    p_provider_attempts: providerAttempts,
    p_preview: preview,
    p_details: details,
  });
  if (error) throw error;
  if (data !== true) throw new FatalError("STALE_OR_EXPIRED_JOB_ATTEMPT");
}

async function loadArticleStep(input: NewsArticleWorkflowInput): Promise<GenerationSource> {
  "use step";
  const startedAt = Date.now();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("leveled_articles")
    .select("id, level, title, source_url, body")
    .eq("id", input.articleId)
    .maybeSingle<ArticleRow>();
  if (error) throw error;
  if (!data) throw new FatalError("ARTICLE_NOT_FOUND");
  const body = data.body ?? {};
  const sourceContext = await fetchArticleContext(
    data.source_url,
    data.level === "C1" || data.level === "C2" ? 1_000 : 7_000,
  );
  const source: GenerationSource = {
    title: body.raw_title ?? data.title,
    description: body.raw_description ?? "",
    sourceContext,
    level: data.level,
    language: body.language ?? "en",
    tuning: normalizeArticleTuning({
      length: body.length_adjustment,
      difficulty: body.difficulty_adjustment,
    }),
    correlationId: input.correlationId,
  };
  await heartbeat(input, "source_retrieved", Date.now() - startedAt, 0, null, {
    sourceChars: sourceContext?.length ?? 0,
  });
  return source;
}
loadArticleStep.maxRetries = 1;

async function planLongArticleStep(
  input: NewsArticleWorkflowInput,
  source: GenerationSource,
): Promise<LongArticlePlan> {
  "use step";
  const startedAt = Date.now();
  await heartbeat(input, "constructing_plan", null, 0);
  const plan = await generateLongArticlePlan(source);
  await heartbeat(input, "plan_ready", Date.now() - startedAt, 0, null, {
    sectionCount: plan.sections.length,
    plannedWords: plan.sections.reduce((sum, section) => sum + section.targetWords, 0),
  });
  return plan;
}
planLongArticleStep.maxRetries = 0;

async function generateLongSectionStep(
  input: NewsArticleWorkflowInput,
  source: GenerationSource,
  plan: LongArticlePlan,
  sectionIndex: number,
): Promise<GeneratedLongSection> {
  "use step";
  const { attempt } = getStepMetadata();
  const stage = `section_${sectionIndex + 1}_generated`;
  const startedAt = Date.now();
  await heartbeat(input, `generating_section_${sectionIndex + 1}`, null, 1);
  const section = await generateLongArticleSection(
    source,
    plan,
    sectionIndex,
    Math.max(0, attempt - 1),
  );
  const preview =
    sectionIndex === 0
      ? { title: plan.title, heading: section.heading, paragraphs: section.paragraphs }
      : null;
  await heartbeat(input, stage, Date.now() - startedAt, 0, preview, {
    wordCount: section.wordCount,
  });
  return section;
}
generateLongSectionStep.maxRetries = 0;

async function validateLongArticleStep(
  input: NewsArticleWorkflowInput,
  source: GenerationSource,
  plan: LongArticlePlan,
  sections: GeneratedLongSection[],
): Promise<LeveledBody> {
  "use step";
  const startedAt = Date.now();
  await heartbeat(input, "validating_article");
  const assembled = assembleLongArticle(plan, sections);
  const validated = await validateLongArticleCore(source, assembled);
  await heartbeat(input, "article_validated", Date.now() - startedAt, 0, null, {
    wordCount: validated.wordCount,
  });
  return validated.article;
}
validateLongArticleStep.maxRetries = 0;

async function generateStandardArticleStep(
  input: NewsArticleWorkflowInput,
  source: GenerationSource,
): Promise<LeveledBody> {
  "use step";
  const { attempt } = getStepMetadata();
  const startedAt = Date.now();
  await heartbeat(input, "generating_article", null, 1);
  const article = await levelArticleBody(
    { title: source.title, description: source.description },
    source.level,
    learnLangName(source.language),
    generationModelFor(Math.max(0, attempt - 1)),
    { tuning: source.tuning, sourceContext: source.sourceContext },
  );
  await heartbeat(input, "article_validated", Date.now() - startedAt);
  return article;
}
generateStandardArticleStep.maxRetries = 1;

async function publishArticleStep(
  input: NewsArticleWorkflowInput,
  article: LeveledBody,
): Promise<void> {
  "use step";
  const startedAt = Date.now();
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("publish_news_article_job", {
    p_job_id: input.jobId,
    p_attempt_token: input.attemptToken,
    p_leveled: article,
    p_stage_timings: {},
  });
  if (error) throw error;
  if (data !== true) throw new FatalError("ATOMIC_PUBLICATION_REJECTED");
  console.info("[news-generation]", {
    correlationId: input.correlationId,
    jobId: input.jobId,
    stage: "published",
    durationMs: Date.now() - startedAt,
  });
}
publishArticleStep.maxRetries = 1;

async function enrichArticleStep(
  input: NewsArticleWorkflowInput,
  source: GenerationSource,
  article: LeveledBody,
): Promise<void> {
  "use step";
  const { attempt } = getStepMetadata();
  const admin = createAdminClient();
  try {
    const enrichment = await enrichLongArticle(source, article, attempt);
    const { error } = await admin.rpc("complete_news_article_enrichment", {
      p_job_id: input.jobId,
      p_attempt_token: input.attemptToken,
      p_enrichment: enrichment,
      p_error: null,
    });
    if (error) throw error;
  } catch (error) {
    await admin.rpc("complete_news_article_enrichment", {
      p_job_id: input.jobId,
      p_attempt_token: input.attemptToken,
      p_enrichment: null,
      p_error: errorMessage(error),
    });
  }
}
enrichArticleStep.maxRetries = 1;

async function markStandardEnrichmentCompleteStep(input: NewsArticleWorkflowInput): Promise<void> {
  "use step";
  const admin = createAdminClient();
  const { error } = await admin.rpc("complete_news_article_enrichment", {
    p_job_id: input.jobId,
    p_attempt_token: input.attemptToken,
    p_enrichment: null,
    p_error: null,
  });
  if (error) throw error;
}
markStandardEnrichmentCompleteStep.maxRetries = 0;

async function failArticleStep(input: NewsArticleWorkflowInput, errorText: string): Promise<void> {
  "use step";
  const admin = createAdminClient();
  const code = /timeout|within \d+ seconds/i.test(errorText)
    ? "MODEL_TIMEOUT"
    : /token limit|truncat/i.test(errorText)
      ? "MODEL_TRUNCATED"
      : /validat/i.test(errorText)
        ? "VALIDATION_FAILED"
        : "GENERATION_FAILED";
  const { error } = await admin.rpc("fail_news_article_job", {
    p_job_id: input.jobId,
    p_attempt_token: input.attemptToken,
    p_error_code: code,
    p_error_message: errorText,
    p_retryable: true,
  });
  if (error) throw error;
}
failArticleStep.maxRetries = 2;

export async function generateNewsArticleWorkflow(input: NewsArticleWorkflowInput) {
  "use workflow";
  try {
    const source = await loadArticleStep(input);
    if (source.level === "C1" || source.level === "C2") {
      const plan = await planLongArticleStep(input, source);
      const sections = await Promise.all(
        plan.sections.map((_section, index) =>
          generateLongSectionStep(input, source, plan, index),
        ),
      );
      const article = await validateLongArticleStep(input, source, plan, sections);
      await publishArticleStep(input, article);
      await enrichArticleStep(input, source, article);
    } else {
      const article = await generateStandardArticleStep(input, source);
      await publishArticleStep(input, article);
      await markStandardEnrichmentCompleteStep(input);
    }
    return { status: "published" as const, articleId: input.articleId };
  } catch (error) {
    await failArticleStep(input, errorMessage(error));
    return { status: "failed" as const, articleId: input.articleId };
  }
}
