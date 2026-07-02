import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { getArticleAction } from "@/actions/teaching";
import { ArticleReader } from "@/components/learn/ArticleReader";
import { Section } from "@/components/ui/Section";
import { createClient } from "@/lib/supabase/server";
import { getArticleNeighbors, getRelatedArticles } from "@/lib/teaching/news/feed";
import type { SavedArticle } from "@/lib/teaching/feedTypes";

export async function generateMetadata() {
  const t = await getTranslations("learn");
  return { title: t("reader.metaTitle") };
}
// First open of an article levels its body via the model; cached after that.
export const maxDuration = 60;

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
  if ("error" in res) notFound();
  const { article } = res;

  const [related, neighbors, initialSaved] = await Promise.all([
    getRelatedArticles(article.topic, article.level, article.language, id),
    getArticleNeighbors(id),
    readInitialSaved(id),
  ]);

  return (
    <Section maxWidth="xl" className="!pt-4 pb-12">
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
