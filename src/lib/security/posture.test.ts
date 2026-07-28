import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

function filesUnder(directory: string, extension: RegExp): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return filesUnder(absolute, extension);
    return extension.test(entry.name) ? [absolute] : [];
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

describe("security posture", () => {
  it("enables RLS for every table created in the public schema", () => {
    const migrations = filesUnder(
      path.join(root, "supabase", "migrations"),
      /\.sql$/i,
    );
    const sql = migrations
      .map((file) => fs.readFileSync(file, "utf8"))
      .join("\n")
      .toLowerCase();
    const tables = [
      ...sql.matchAll(
        /create\s+table\s+(?:if\s+not\s+exists\s+)?public\.("?[\w]+"?)/g,
      ),
    ].map((match) => match[1].replaceAll('"', ""));

    expect(tables.length).toBeGreaterThan(0);
    for (const table of new Set(tables)) {
      expect(
        sql,
        `public.${table} must enable row level security`,
      ).toMatch(
        new RegExp(
          `alter\\s+table\\s+public\\.${escapeRegExp(table)}\\s+enable\\s+row\\s+level\\s+security`,
        ),
      );
    }
  });

  it("keeps server credentials out of browser-visible environment names", () => {
    const sourceFiles = filesUnder(path.join(root, "src"), /\.(?:ts|tsx)$/i)
      .filter((file) => !file.endsWith(".test.ts"))
      .concat([
        path.join(root, "next.config.js"),
        path.join(root, ".env.local.example"),
      ]);
    const dangerousPublicName =
      /NEXT_PUBLIC_(?:SUPABASE_SERVICE_ROLE_KEY|OPENROUTER|AZURE|CRON|SECRET|PRIVATE|TOKEN)/;

    for (const file of sourceFiles) {
      expect(
        fs.readFileSync(file, "utf8"),
        `${path.relative(root, file)} exposes a server credential name`,
      ).not.toMatch(dangerousPublicName);
    }

    expect(
      fs.readFileSync(path.join(root, "src/lib/supabase/admin.ts"), "utf8"),
    ).toContain('import "server-only"');
  });

  it("keeps critical browser security headers in the Next.js config", () => {
    const config = fs.readFileSync(path.join(root, "next.config.js"), "utf8");

    expect(config).toContain("productionBuild");
    expect(config).toContain(
      'productionBuild ? "" : " \'unsafe-eval\'"',
    );
    expect(config).toContain("\"object-src 'none'\"");
    expect(config).toContain("\"upgrade-insecure-requests\"");
    expect(config).toContain('"Strict-Transport-Security"');
  });

  it("retains the reviewed jury hardening migration", () => {
    const migration = fs.readFileSync(
      path.join(
        root,
        "supabase/migrations/20260728143653_jury_security_hardening.sql",
      ),
      "utf8",
    );

    expect(migration).toContain(
      "revoke create on schema public from public, anon, authenticated",
    );
    expect(migration).toContain(
      "revoke execute on function public.become_teacher() from anon",
    );
    expect(migration).toContain("to authenticated");
    expect(migration).toContain(
      "create index if not exists news_article_jobs_requested_by_idx",
    );
  });

  it("keeps the teacher student view read-only for authenticated users", () => {
    const migration = fs.readFileSync(
      path.join(
        root,
        "supabase/migrations/20260728222209_restrict_teacher_student_card_privileges.sql",
      ),
      "utf8",
    );

    expect(migration).toContain(
      "revoke all privileges on table public.teacher_student_card from authenticated",
    );
    expect(migration).toContain(
      "grant select on table public.teacher_student_card to authenticated",
    );
  });
});
