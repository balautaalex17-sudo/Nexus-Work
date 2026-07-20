"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { reader } from "@/lib/teaching/stub";
import type { WordEntry, WordStatus } from "@/lib/teaching/feedTypes";
import { normalizeWord, splitSentences, tokenizeForDisplay } from "@/lib/teaching/words";
import { getVocabularyAction, saveWordAction, wordEntryAction } from "@/actions/teaching";
import { WordDetailsPopover } from "@/components/learn/WordDetailsPopover";
import type { ActiveWord } from "@/components/learn/reader/GlossedText";

// The short guided Learn reader uses the same contextual lookup, save action,
// metadata model, and details popover as full news articles. It deliberately
// keeps the fixed lesson text, but no longer has a separate local-only glossary.

export function Reader({ onDone }: { onDone: () => void }) {
  const t = useTranslations("learn");
  const [active, setActive] = useState<ActiveWord | null>(null);
  const [entries, setEntries] = useState<Record<string, WordEntry | "loading" | null>>({});
  const [statuses, setStatuses] = useState<Record<string, WordStatus>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const detailRequestsRef = useRef(new Set<string>());

  const statusLabel: Record<WordStatus, string> = {
    new: t("reader.statusNew"),
    learning: t("reader.statusLearning"),
    known: t("reader.statusKnown"),
  };

  useEffect(() => {
    let cancelled = false;
    void getVocabularyAction("en").then((result) => {
      if (cancelled || "error" in result) return;
      const next: Record<string, WordStatus> = {};
      for (const word of result.words) {
        next[normalizeWord(word.word)] = word.status;
        next[normalizeWord(word.lemma)] = word.status;
      }
      setStatuses(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const requestDetails = useCallback((id: string, word: string, sentence: string) => {
    const current = entries[id];
    if (current === "loading" || (current !== null && typeof current === "object")) return;
    if (detailRequestsRef.current.has(id)) return;
    detailRequestsRef.current.add(id);
    setEntries((current) => ({ ...current, [id]: "loading" }));
    void wordEntryAction({ word, sentence, sourceLang: "en" }).then((result) => {
      setEntries((current) => ({ ...current, [id]: "error" in result ? null : result.entry }));
    }).finally(() => detailRequestsRef.current.delete(id));
  }, [entries]);

  const openWord = useCallback((id: string, word: string, sentence: string) => {
    if (active?.id === id) {
      setActive(null);
      return;
    }
    setActive({ id, word, sentence });
  }, [active]);

  const saveWord = useCallback((id: string, word: string, sentence: string) => {
    const entry = entries[id];
    const quickGloss = reader.glossary[word]?.gloss ?? null;
    setSavingId(id);
    setSaveNotice(null);
    void saveWordAction({
      word,
      gloss: typeof entry === "object" && entry ? entry.gloss : quickGloss,
      grammar: typeof entry === "object" && entry ? entry.grammar : undefined,
      context: sentence,
      language: "en",
    })
      .then((result) => {
        if ("error" in result) {
          setSaveNotice(result.limitReached ? t("reader.limitReached") : t("wordDetails.saveError"));
          return;
        }
        if (!result.confirmed) {
          setSaveNotice(t("reader.tapAgainToSave"));
          return;
        }
        const lemma = typeof entry === "object" && entry ? entry.grammar.lemma : null;
        setStatuses((current) => ({
          ...current,
          [normalizeWord(word)]: "learning",
          ...(lemma ? { [normalizeWord(lemma)]: "learning" as const } : {}),
        }));
      })
      .finally(() => setSavingId((current) => (current === id ? null : current)));
  }, [entries, t]);

  const renderParagraph = (paragraph: string, paragraphIndex: number) =>
    splitSentences(paragraph).map((sentence, sentenceIndex) =>
      tokenizeForDisplay(sentence).map((token, tokenIndex) => {
        if (!token.word) return <span key={`${sentenceIndex}-${tokenIndex}`}>{token.text}</span>;
        const id = `lesson-${paragraphIndex}-${sentenceIndex}-${tokenIndex}`;
        const entry = entries[id];
        const lemma = typeof entry === "object" && entry ? entry.grammar.lemma : null;
        const status = statuses[normalizeWord(lemma || token.word)];
        const open = active?.id === id;
        const detailsId = `${id}-details`;
        return (
          <span key={`${sentenceIndex}-${tokenIndex}`} className="relative inline-block">
            <button
              type="button"
              aria-expanded={open}
              aria-haspopup="dialog"
              aria-controls={open ? detailsId : undefined}
              onClick={(event) => {
                event.stopPropagation();
                openWord(id, token.word!, sentence);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && open) {
                  event.stopPropagation();
                  setActive(null);
                }
              }}
              className={cn("reader-word reader-word--plain", open && "bg-[#5D7052]/12")}
            >
              {token.text}
            </button>
            {open && (
              <WordDetailsPopover
                id={detailsId}
                word={token.word}
                entry={entry === "loading" ? undefined : entry}
                quickGloss={reader.glossary[token.word]?.gloss}
                sentence={sentence}
                saved={Boolean(status)}
                statusLabel={status ? statusLabel[status] : t("wordDetails.notSaved")}
                loading={entry === "loading"}
                failed={entry === null}
                saving={savingId === id}
                onSave={() => saveWord(id, token.word!, sentence)}
                onRequestDetails={() => requestDetails(id, token.word!, sentence)}
                onRetry={() => requestDetails(id, token.word!, sentence)}
                onDismiss={() => setActive(null)}
              />
            )}
          </span>
        );
      }),
    );

  return (
    <div onClick={() => setActive(null)}>
      <p className="eyebrow">{t("reader.eyebrow")}</p>
      <h2 className="font-display text-2xl font-bold text-[#2C2C24]">{reader.title}</h2>

      <div className="mt-3 space-y-4 font-display text-[1.12rem] leading-[1.9] text-[#2C2C24]">
        {reader.paragraphs.map((paragraph, paragraphIndex) => (
          <p key={paragraphIndex} className="m-0">
            {renderParagraph(paragraph, paragraphIndex)}
          </p>
        ))}
      </div>

      <p className="mt-4 text-sm text-[#676256]">{t("reader.tapHint")}</p>
      {saveNotice && <p role="status" className="mt-3 text-sm font-semibold text-[#8F5E35]">{saveNotice}</p>}

      <button type="button" className="submit-btn mt-5" onClick={onDone}>
        {t("reader.continue")}
      </button>
    </div>
  );
}
