import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function migration(name: string): string {
  return readFileSync(resolve(process.cwd(), "supabase", "migrations", name), "utf8");
}

describe("durable News claim migrations", () => {
  it("qualifies output-column names that also exist on the job tables", () => {
    const original = migration("20260717061821_durable_news_jobs.sql");
    const hotfix = migration("20260717122000_fix_news_claim_column_ambiguity.sql");

    for (const sql of [original, hotfix]) {
      expect(sql).toContain("claimed_job.attempt_token = v_job.attempt_token");
      expect(sql).toContain("claimed_edition.attempt_token = v_edition.attempt_token");
      expect(sql).not.toMatch(/where id = v_job\.id and attempt_token = v_job\.attempt_token/);
      expect(sql).not.toMatch(
        /where edition_key = p_edition_key and attempt_token = v_edition\.attempt_token/,
      );
    }
  });
});
