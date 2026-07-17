import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { deriveForYouTopics } from "./forYou";

type FakeBuilder = {
  select: (...args: unknown[]) => FakeBuilder;
  eq: (...args: unknown[]) => FakeBuilder;
  not: (...args: unknown[]) => FakeBuilder;
  order: (...args: unknown[]) => FakeBuilder;
  limit: (...args: unknown[]) => FakeBuilder;
  in: (...args: unknown[]) => FakeBuilder;
  maybeSingle: <T>() => Promise<{ data: T }>;
  returns: <T>() => Promise<{ data: T }>;
};

function builderFor(data: unknown): FakeBuilder {
  const builder = {} as FakeBuilder;
  builder.select = () => builder;
  builder.eq = () => builder;
  builder.not = () => builder;
  builder.order = () => builder;
  builder.limit = () => builder;
  builder.in = () => builder;
  builder.maybeSingle = async <T>() => ({ data: data as T });
  builder.returns = async <T>() => ({ data: data as T });
  return builder;
}

function fakeSupabase() {
  const tables: string[] = [];
  const rows: Record<string, unknown> = {
    profiles: { preferences: { learn: { topic: "Old interest" } } },
    word_knowledge: [
      { source_article_id: "article-1", status: "known", last_seen: "2026-07-17T08:00:00Z" },
      { source_article_id: "article-2", status: "new", last_seen: "2026-07-17T07:00:00Z" },
    ],
    leveled_articles: [
      { id: "article-1", topic: "Science" },
      { id: "article-2", topic: "Travel" },
    ],
  };
  const supabase = {
    from(table: string) {
      tables.push(table);
      return builderFor(rows[table]);
    },
  } as unknown as SupabaseClient;
  return { supabase, tables };
}

describe("deriveForYouTopics", () => {
  it("reuses an in-flight profile interest and skips a duplicate profile query", async () => {
    const { supabase, tables } = fakeSupabase();

    const topics = await deriveForYouTopics(supabase, "user-1", Promise.resolve("Technology"));

    expect(tables).toEqual(["word_knowledge", "leveled_articles"]);
    expect(topics).toEqual([
      { topic: "Technology", reason: "More on Technology", anchor: true },
      { topic: "Science", reason: "Because you saved words about Science", anchor: false },
      { topic: "Travel", reason: "Because you read about Travel", anchor: false },
    ]);
  });

  it("still reads the profile when no known interest is supplied", async () => {
    const { supabase, tables } = fakeSupabase();

    const topics = await deriveForYouTopics(supabase, "user-1");

    expect(tables[0]).toBe("profiles");
    expect(tables).toContain("word_knowledge");
    expect(topics[0]?.topic).toBe("Old interest");
  });
});
