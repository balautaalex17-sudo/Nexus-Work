"use client";

import { useCallback, useEffect, useState } from "react";
import { assessUtteranceAction } from "@/actions/speaking";
import { speakWordAction } from "@/actions/speaking";
import { STRESS_WORDS } from "@/lib/speaking/stressBank";
import { Button } from "@/components/ui/Button";
import { useSingleRecording } from "@/components/speaking/useSingleRecording";

type Phase = "idle" | "scoring" | "done";

export function StressDrill() {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const item = STRESS_WORDS[index];

  const onResult = useCallback(
    async (base64: string, mimeType: string) => {
      setPhase("scoring");
      setMessage(null);
      const res = await assessUtteranceAction({ referenceText: item.word, audioBase64: base64, mimeType });
      setRevealed(true);
      if (res.ok) {
        setScore(res.accuracy);
      } else {
        setScore(null);
        setMessage(
          res.reason === "unavailable"
            ? "Scoring is unavailable right now — here is the correct stress to copy."
            : "Could not score that attempt.",
        );
      }
      setPhase("done");
    },
    [item.word],
  );

  const { recording, error, start, stop } = useSingleRecording(onResult);

  // Prefetch the model audio for the current word so "Hear it" can play()
  // synchronously inside the click gesture (Chrome autoplay rule).
  const [wordUrl, setWordUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    setWordUrl(null);
    void speakWordAction({ word: item.word }).then((res) => {
      if (!cancelled && "url" in res) setWordUrl(res.url);
    });
    return () => {
      cancelled = true;
    };
  }, [item.word]);

  const hear = () => {
    if (wordUrl) void new Audio(wordUrl).play().catch(() => {});
  };

  const next = () => {
    setIndex((i) => (i + 1) % STRESS_WORDS.length);
    setPhase("idle");
    setScore(null);
    setRevealed(false);
    setMessage(null);
  };

  return (
    <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 md:p-8">
      <p className="text-sm text-[#78786C]">
        Word {index + 1} of {STRESS_WORDS.length}
      </p>

      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        {item.syllables.map((syl, i) => (
          <span
            key={i}
            className={`font-display text-3xl md:text-4xl ${
              revealed && i === item.stressIndex
                ? "font-bold text-[#183F73] underline decoration-[#C18C5D] decoration-4 underline-offset-4"
                : "text-[#2C2C24]"
            }`}
          >
            {syl}
            {i < item.syllables.length - 1 ? <span className="text-[#DED8CF]">·</span> : null}
          </span>
        ))}
      </div>
      <p className="mt-1 text-sm text-[#78786C]">
        {revealed ? `Stress the ${ordinal(item.stressIndex + 1)} syllable.` : "Say the word, stressing one syllable."}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!recording ? (
          <Button type="button" onClick={start} disabled={phase === "scoring"}>
            {phase === "scoring" ? "Scoring…" : "Record"}
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={stop}>
            Stop
          </Button>
        )}
        <Button type="button" variant="ghost" size="sm" onClick={hear}>
          Hear it
        </Button>
        {phase === "done" ? (
          <Button type="button" variant="ghost" size="sm" onClick={next}>
            Next word
          </Button>
        ) : null}
      </div>

      {recording ? (
        <p className="mt-3 text-sm font-bold text-[#A85448]">● Recording… tap Stop when done.</p>
      ) : null}
      {error ? <p className="mt-3 text-sm font-bold text-[#A85448]">{error}</p> : null}

      {phase === "done" && score !== null ? (
        <div className="mt-5 rounded-xl border border-[#DED8CF] bg-white/70 p-4">
          <p className="font-display text-2xl font-bold text-[#183F73]">{score}%</p>
          <p className="text-sm text-[#78786C]">
            {score >= 80 ? "Clear pronunciation." : score >= 60 ? "Close — match the stressed syllable." : "Listen and try again."}
          </p>
        </div>
      ) : null}
      {message ? (
        <p className="mt-4 rounded-md border border-[#C18C5D]/30 bg-[#C18C5D]/10 px-4 py-3 text-sm text-[#4A4A40]">
          {message}
        </p>
      ) : null}
    </div>
  );
}

function ordinal(n: number): string {
  const names = ["first", "second", "third", "fourth", "fifth"];
  return names[n - 1] ?? `${n}th`;
}
