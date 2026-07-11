import { notFound } from "next/navigation";
import { getArticleAction } from "@/actions/teaching";
import { ArticleReader } from "@/components/learn/ArticleReader";

export const metadata = { title: "Reading — Learn" };
// First open of an article levels its body via the model; cached after that.
export const maxDuration = 60;

export default async function ReadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await getArticleAction(id);
  if ("error" in res) notFound();
  return <ArticleReader article={res.article} articleId={id} />;
}
