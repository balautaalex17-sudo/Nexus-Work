"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/motion";

// The hero proof: a real, typeset exam question that marks ITSELF on a calm loop
// — selects the answer, the examiner's pen draws a check, a connector draws, and
// a reasoned verdict floats in. PRE-RENDERED + scripted: NO AI call, no network.
// Small exam TABS let a visitor see THEIR exam (FCE/IELTS/TOEFL/DELE/DELF/Goethe) — the
// "is this for me?" lever; the demo also auto-cycles through them. Under
// prefers-reduced-motion it shows the final marked state of the current exam and
// does not loop or auto-cycle. Demonstrates the core loop (generate -> answer ->
// marked -> explained) before a visitor signs up.

type Phase = "ask" | "chosen" | "marked";

interface Variant {
  tab: string;
  part: string;
  paper: string;
  range: string;
  instruction: string;
  qNum: string;
  before: string;
  after: string;
  options: string[];
  correct: number;
  counter: string;
  verdictTitle: string;
  verdict: string;
  tag: string;
}

const VARIANTS: Variant[] = [
  {
    tab: "FCE",
    part: "Part 1",
    paper: "Reading & Use of English",
    range: "Questions 1–8",
    instruction: "For each question, choose the correct answer.",
    qNum: "1",
    before: "The new policy aims to",
    after: ".",
    options: ["reduce costs", "reduced costs", "reducing costs", "reduce cost"],
    correct: 2,
    counter: "8 / 56",
    verdictTitle: "Correct",
    verdict: "The verb aims is followed by the gerund — the -ing form.",
    tag: "Grammar · Verb patterns",
  },
  {
    tab: "IELTS",
    part: "Section 2",
    paper: "Academic Reading",
    range: "Questions 14–26",
    instruction: "Choose the word that best completes the sentence.",
    qNum: "16",
    before: "Sales rose",
    after: "in the final quarter.",
    options: ["sharp", "sharply", "sharpen", "sharpness"],
    correct: 1,
    counter: "16 / 40",
    verdictTitle: "Correct",
    verdict: "An adverb (sharply) is needed to modify the verb rose.",
    tag: "Vocabulary · Adverbs",
  },
  {
    tab: "TOEFL",
    part: "Structure",
    paper: "Reading",
    range: "Questions 1–10",
    instruction: "Choose the option that completes the sentence.",
    qNum: "4",
    before: "The committee will",
    after: "the proposal next week.",
    options: ["review", "reviews", "reviewing", "reviewed"],
    correct: 0,
    counter: "4 / 30",
    verdictTitle: "Correct",
    verdict: "After will, the verb takes its base form: review.",
    tag: "Grammar · Future forms",
  },
  {
    tab: "DELE",
    part: "Tarea 1",
    paper: "Comprensión de lectura",
    range: "Preguntas 1–6",
    instruction: "Elige la opción correcta para cada hueco.",
    qNum: "3",
    before: "Ayer",
    after: "al cine con mis amigos.",
    options: ["fui", "voy", "iré", "iba"],
    correct: 0,
    counter: "3 / 25",
    verdictTitle: "Correcto",
    verdict: "Pretérito indefinido (fui): una acción terminada en el pasado.",
    tag: "Gramática · Pretérito",
  },
  {
    tab: "DELF",
    part: "Tâche 1",
    paper: "Compréhension écrite",
    range: "Questions 1–6",
    instruction: "Choisissez la bonne réponse pour chaque trou.",
    qNum: "2",
    before: "Hier, je",
    after: "au cinéma.",
    options: ["suis allé", "vais", "irai", "allais"],
    correct: 0,
    counter: "2 / 24",
    verdictTitle: "Correct",
    verdict: "Passé composé (suis allé) : une action achevée dans le passé.",
    tag: "Grammaire · Passé composé",
  },
  {
    tab: "Goethe",
    part: "Teil 1",
    paper: "Lesen",
    range: "Aufgaben 1–6",
    instruction: "Wählen Sie die richtige Lösung.",
    qNum: "2",
    before: "Gestern",
    after: "ich mit meiner Schwester ins Kino gegangen.",
    options: ["bin", "habe", "werde", "war"],
    correct: 0,
    counter: "2 / 24",
    verdictTitle: "Richtig",
    verdict: "Perfekt mit sein: Bewegungsverben wie gehen bilden das Perfekt mit bin … gegangen.",
    tag: "Grammatik · Perfekt",
  },
];

