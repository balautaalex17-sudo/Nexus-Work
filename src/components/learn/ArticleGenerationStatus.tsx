"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  getArticleGenerationStatusAction,
  retryArticleGenerationAction,
} from "@/actions/teaching";
import { createClient } from "@/lib/supabase/client";
import type { NewsArticleJob } from "@/lib/teaching/news/jobTypes";

function stageKey(stage: string) {
  if (/source/i.test(stage)) return "stageSource" as const;
  if (/outline|plan/i.test(stage)) return "stageOutline" as const;
  if (/section|generating_article/i.test(stage)) return "stageSections" as const;
  if (/validat/i.test(stage)) return "stageValidation" as const;
  if (/publish/i.test(stage)) return "stagePublishing" as const;
  return "stageQueued" as const;
}

export function ArticleGenerationStatus({
  articleId,
  initialJob,
}: {
  articleId: string;
  initialJob: NewsArticleJob;
}) {
  const t = useTranslations("learn.reader");
  const router = useRouter();
  const [job, setJob] = useState(initialJob);
  const [retrying, setRetrying] = useState(false);
  const refreshed = useRef(false);
  const mountedAt = useRef(Date.now());
  const refreshRunning = useRef(false);
  const queuedRefresh = useRef<"poll" | "realtime" | null>(null);
  const publishedSignal = useRef(initialJob.status === "published");

  const refreshStatus = useCallback(async function refreshStatusOnce(source: "poll" | "realtime") {
    if (refreshRunning.current) {
      if (source === "realtime" || queuedRefresh.current === null) queuedRefresh.current = source;
      return;
    }

    refreshRunning.current = true;
    try {
      const result = await getArticleGenerationStatusAction(job.id);
      if (!("error" in result)) {
        if (result.job.status === "published") publishedSignal.current = true;
        console.info("[news-client]", {
          correlationId: result.job.correlationId,
          jobId: result.job.id,
          event: "status_received",
          source,
          status: result.job.status,
          stage: result.job.stage,
          elapsedMs: Date.now() - mountedAt.current,
        });
        if (!publishedSignal.current || result.job.status === "published") setJob(result.job);
      }
    } finally {
      refreshRunning.current = false;
      const queuedSource = queuedRefresh.current;
      queuedRefresh.current = null;
      if (queuedSource) void refreshStatusOnce(queuedSource);
    }
  }, [job.id]);

  useEffect(() => {
    if (job.status === "published" && !refreshed.current) {
      refreshed.current = true;
      console.info("[news-client]", {
        correlationId: job.correlationId,
        jobId: job.id,
        event: "final_render_requested",
        elapsedMs: Date.now() - mountedAt.current,
      });
      router.refresh();
    }
  }, [job.status, job.id, job.correlationId, router]);

  useEffect(() => {
    if (job.status === "published" || job.status === "failed") return;
    const supabase = createClient();
    const channel = supabase
      .channel(`news-article-job:${job.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "news_article_jobs", filter: `id=eq.${job.id}` },
        (payload) => {
          if (payload.new.status === "published") {
            publishedSignal.current = true;
            console.info("[news-client]", {
              correlationId: job.correlationId,
              jobId: job.id,
              event: "published_signal_received",
              source: "realtime",
              elapsedMs: Date.now() - mountedAt.current,
            });
            setJob((current) => ({
              ...current,
              status: "published",
              stage: typeof payload.new.stage === "string" ? payload.new.stage : "published",
              publishedAt:
                typeof payload.new.published_at === "string"
                  ? payload.new.published_at
                  : current.publishedAt,
            }));
            return;
          }
          void refreshStatus("realtime");
        },
      )
      .subscribe();
    const poll = window.setInterval(() => void refreshStatus("poll"), 4_000);
    return () => {
      window.clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [job.id, job.status, job.correlationId, refreshStatus]);

  const retry = async () => {
    setRetrying(true);
    const result = await retryArticleGenerationAction(articleId);
    if (!("error" in result)) {
      refreshed.current = false;
      publishedSignal.current = result.job.status === "published";
      setJob(result.job);
    }
    setRetrying(false);
  };

  if (job.status === "failed") {
    return (
      <div role="alert" className="mx-auto max-w-2xl rounded-3xl border border-rose-200 bg-white px-6 py-8 shadow-sm sm:px-10">
        <p className="font-display text-2xl font-bold text-[#2C2C24]">{t("generationFailedTitle")}</p>
        <p className="mt-3 text-sm leading-6 text-[#676256]">
          {job.errorMessage ?? t("unavailableBody")}
        </p>
        <p className="mt-2 font-mono text-xs text-[#8A8579]">Reference: {job.correlationId}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {job.retryable && (
            <button className="begin-button" type="button" disabled={retrying} onClick={() => void retry()}>
              {retrying ? t("generationRetrying") : t("generationRetry")}
            </button>
          )}
          <Link href="/learn" className="inline-flex items-center rounded-full px-5 py-3 text-sm font-semibold text-[#2C2C24] hover:bg-[#F3F0E8]">
            {t("backToFeedLink")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl" aria-busy="true">
      <div role="status" aria-live="polite" className="rounded-3xl border border-[#DED8CA] bg-white px-6 py-8 shadow-sm sm:px-10">
        <div className="flex items-start gap-4">
          <span className="mt-1 size-3 shrink-0 animate-pulse rounded-full bg-[#E36F4F]" aria-hidden="true" />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#2C2C24]">{t("generationTitle")}</h1>
            <p className="mt-2 text-sm leading-6 text-[#676256]">{t("generationBody")}</p>
            <p className="mt-4 text-sm font-semibold text-[#2C2C24]">
              {t(stageKey(job.stage))}
            </p>
          </div>
        </div>
      </div>

      {job.preview?.paragraphs?.length ? (
        <article className="mt-6 rounded-3xl border border-[#DED8CA] bg-[#FBFAF6] px-6 py-8 sm:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A34D35]">{t("previewTitle")}</p>
          {job.preview.title ? (
            <h2 className="mt-3 font-display text-2xl font-bold text-[#2C2C24]">{job.preview.title}</h2>
          ) : null}
          {job.preview.heading ? (
            <h3 className="mt-6 font-display text-xl font-semibold text-[#2C2C24]">{job.preview.heading}</h3>
          ) : null}
          <div className="mt-4 space-y-4 text-[1.02rem] leading-8 text-[#45423B]">
            {job.preview.paragraphs.map((paragraph, index) => (
              <p key={`${index}:${paragraph.slice(0, 24)}`}>{paragraph}</p>
            ))}
          </div>
        </article>
      ) : null}
    </div>
  );
}
