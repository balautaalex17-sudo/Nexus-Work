import { describe, expect, it } from "vitest";
import { extractArticleContextFromHtml } from "./articleContext";

describe("extractArticleContextFromHtml", () => {
  it("prefers a JSON-LD article body", () => {
    const body = "This is a detailed factual article body. ".repeat(12);
    const html = `<script type="application/ld+json">${JSON.stringify({ "@type": "NewsArticle", articleBody: body })}</script><article><p>${"Fallback paragraph. ".repeat(8)}</p></article>`;
    expect(extractArticleContextFromHtml(html)).toContain("detailed factual article body");
    expect(extractArticleContextFromHtml(html)).not.toContain("Fallback paragraph");
  });

  it("extracts, cleans, and deduplicates semantic paragraphs", () => {
    const first = "The council approved a detailed transport plan after several months of public discussion.";
    const second = "The plan adds safer paths, improves bus connections, and explains how construction will be funded.";
    const html = `<nav><p>${"Navigation text ".repeat(10)}</p></nav><article><p>${first}</p><p>${first}</p><p>${second} &amp; more context.</p></article>`;
    const context = extractArticleContextFromHtml(html);
    expect(context).toBe(`${first}\n\n${second} & more context.`);
  });
});
