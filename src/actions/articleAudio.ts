"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getStoredArticle } from "@/lib/teaching/news/feed";
import type { ReadableArticle } from "@/lib/teaching/feedTypes";
import { segmentAudioBlocks } from "@/lib/listening/audioKeys";
import { findCachedAudioUrl, getOrCreateAudioUrl } from "@/lib/listening/audioCache";
import { normalizeSpeechLocale, voiceForContent } from "@/lib/speech/profiles";
import { consumeAiQuota, quotaErrorMessage } from "@/lib/security/rateLimit";
import { runWithConcurrency } from "@/lib/concurrency";

const MAX_ARTICLE_CHARS = 30_000;
const SYNTH_CONCURRENCY = 4;
const LOOKUP_CONCURRENCY = 8;

const articleAudioSchema = z.object({
  articleId: z.string().min(8).max(100),
  scope: z.enum(["first", "remaining"]).default("first"),
});

interface ArticleAudioJob {
  key: string;
  text: string;
  locale: string;
  voiceId: string;
}

export type ArticleAudioResult =
  | {
      ok: true;
      lineKeys: string[];
      urls: Record<string, string>;
      pending: string[];
      failed: string[];
    }
  | { ok: false; reason: string };

function sentenceForBlock(article: ReadableArticle): string[] {
  const body = article.blocks
    ? article.blocks.flatMap((block) => {
        if (block.t === "ul") return block.items.map((item) => `${item}.`);
        if (block.t === "quote") {
          return [`${block.text}${block.by ? `. ${block.by}.` : "."}`];
        }
        return [`${block.text}${block.t === "h2" ? "." : ""}`];
      })
    : article.paragraphs;
  return [article.title, ...body].map((text) => text.trim()).filter(Boolean);
}

function articleJobs(articleId: string, article: ReadableArticle): ArticleAudioJob[] {
  const locale = normalizeSpeechLocale(article.language);
  const voiceId = voiceForContent(locale, "article");
  const lines = sentenceForBlock(article).map((text) => ({ speakerId: "narrator", text }));
  return segmentAudioBlocks(`article:${articleId}`, lines).map((block) => ({
    key: block.key,
    text: block.text,
    locale,
    voiceId,
  }));
}

async function synthesizeJobs(jobs: ArticleAudioJob[]) {
  return runWithConcurrency(jobs, SYNTH_CONCURRENCY, async (job) => {
    try {
      const url = await getOrCreateAudioUrl({
        text: job.text,
        voiceId: job.voiceId,
        locale: job.locale,
        contentType: "article",
      });
      return { key: job.key, url };
    } catch (error) {
      console.error(`article audio: synthesis failed for ${job.key}`, error);
      return { key: job.key, url: null };
    }
  });
}

/** Prepare the first article clip quickly, then let the client warm the tail. */
export async function prepareArticleAudioAction(input: unknown): Promise<ArticleAudioResult> {
  const parsed = articleAudioSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid_input" };

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) return { ok: false, reason: "unauthorized" };

  const article = await getStoredArticle(parsed.data.articleId);
  if (!article) return { ok: false, reason: "not_found" };
  const jobs = articleJobs(parsed.data.articleId, article);
  const lineKeys = jobs.map((job) => job.key);
  const totalChars = jobs.reduce((total, job) => total + job.text.length, 0);
  if (totalChars > MAX_ARTICLE_CHARS) return { ok: false, reason: "article_too_long" };
  if (jobs.length === 0) return { ok: false, reason: "empty_article" };

  const cached = await runWithConcurrency(jobs, LOOKUP_CONCURRENCY, (job) =>
    findCachedAudioUrl({
      text: job.text,
      voiceId: job.voiceId,
      locale: job.locale,
      contentType: "article",
    }),
  );
  const urls: Record<string, string> = {};
  cached.forEach((url, index) => {
    if (url) urls[jobs[index].key] = url;
  });

  const missing = jobs.filter((job) => !urls[job.key]);
  if (missing.length === 0) {
    return { ok: true, lineKeys, urls, pending: [], failed: [] };
  }

  const quota = await consumeAiQuota();
  if (!quota.allowed) return { ok: false, reason: quotaErrorMessage(quota) };

  const requested = parsed.data.scope === "first" ? missing.slice(0, 1) : missing;
  const settled = await synthesizeJobs(requested);
  const failed: string[] = [];
  for (const item of settled) {
    if (item.url) urls[item.key] = item.url;
    else failed.push(item.key);
  }

  if (!urls[lineKeys[0]]) return { ok: false, reason: "synthesis_error" };
  const pending =
    parsed.data.scope === "first"
      ? lineKeys.filter((key) => !urls[key] && !failed.includes(key))
      : [];
  return { ok: true, lineKeys, urls, pending, failed };
}
