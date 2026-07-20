"use client";

import { cn } from "@/lib/utils";
import type { WordEntry, WordStatus } from "@/lib/teaching/feedTypes";
import { splitSentences, tokenizeForDisplay } from "@/lib/teaching/words";
import { WordDetailsPopover } from "@/components/learn/WordDetailsPopover";

// Shared tap-to-gloss token loop for every article block type. Each occurrence
// gets a collision-free id so the lookup stays tied to its original sentence.

export interface ActiveWord {
  id: string;
  word: string;
  sentence: string;
}

export interface GlossContext {
  glosses: Record<string, string>;
  glossesLoading: boolean;
  quickGlossState: Record<string, "loading" | "failed">;
  saved: Record<string, WordStatus>;
  due: Record<string, boolean>;
  active: ActiveWord | null;
  entries: Record<string, WordEntry | "loading" | null>;
  savingId: string | null;
  statusLabel: Record<WordStatus, string>;
  notSavedLabel: string;
  openWord: (id: string, word: string, sentence: string) => void;
  closeWord: () => void;
  onRetryTranslation: (word: string) => void;
  onRequestDetails: (id: string, word: string, sentence: string) => void;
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
  const sentences = splitSentences(text).map((sentence) => ({
    sentence,
    tokens: tokenizeForDisplay(sentence),
  }));

  return (
    <span className={className}>
      {sentences.map((sentence, sentenceIndex) =>
        sentence.tokens.map((token, tokenIndex) => {
          if (!token.word) return <span key={`${sentenceIndex}-${tokenIndex}`}>{token.text}</span>;
          const word = token.word;
          const id = `${pathKey}-${sentenceIndex}-${tokenIndex}`;
          const status = ctx.saved[word];
          const open = ctx.active?.id === id;
          const detailsId = `${id}-details`;
          const entry = ctx.entries[id];

          return (
            <span key={`${sentenceIndex}-${tokenIndex}`} className="relative inline-block">
              <button
                type="button"
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-controls={open ? detailsId : undefined}
                onClick={(event) => {
                  event.stopPropagation();
                  ctx.openWord(id, word, sentence.sentence);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && open) {
                    event.stopPropagation();
                    ctx.closeWord();
                  }
                }}
                className={cn(
                  "reader-word reader-word--plain",
                  ctx.due[word] && "reader-word--due",
                  open && "bg-[#5D7052]/12",
                )}
              >
                {token.text}
              </button>
              {open && (
                <WordDetailsPopover
                  id={detailsId}
                  word={word}
                  quickGloss={ctx.glosses[word]}
                  entry={entry === "loading" ? undefined : entry}
                  sentence={sentence.sentence}
                  saved={Boolean(status)}
                  statusLabel={status ? ctx.statusLabel[status] : ctx.notSavedLabel}
                  translationLoading={
                    !ctx.glosses[word] &&
                    !entry &&
                    (ctx.glossesLoading ||
                      ctx.quickGlossState[word] === "loading" ||
                      ctx.quickGlossState[word] === undefined)
                  }
                  translationFailed={ctx.quickGlossState[word] === "failed"}
                  loading={entry === "loading"}
                  failed={entry === null}
                  saving={ctx.savingId === id}
                  onRequestDetails={() => ctx.onRequestDetails(id, word, sentence.sentence)}
                  onRetryTranslation={() => ctx.onRetryTranslation(word)}
                  onRetry={() => ctx.onRetry(id, word, sentence.sentence)}
                  onSave={() => ctx.onSave(id, word, sentence.sentence)}
                  onDismiss={ctx.closeWord}
                />
              )}
            </span>
          );
        }),
      )}
    </span>
  );
}
