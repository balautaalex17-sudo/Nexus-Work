import Link from "next/link";
import { ArrowsClockwise } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { vocabulary, vocabularyStats, type WordStatus } from "@/lib/teaching/stub";

// The Vocabulary tab — every word the learner saved from articles, with its L1
// gloss, status, and the sentence it came from. A lookup never dead-ends: saved
// words feed review (and become speaking targets in the live version).

const STATUS: Record<WordStatus, { label: string; cls: string }> = {
  new: { label: "New", cls: "bg-[#C18C5D]/15 text-[#C18C5D]" },
  learning: { label: "Learning", cls: "bg-[#5D7052]/15 text-[#5D7052]" },
  known: { label: "Known", cls: "bg-[#183F73]/12 text-[#183F73]" },
};

export function VocabularyTab() {
  const learningCount = vocabulary.filter((w) => w.status !== "known").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Stat value={vocabularyStats.known.toLocaleString()} label="words known" />
        <Stat value={vocabularyStats.learning} label="still learning" />
        <Stat value={`+${vocabularyStats.thisWeek}`} label="this week" accent />
        <Link href="/learn/session" className="submit-btn ml-auto">
          <ArrowsClockwise size={16} weight="bold" aria-hidden />
          Review {learningCount}
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {vocabulary.map((w) => {
          const s = STATUS[w.status];
          return (
            <div key={w.word} className="rounded-[1.25rem] border border-[#DED8CF]/70 bg-[#FEFEFA] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-lg font-bold text-[#2C2C24]">{w.word}</p>
                <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", s.cls)}>{s.label}</span>
              </div>
              <p className="mt-0.5 text-sm font-semibold text-[#5D7052]">{w.gloss}</p>
              <p className="mt-2 text-sm italic leading-snug text-[#78786C]">“{w.sentence}”</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ value, label, accent = false }: { value: string | number; label: string; accent?: boolean }) {
  return (
    <div className="rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] px-4 py-2.5">
      <p className={cn("font-display text-xl font-bold leading-none", accent ? "text-[#5D7052]" : "text-[#2C2C24]")}>
        {value}
      </p>
      <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#A6A192]">{label}</p>
    </div>
  );
}