const LETTERS = ["A", "B", "C", "D"];

export function LiveMarkDemo() {
  const t = useTranslations("landing");
  const [vi, setVi] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [reduce, setReduce] = useState(false);

  // Simulated cursor — glides onto the correct answer and clicks it on the loop.
  const cardRef = useRef<HTMLDivElement>(null);
  const correctRef = useRef<HTMLLIElement>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [cursorOn, setCursorOn] = useState(false);
  const [clicking, setClicking] = useState(false);

  useEffect(() => {
    setReduce(prefersReducedMotion());
  }, []);

  // Run the mark loop for the current variant; when it finishes, advance to the
  // next exam (auto-cycle). A tab click sets `vi`, which restarts this effect.
  // The cursor moves onto the right answer during "ask", then clicks as the
  // answer is chosen.
  useEffect(() => {
    if (reduce) {
      setPhase("marked");
      setCursorOn(false);
      return;
    }
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const after = (ms: number, fn: () => void) => {
      timers.push(
        setTimeout(() => {
          if (!cancelled) fn();
        }, ms),
      );
    };
    const moveToCorrect = () => {
      const card = cardRef.current;
      const el = correctRef.current;
      if (!card || !el) return;
      const c = card.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setCursor({ x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2 });
    };
    setPhase("ask");
    setCursorOn(true);
    after(200, moveToCorrect); // glide onto the right answer
    after(1400, () => {
      setClicking(true); // click it
      after(240, () => setClicking(false));
      setPhase("chosen");
      after(750, () => {
        setPhase("marked");
        after(3300, () => setVi((v) => (v + 1) % VARIANTS.length));
      });
    });
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [vi, reduce]);

  const v = VARIANTS[vi];
  const marked = phase === "marked";
  const chosen = phase === "chosen" || marked;

  return (
    <div className="flex min-w-0 w-full max-w-lg flex-col gap-5 lg:max-w-xl">
      {/* Exam tabs — see YOUR exam. Click to switch; the demo also auto-cycles. */}
      <div
        className="flex flex-wrap items-center gap-1.5 max-lg:!flex-nowrap max-lg:overflow-x-auto max-lg:no-scrollbar max-lg:snap-x max-lg:-mx-1 max-lg:px-1"
        role="tablist"
        aria-label={t("demo.chooseExam")}
      >
        {VARIANTS.map((variant, i) => (
          <button
            key={variant.tab}
            type="button"
            role="tab"
            aria-selected={i === vi}
            onClick={() => setVi(i)}
            className={cn(
              "rounded-full px-3 py-1 text-[12px] font-bold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D7052] max-lg:min-h-11 max-lg:snap-start max-lg:flex-none max-lg:px-4 max-lg:py-2 max-lg:text-[13px]",
              i === vi
                ? "bg-[#5D7052] text-white"
                : "bg-[#5D7052]/[0.07] text-[#5C5C50] hover:bg-[#5D7052]/15",
            )}
          >
            {variant.tab}
          </button>
        ))}
      </div>

      {/* Layered paper stack — two offset sheets behind the live card for depth.
          A soft halo sits behind the stack and the whole stack floats gently so
          the marked paper reads as the star of the fold. */}
      <div className="hero-demo relative w-full">
        <div aria-hidden className="hero-demo-glow pointer-events-none absolute -inset-8" />
        <div
          aria-hidden
          className="absolute inset-0 translate-x-[6px] translate-y-[10px] rounded-[1.75rem] border border-[#ECE6DC] bg-[#F1EADD]"
        />
        <div
          aria-hidden
          className="absolute inset-0 translate-x-[3px] translate-y-[5px] rounded-[1.75rem] border border-[#ECE6DC] bg-[#F8F3EA]"
        />

        <div
          ref={cardRef}
          className="relative rounded-[1.75rem] border border-[#ECE6DC] bg-[#FFFDF8] p-6 shadow-[0_40px_80px_-32px_rgba(44,44,36,0.42)] sm:p-7 lg:p-9"
        >
          {/* Header */}
          <div className="mb-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#5D7052]">
              {v.part}
            </span>
            <span className="font-display text-[15px] font-semibold text-[#2C2C24]">{v.paper}</span>
          </div>
          <p className="text-xs text-[#6E6A5B]">{v.range}</p>
          <p className="mt-2 text-[13px] text-[#676256]">{v.instruction}</p>

          {/* Question */}
          <p className="mt-5 text-[15px] leading-relaxed text-[#2C2C24]">
            <span className="mr-2 font-bold text-[#676256]">{v.qNum}</span>
            {v.before}{" "}
            <span className="mx-0.5 inline-block min-w-[64px] border-b-2 border-[#DED8CF] align-middle" />{" "}
            {v.after}
          </p>

          {/* Options */}
          <ul className="mt-4 space-y-1.5">
            {v.options.map((text, i) => {
              const isChosen = chosen && i === v.correct;
              const isCorrect = marked && i === v.correct;
              return (
                <li
                  key={i}
                  ref={i === v.correct ? correctRef : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-3 py-2 max-lg:py-2.5 transition-colors duration-300",
                    isCorrect
                      ? "border-[#5D7052]/40 bg-[#5D7052]/[0.07]"
                      : isChosen
                        ? "border-[#5D7052]/40 bg-transparent"
                        : "border-transparent",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 flex-none items-center justify-center rounded-full border text-[11px] font-bold transition-colors duration-300",
                      isChosen
                        ? "border-[#5D7052] bg-[#5D7052] text-white"
                        : "border-[#DED8CF] text-[#676256]",
                    )}
                  >
                    {LETTERS[i]}
                  </span>
                  <span className={cn("text-[14px]", isCorrect ? "text-[#2C2C24]" : "text-[#5C5C50]")}>
                    {text}
                  </span>
                  {isCorrect ? (
                    <span className="lm-badge ml-auto flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#5D7052]">
                      <svg
                        className="lm-check lm-on"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>

          {/* Footer */}
          <div className="mt-5 flex items-center justify-between border-t border-[#F0EBE2] pt-4">
            <span className="text-xs font-semibold tabular-nums text-[#6E6A5B]">{v.counter}</span>
            <span
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold transition-colors duration-300",
                marked ? "bg-[#5D7052]/10 text-[#5D7052]" : "bg-[#5D7052] text-white",
              )}
            >
              <span key={marked ? "marked" : "submit"} className="lm-label inline-block">
                {marked ? `${t("demo.marked")} ✓` : t("demo.submit")}
              </span>
            </span>
          </div>

          {/* Floating verdict — always in the DOM (so the card height never
              jumps); it floats in with elevation and a drawn connector when the
              answer marks. */}
          <div className="relative">
            <svg
              className={cn("lm-connector pointer-events-none absolute -top-5 right-9 h-7 w-9", marked && "lm-on")}
              viewBox="0 0 36 28"
              fill="none"
              aria-hidden
            >
              <path
                d="M30 2 C 34 12, 10 12, 8 26"
                stroke="#5D7052"
                strokeOpacity="0.55"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <div
              className={cn(
                "lm-verdict mt-4 rounded-2xl border border-[#5D7052]/20 bg-[#5D7052]/[0.05] p-4 shadow-[0_22px_44px_-26px_rgba(44,44,36,0.4)]",
                marked && "lm-verdict--on",
              )}
              aria-hidden={!marked}
            >
              <p className="text-[13px] font-bold text-[#5D7052]">{v.verdictTitle}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-[#5C5C50]">{v.verdict}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#DED8CF] bg-white px-3 py-1 text-[11px] font-semibold text-[#676256]">
                  {v.tag}
                </span>
                <span className="text-[11px] font-semibold text-[#6E6A5B]">{t("demo.addToNotes")}</span>
              </div>
            </div>
          </div>

          {/* Simulated cursor — glides onto the right answer and clicks it. */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 z-20"
            style={
              {
                transform: `translate(${cursor.x - 4}px, ${cursor.y - 2}px) scale(${clicking ? 0.8 : 1})`,
                opacity: cursorOn ? 1 : 0,
                transition: "transform 0.85s cubic-bezier(0.6, 0, 0.3, 1), opacity 0.5s ease",
              } as CSSProperties
            }
          >
            <svg width="22" height="22" viewBox="0 0 24 24" className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">
              <path
                d="M4 2 L4 19 L9 14 L12 20.5 L15 19 L12 12.5 L19 12.5 Z"
                fill="#2C2C24"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
            </svg>
            {clicking ? (
              <span className="click-ripple absolute left-[5px] top-[4px] h-7 w-7 rounded-full bg-[#5D7052]/40" />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
