import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import type { ReactNode } from "react";
import { theoryTopicLabel, type TheoryEntry } from "@/lib/teaching/theory/types";

// Safe Theory entry reader. Renders the entry's light-markdown body with a
// HAND-ROLLED renderer (paragraphs, **bold**, `code`, and "- " lists) — NEVER raw
// HTML: every text node is a React child (auto-escaped), there is no
// dangerouslySetInnerHTML, and the registry already drops any entry whose text
// contains an HTML tag. A server component (no interactivity).

function renderInline(text: string): ReactNode[] {
  // Split keeping **bold** and `code` delimiters; everything else is plain text.
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      return (
        <strong key={i} className="font-bold text-[#2C2C24]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (/^\*[^*]+\*$/.test(part)) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (/^`[^`]+`$/.test(part)) {
      return (
        <code key={i} className="rounded bg-[#5D7052]/10 px-1 py-0.5 font-mono text-[0.88em] text-[#3f5a4a]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function renderBody(body: string): ReactNode[] {
  const lines = body.split("\n");
  const isListLine = (s: string) => /^[-*]\s+/.test(s.trim());
  const out: ReactNode[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const flushPara = () => {
    if (para.length) {
      out.push(
        <p key={`p${out.length}`} className="m-0">
          {renderInline(para.join(" "))}
        </p>,
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      out.push(
        <ul key={`u${out.length}`} className="m-0 list-disc space-y-1.5 pl-5">
          {list.map((l, i) => (
            <li key={i}>{renderInline(l)}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      flushPara();
      // Keep an open list across a blank line only if the next content is a bullet.
      if (list.length) {
        let j = i + 1;
        while (j < lines.length && !lines[j].trim()) j++;
        if (!(j < lines.length && isListLine(lines[j]))) flushList();
      }
      continue;
    }
    if (isListLine(line)) {
      flushPara();
      list.push(line.replace(/^[-*]\s+/, ""));
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return out;
}

export async function TheoryEntryView({ entry, related }: { entry: TheoryEntry; related: TheoryEntry[] }) {
  const t = await getTranslations("learn");
  // Label the grammar topic in the entry's OWN language (a French entry reads as
  // French); related entries share the entry's language.
  const lang = entry.language ?? "en";
  return (
    <div className="reveal mx-auto w-full max-w-2xl space-y-6">
      <Link href="/learn/theory" className="begin-button !px-5 !py-2 !text-xs">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("theory.backLink")}
      </Link>

      <div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#676256]">
          <span className="rounded-full bg-[#5D7052]/12 px-2.5 py-0.5 font-bold text-[#5D7052]">{entry.level}</span>
          <span>{theoryTopicLabel(entry.topic, lang)}</span>
        </div>
        <h1 className="mt-3 font-display text-[var(--text-3xl)] font-bold leading-[1.15] text-[#2C2C24]">
          {entry.title}
        </h1>
        <p className="mt-2 text-[1.05rem] leading-relaxed text-[#45403A]">{entry.summary}</p>
      </div>

      <div className="space-y-4 text-[1.05rem] leading-[1.85] text-[#2C2C24]">{renderBody(entry.body)}</div>

      <div className="rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] p-5 shadow-soft">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">{t("theory.examples")}</p>
        <ul className="mt-2 space-y-2">
          {entry.examples.map((ex, i) => (
            <li key={i} className="border-l-2 border-[#5D7052]/40 pl-3 text-[1.02rem] italic leading-snug text-[#45403A]">
              {ex}
            </li>
          ))}
        </ul>
      </div>

      {related.length > 0 && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">{t("theory.related")}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/learn/theory/${r.id}`}
                className="group flex items-center justify-between gap-2 rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] px-4 py-3 shadow-soft transition-colors hover:border-[#5D7052]/50"
              >
                <span>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-[#6E6A5B]">
                    {r.level} · {theoryTopicLabel(r.topic, lang)}
                  </span>
                  <span className="block font-display font-bold text-[#2C2C24]">{r.title}</span>
                </span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} className="flex-none text-[#5D7052]" aria-hidden />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
