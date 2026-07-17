import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getArticleAction } from "@/actions/teaching";
import { ArticleReader } from "@/components/learn/ArticleReader";
import { ArticleGenerationStatus } from "@/components/learn/ArticleGenerationStatus";
import { Section } from "@/components/ui/Section";
import { StartTour } from "@/components/tours/StartTour";
import { createClient } from "@/lib/supabase/server";
import { getArticleNeighbors, getRelatedArticles } from "@/lib/teaching/news/feed";
import type { SavedArticle } from "@/lib/teaching/feedTypes";

export async function generateMetadata() {
  const t = await getTranslations("learn");
  return { title: t("reader.metaTitle") };
}
// A cold article only enqueues durable work. The page request never waits for AI.
export const maxDuration = 30;

async function readInitialSaved(articleId: string): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return false;
    const { data: prof } = await supabase
      .from("profiles")
      .select("preferences")
      .eq("id", userId)
      .maybeSingle<{ preferences: { learn?: { savedArticles?: SavedArticle[] } } | null }>();
    const list = prof?.preferences?.learn?.savedArticles;
    return Array.isArray(list) ? list.some((a) => a?.id === articleId) : false;
  } catch {
    return false;
  }
}

export default async function ReadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await getArticleAction(id);
  if ("error" in res) {
    if (res.notFound) notFound();
    // The article exists but couldn't be prepared right now (e.g. a transient
    // AI-call failure) — offer a retry instead of a confusing hard 404.
    const t = await getTranslations("learn");
    return (
      <Section maxWidth="xl" className="!pt-16 pb-12 text-center">
        <p className="font-display text-2xl font-bold text-[#2C2C24]">{t("reader.unavailableTitle")}</p>
        <p className="mt-2 text-[#676256]">{t("reader.unavailableBody")}</p>
        <Link href="/learn" className="begin-button mt-6 inline-flex">
          {t("reader.backToFeedLink")}
        </Link>
      </Section>
    );
  }
  const { article } = res;
  if (!article) {
    return (
      <Section maxWidth="xl" className="!pt-8 pb-12">
        <ArticleGenerationStatus articleId={id} initialJob={res.job} />
      </Section>
    );
  }

  const [related, neighbors, initialSaved] = await Promise.all([
    getRelatedArticles(article.topic, article.level, article.language, id, 3, article.profileKey),
    getArticleNeighbors(id),
    readInitialSaved(id),
  ]);

  return (
    <Section maxWidth="xl" className="!pt-4 pb-12">
      <StartTour tours={["learnReader"]} />
      <ArticleReader
        article={article}
        articleId={id}
        related={related}
        neighbors={neighbors}
        initialSaved={initialSaved}
      />
    </Section>
  );
}
