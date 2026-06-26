import { notFound } from "next/navigation";
import { getArticle } from "@/lib/teaching/stub";
import { ArticleReader } from "@/components/learn/ArticleReader";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = getArticle(id);
  return { title: article ? `${article.title} — Learn` : "Learn" };
}

export default async function ReadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = getArticle(id);
  if (!article) notFound();
  return <ArticleReader article={article} />;
}
