"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import Bookmark01Icon from "@hugeicons/core-free-icons/Bookmark01Icon";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { cn } from "@/lib/utils";
import type { WordEntry, WordStatus } from "@/lib/teaching/feedTypes";
import { splitSentences, tokenizeForDisplay } from "@/lib/teaching/words";

// The tap-to-gloss token loop, extracted verbatim from the pre-redesign
// ArticleReader so EVERY block type (paragraph, heading, list item, quote) gets
// the exact same tappable-word behavior. The lookup key per word is `tok.word`
// (already normalized by tokenizeForDisplay) — this must never be re-normalized,
// or a tap would miss the server's pre-gloss map.
//
// Collision-free ids across block types: the caller passes `pathKey` — `b{blockIndex}`
// for a paragraph/heading/quote's text, `b{blockIndex}.{itemIndex}` for a list item —
// and this component appends `-{sentenceIndex}-{tokenIndex}`.

export interface ActiveWord {
  id: string;
  word: string;
  sentence: string;
  /** Open the gloss bubble ABOVE the word (it sits low in the viewport). */
  flip: boolean;
}

export interface GlossContext {
  glosses: Record<string, string>;
  saved: Record<string, WordStatus>;
  due: Record<string, boolean>;
  active: ActiveWord | null;
  entries: Record<string, WordEntry | "loading" | null>;
  statusLabel: Record<WordStatus, string>;
  savedLabel: string;
  saveLabel: string;
  moreLabel: string;
  openWord: (id: string, word: string, sentence: string, flip: boolean) => void;
  onSave: (id: string, word: string, sentence: string) => void;
  onRetry: (id: string, word: string, sentence: string) => void;
}

export function GlossedText({
  text,
  pathKey,
  ctx,
  className,
}: {
  text: string;
  pathKey: string;
  ctx: GlossContext;
  className?: string;
}) {
  const sentences = splitSentences(text).map((s) => ({ sentence: s, tokens: tokenizeForDisplay(s) }));

  return (
    <span className={className}>
      {sentences.map((s, si) =>
        s.tokens.map((tok, ti) => {
          if (!tok.word) return <span key={`${si}-${ti}`}>{tok.text}</span>;
          const word = tok.word;
          const id = `${pathKey}-${si}-${ti}`;
          const status = ctx.saved[word];
          const open = ctx.active?.id === id;
          return (
            <span key={`${si}-${ti}`} className="relative inline-block">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const r = e.currentTarget.getBoundingClientRect();
                  const flip = r.bottom > window.innerHeight * 0.62;
                  ctx.openWord(id, word, s.sentence, flip);
                }}
                className={cn(
                  "reader-word",
                  "reader-word--plain",
                  ctx.due[word] && "reader-word--due",
                  open && "bg-[#5D7052]/12",
                )}
              >
                {tok.text}
              </button>
              {open && (
                <WordBubble
                  word={word}
                  quickGloss={ctx.glosses[word]}
                  entry={ctx.entries[id]}
                  saved={Boolean(status)}
                  status={status}
                  statusLabel={status ? ctx.statusLabel[status] : undefined}
                  flip={Boolean(ctx.active?.flip)}
                  onRetry={() => ctx.onRetry(id, word, s.sentence)}
                  onSave={() => ctx.onSave(id, word, s.sentence)}
                  savedLabel={ctx.savedLabel}
                  saveLabel={ctx.saveLabel}
                  moreLabel={ctx.moreLabel}
                />
              )}
            </span>
          );
        }),
      )}
    </span>
  );
}

function WordBubble({
  word,
  quickGloss,
  entry,
  saved,
  status,
  statusLabel,
  flip,
  onRetry,
  onSave,
  savedLabel,
  saveLabel,
  moreLabel,
}: {
  word: string;
  quickGloss?: string;
  entry: WordEntry | "loading" | null | undefined;
  saved: boolean;
  status?: WordStatus;
  statusLabel?: string;
  flip?: boolean;
  onRetry: () => void;
  onSave: () => void;
  savedLabel: string;
  saveLabel: string;
  moreLabel: string;
}) {
  const entryObj = entry && entry !== "loading" ? entry : null;
  // The contextual, sentence-aware translation (entryObj.gloss) is always
  // fetched on open (see openWord) and takes priority once it lands — it's
  // the exact sense of the word AS USED in this sentence, not a flat
  // dictionary gloss. quickGloss (the instant pre-gloss batch) is only a
  // placeholder while that request is in flight. Shown as still-refining
  // (dots + a soft crossfade on arrival) so the swap reads as "getting more
  // precise", not as the app changing its answer.
  const gloss = entryObj?.gloss ?? quickGloss ?? (entry === "loading" ? "…" : "—");
  const refining = entry === "loading" && Boolean(quickGloss);
  const failed = entry === null;

  return (
    <span
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "bubble-in absolute left-1/2 z-20 w-[min(17rem,78vw)] -translate-x-1/2 rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-3 text-left shadow-float",
        flip ? "bottom-full mb-1.5" : "top-full mt-1.5",
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="block font-display text-base font-bold text-[#2C2C24]">{word}</span>
        {status && statusLabel && (
          <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#6E6A5B]">
            {statusLabel}
          </span>
        )}
      </span>

      <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
        <span
          key={entryObj ? "final" : "quick"}
          className={cn("font-semibold text-[#5D7052]", entryObj && "lm-label")}
        >
          {gloss}
        </span>
        {refining && (
          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            {[0, 1, 2].map((d) => (
              <span
                key={d}
                className="h-1 w-1 rounded-full bg-[#5D7052]/45"
                style={{ animation: `typing-dot 1.1s ${d * 0.18}s infinite ease-in-out` }}
              />
            ))}
          </span>
        )}
      </span>

      {entryObj?.partOfSpeech && (
        <span className="mt-1 block text-[11px] italic text-[#6E6A5B]">{entryObj.partOfSpeech}</span>
      )}
      {entryObj?.example && (
        <span className="mt-1 block text-sm italic leading-snug text-[#676256]">“{entryObj.example}”</span>
      )}

      <span className="mt-2 flex items-center gap-3">
        <button
          type="button"
          onClick={onSave}
          data-tour="learn-save"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#5D7052]"
        >
          {saved ? (
            <>
              <HugeiconsIcon icon={Tick01Icon} size={13} strokeWidth={2} /> {savedLabel}
            </>
          ) : (
            <>
              <HugeiconsIcon icon={Bookmark01Icon} size={13} strokeWidth={2} /> {saveLabel}
            </>
          )}
        </button>
        {failed && (
          <button
            type="button"
            onClick={onRetry}
            className="text-xs font-bold text-[#6E6A5B] transition-colors hover:text-[#45403A]"
          >
            {moreLabel}
          </button>
        )}
      </span>
    </span>
  );
}
