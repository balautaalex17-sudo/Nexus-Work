export type NewsArticleJobStatus = "starting" | "running" | "published" | "failed";

export interface NewsArticleJob {
  id: string;
  articleId: string;
  status: NewsArticleJobStatus;
  stage: string;
  correlationId: string;
  requestCount: number;
  retryCount: number;
  preview: {
    title?: string;
    heading?: string;
    paragraphs?: string[];
  } | null;
  errorCode: string | null;
  errorMessage: string | null;
  retryable: boolean;
  heartbeatAt: string;
  deadlineAt: string;
  publishedAt: string | null;
}
