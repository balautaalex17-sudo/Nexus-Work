import "server-only";

import { start } from "workflow/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { ARTICLE_GENERATION_VERSION } from "./generation";
import type { NewsArticleJob } from "./jobTypes";
import { generateNewsArticleWorkflow } from "@/workflows/news-article";

interface RequestJobRow {
  job_id: string;
  attempt_token: string;
  job_status: NewsArticleJob["status"];
  job_stage: string;
  should_start: boolean;
  correlation_id: string;
}

interface JobRow {
  id: string;
  article_id: string;
  status: NewsArticleJob["status"];
  stage: string;
  correlation_id: string;
  request_count: number;
  retry_count: number;
  preview: NewsArticleJob["preview"];
  error_code: string | null;
  error_message: string | null;
  retryable: boolean;
  heartbeat_at: string;
  deadline_at: string;
  published_at: string | null;
}

const JOB_SELECT =
  "id, article_id, status, stage, correlation_id, request_count, retry_count, preview, error_code, error_message, retryable, heartbeat_at, deadline_at, published_at";

function publicJob(row: JobRow): NewsArticleJob {
  return {
    id: row.id,
    articleId: row.article_id,
    status: row.status,
    stage: row.stage,
    correlationId: row.correlation_id,
    requestCount: row.request_count,
    retryCount: row.retry_count,
    preview: row.preview,
    errorCode: row.error_code,
    errorMessage: row.error_message,
    retryable: row.retryable,
    heartbeatAt: row.heartbeat_at,
    deadlineAt: row.deadline_at,
    publishedAt: row.published_at,
  };
}

export async function getArticleJob(jobId: string): Promise<NewsArticleJob | null> {
  const admin = createAdminClient();
  await admin.rpc("expire_stale_news_article_job", { p_job_id: jobId });
  const { data, error } = await admin
    .from("news_article_jobs")
    .select(JOB_SELECT)
    .eq("id", jobId)
    .maybeSingle<JobRow>();
  if (error) throw error;
  return data ? publicJob(data) : null;
}

export async function requestArticleGeneration(
  articleId: string,
  userId: string,
  retryFailed = false,
): Promise<NewsArticleJob> {
  const requestedAt = Date.now();
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("request_news_article_job", {
    p_article_id: articleId,
    p_generation_version: ARTICLE_GENERATION_VERSION,
    p_requested_by: userId,
    p_retry_failed: retryFailed,
  });
  if (error) throw error;
  const claim = (data as RequestJobRow[] | null)?.[0];
  if (!claim) throw new Error("ARTICLE_JOB_CLAIM_FAILED");
  console.info("[news-generation]", {
    correlationId: claim.correlation_id,
    jobId: claim.job_id,
    stage: "job_claimed",
    shouldStart: claim.should_start,
    durationMs: Date.now() - requestedAt,
  });

  if (claim.should_start) {
    const workflowStartedAt = Date.now();
    try {
      const run = await start(generateNewsArticleWorkflow, [
        {
          jobId: claim.job_id,
          articleId,
          attemptToken: claim.attempt_token,
          correlationId: claim.correlation_id,
        },
      ]);
      const { error: attachError } = await admin
        .from("news_article_jobs")
        .update({ workflow_run_id: run.runId, updated_at: new Date().toISOString() })
        .eq("id", claim.job_id)
        .eq("attempt_token", claim.attempt_token)
        .eq("workflow_run_id", "starting");
      if (attachError) throw attachError;
      console.info("[news-generation]", {
        correlationId: claim.correlation_id,
        jobId: claim.job_id,
        stage: "workflow_accepted",
        durationMs: Date.now() - workflowStartedAt,
      });
    } catch (startError) {
      await admin.rpc("fail_news_article_job", {
        p_job_id: claim.job_id,
        p_attempt_token: claim.attempt_token,
        p_error_code: "WORKFLOW_START_FAILED",
        p_error_message: startError instanceof Error ? startError.message : String(startError),
        p_retryable: true,
      });
    }
  }

  const job = await getArticleJob(claim.job_id);
  if (!job) throw new Error("ARTICLE_JOB_NOT_FOUND_AFTER_CLAIM");
  return job;
}
