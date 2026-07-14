"use client";

import Image from "next/image";
import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  speakingOpeningAction,
  speakingTurnAction,
  gradeSpeakingAction,
} from "@/actions/speaking";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { VoiceTurnDetector } from "@/lib/speaking/voiceActivity";
import { createRecorder } from "@/lib/speaking/recorderMime";
import { IntegratedSourcePanel } from "@/components/exercises/IntegratedSourcePanel";
import type { ExerciseProps } from "@/components/exercises/shared";
import type { SpeakingExercise } from "@/lib/exercises/types";

// One continuous conversation: the candidate hits Record once, then the mic
// stays open for the whole session. A voice-activity detector segments turns by
// trailing silence, so each answer is auto-sent, the examiner replies, and the
// mic resumes listening — no per-turn clicking. Strict turn-taking (no
// barge-in): mic analysis is idle while the examiner speaks so its voice can't
// retrigger a turn.
type Phase = "intro" | "connecting" | "examiner" | "listening" | "processing" | "grading" | "error";
type Turn = { role: "examiner" | "candidate" | "peer"; text: string };

function newAttemptId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || "").split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// Hard cap (ms) for one candidate turn — mirrors the VAD's maxTurnMs and drives
// the visible countdown, so what the timer shows is exactly when the turn ends.
function turnCapMs(type: SpeakingExercise["type"]): number {
  switch (type) {
    case "ielts_speaking_part2":
    case "dele_speaking_monologo":
    case "delf_speaking_monologue":
    case "goethe_speaking_monolog":
      return 150000; // uninterrupted cue-card / monologue long turn (~2 min)
    case "toefl_speaking_independent":
    case "toefl_speaking_integrated":
      return 90000; // prepared response (~45-60s), capped above that
    case "speaking_part2":
    case "dele_speaking_photo":
      return 75000; // single photo long turn (~1 min)
    default:
      return 45000; // interview / discussion answers
  }
}

function formatClock(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

type GradeAction = (input: {
  exercise: unknown;
  transcript: Turn[];
  audioPaths: string[];
}) => Promise<{ id: string; total: number; max: number } | { error: string }>;

type SpeakingExtraProps = {
  // When provided, the session reports its graded result here instead of
  // redirecting to the review page — used by the end-to-end interview to chain
  // Parts 1-4 without leaving the page.
  onSpeakingComplete?: (res: { id: string; total: number; max: number }) => void;
  // Swap the grade/persist step. Defaults to the exam grader; Teaching Mode passes
  // a variant that persists mode='teaching' (keeps the live loop identical).
  gradeAction?: GradeAction;
};

export function Speaking({
  exercise,
  onSpeakingComplete,
  gradeAction = gradeSpeakingAction,
}: ExerciseProps & SpeakingExtraProps) {
  const speaking = exercise as SpeakingExercise;
  const router = useRouter();
  const t = useTranslations("practice.speaking");

  const turnCap = turnCapMs(speaking.type);

  const [phase, setPhase] = useState<Phase>("intro");
  const [history, setHistory] = useState<Turn[]>([]);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [examinerText, setExaminerText] = useState("");
  // Who said the currently shown turn (examiner, or the Part 3 peer candidate).
  const [currentSpeaker, setCurrentSpeaker] = useState<"examiner" | "peer">("examiner");
  const [error, setError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const attemptIdRef = useRef<string>(newAttemptId());
  const audioPathsRef = useRef<string[]>([]);
  const historyRef = useRef<Turn[]>([]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<VoiceTurnDetector | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const endingRef = useRef(false);
  const speakingRef = useRef(false);
  const turnEndsAtRef = useRef(0);

  // Tear everything down on unmount so the mic light turns off if the user
  // navigates away mid-conversation.
  useEffect(() => () => cleanup(), []);

  // Countdown for the current answer. Runs only while listening and resets each
  // turn; the value mirrors the VAD hard cap, so hitting 0:00 is when the turn
  // auto-ends. Trailing-silence usually ends the turn earlier.
  useEffect(() => {
    if (phase !== "listening") {
      setRemainingMs(null);
      return;
    }
    turnEndsAtRef.current = Date.now() + turnCap;
    setRemainingMs(turnCap);
    const id = window.setInterval(() => {
      const left = Math.max(0, turnEndsAtRef.current - Date.now());
      setRemainingMs(left);
      if (left <= 0) window.clearInterval(id);
    }, 250);
    return () => window.clearInterval(id);
  }, [phase, turnCap]);

  function pushHistory(turns: Turn[]) {
    historyRef.current = [...historyRef.current, ...turns];
    setHistory(historyRef.current);
  }

  function handleLevel(_rms: number, speakingNow: boolean) {
    if (speakingNow !== speakingRef.current) {
      speakingRef.current = speakingNow;
      setIsSpeaking(speakingNow);
    }
  }

  function cleanup() {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    detectorRef.current?.close();
    detectorRef.current = null;
    const rec = recorderRef.current;
    if (rec) {
      rec.onstop = null; // prevent the stop handler from re-entering the loop
      if (rec.state !== "inactive") {
        try {
          rec.stop();
        } catch {
          // already stopped
        }
      }
    }
    recorderRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  function fail(message: string) {
    cleanup();
    setError(message);
    setPhase("error");
  }

  // Play the examiner clip and resolve when it finishes OR can't play (autoplay
  // block / error) — so the conversation loop never stalls waiting on audio.
  function playExaminerAudio(url: string): Promise<void> {
    return new Promise((resolve) => {
      if (!url) {
        resolve();
        return;
      }
      audioElRef.current?.pause();
      const audio = new Audio(url);
      audioElRef.current = audio;
      let settled = false;
      const finish = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      audio.onended = finish;
      audio.onerror = finish;
      void audio.play().catch(finish);
    });
  }

  async function speakThenAdvance(url: string, done: boolean) {
    if (endingRef.current) return;
    setPhase("examiner");
    await playExaminerAudio(url);
    if (endingRef.current) return;
    if (done) {
      await gradeAndGo(historyRef.current);
      return;
    }
    beginListening();
  }

  function beginListening() {
    if (endingRef.current) return;
    const stream = streamRef.current;
    const detector = detectorRef.current;
    if (!stream || !detector) {
      fail(t("errorLostMic"));
      return;
    }
    chunksRef.current = [];
    const recorder = createRecorder(stream);
    recorderRef.current = recorder;
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const mimeType = recorder.mimeType || "audio/webm";
      if (endingRef.current) {
        finishSession();
        return;
      }
      void handleTurnBlob(mimeType);
    };
    recorder.start();
    setIsSpeaking(false);
    speakingRef.current = false;
    setPhase("listening");
    // Detector only times the turn; the recorder above captures the audio.
    detector.start(() => {
      const rec = recorderRef.current;
      if (rec && rec.state !== "inactive") rec.stop();
    });
  }

  async function handleTurnBlob(mimeType: string) {
    detectorRef.current?.stopWindow();
    setPhase("processing");
    try {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const audioBase64 = await blobToBase64(blob);
      const res = await speakingTurnAction({
        exercise,
        attemptId: attemptIdRef.current,
        history: historyRef.current,
        audioBase64,
        mimeType,
      });
      if (endingRef.current) {
        finishSession();
        return;
      }
      if (!res.ok) {
        // Don't abort the whole session on one bad turn — re-open the mic.
        setError(t("errorTurnFailed"));
        beginListening();
        return;
      }
      setError(null);
      audioPathsRef.current.push(res.audioPath);
      pushHistory([
        { role: "candidate", text: res.candidateTranscript },
        { role: res.speaker, text: res.examinerText },
      ]);
      setCurrentSpeaker(res.speaker);
      setExaminerText(res.examinerText);
      await speakThenAdvance(res.examinerAudioUrl, res.done === true);
    } catch {
      if (endingRef.current) {
        finishSession();
        return;
      }
      setError(t("errorTurnGeneric"));
      beginListening();
    }
  }

  async function gradeAndGo(finalHistory: Turn[]) {
    cleanup();
    setPhase("grading");
    try {
      const res = await gradeAction({
        exercise,
        transcript: finalHistory,
        audioPaths: audioPathsRef.current,
      });
      if ("error" in res) {
        setError(res.error);
        setPhase("error");
        return;
      }
      if (onSpeakingComplete) {
        onSpeakingComplete(res);
        return;
      }
      router.push(`/dashboard/speaking/${res.id}`);
    } catch {
      setError(t("errorGradingFailed"));
      setPhase("error");
    }
  }

  // Reached when the user ends early: grade what we have, or reset if they
  // never actually answered anything.
  function finishSession() {
    const hist = historyRef.current;
    if (hist.some((t) => t.role === "candidate")) {
      void gradeAndGo(hist);
    } else {
      cleanup();
      setPhase("intro");
    }
  }

  async function startSession() {
    setError(null);
    endingRef.current = false;
    historyRef.current = [];
    setHistory([]);
    setCurrentSpeaker("examiner");
    audioPathsRef.current = [];
    attemptIdRef.current = newAttemptId();
    setPhase("connecting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      detectorRef.current = new VoiceTurnDetector(stream, {
        onLevel: handleLevel,
        // Per-part hard cap so a genuine long answer isn't truncated mid-turn
        // (trailing-silence ends most turns earlier). The same value drives the
        // visible countdown, so the timer shows exactly when the turn auto-ends.
        maxTurnMs: turnCap,
      });
      const res = await speakingOpeningAction({ exercise });
      if (!res.ok) {
        fail(t("errorStartFailed"));
        return;
      }
      setExaminerText(res.text);
      pushHistory([{ role: "examiner", text: res.text }]);
      await speakThenAdvance(res.audioUrl, false); // gesture-activated → autoplay allowed
    } catch {
      fail(t("errorMicRequired"));
    }
  }

  // Force the current turn to end without stopping the session — a fallback for
  // when silence detection mistunes (noisy room, quiet speaker).
  function endTurnNow() {
    detectorRef.current?.stopWindow();
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
  }

  function endConversation() {
    endingRef.current = true;
    audioElRef.current?.pause();
    detectorRef.current?.stopWindow();
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop(); // onstop → finishSession (endingRef is set)
    } else {
      finishSession();
    }
  }

  const isPhoto = speaking.type === "speaking_part2" || speaking.type === "dele_speaking_photo"; // photo long turn
  const isPart3 = speaking.type === "speaking_part3"; // Cambridge collaborative (peer)
  const isCueCard =
    speaking.type === "ielts_speaking_part2" ||
    speaking.type === "dele_speaking_monologo" ||
    speaking.type === "delf_speaking_monologue" ||
    speaking.type === "goethe_speaking_monolog";
  const isIntegrated = speaking.type === "toefl_speaking_integrated";
  const isToeflSpeaking = isIntegrated || speaking.type === "toefl_speaking_independent";
  const isLongTurn = isPhoto || isCueCard || isToeflSpeaking;
  const isDiscussion =
    isPart3 ||
    speaking.type === "speaking_part4" ||
    speaking.type === "ielts_speaking_part3" ||
    speaking.type === "delf_speaking_interaction" ||
    speaking.type === "goethe_speaking_interaction";
  const candidateTurns = history.filter((turn) => turn.role === "candidate").length;
  const startKey = isLongTurn ? "startLongTurn" : isDiscussion ? "startDiscussion" : "startInterview";
  const speakerIsPeer = currentSpeaker === "peer";

  return (
    <div className="mx-auto w-full max-w-3xl">
      <Card shapeIndex={1} className="px-6 py-8">
        <p className="eyebrow mb-2">{speaking.exam} · {t("labelSuffix")}</p>
        <h1 className="font-display text-2xl font-bold text-[#2C2C24] mb-1">{speaking.title}</h1>
        <p className="text-sm text-[#676256] mb-6">{t("intro")}</p>

        {/* TOEFL integrated speaking: the reading passage + lecture audio the
            candidate synthesises, shown for the whole task (read + listen, then
            speak). Narrowed inline so integratedSource is accessible. */}
        {speaking.type === "toefl_speaking_integrated" ? (
          <div className="mb-6">
            <IntegratedSourcePanel exercise={speaking} source={speaking.integratedSource} />
          </div>
        ) : null}

        {isPhoto ? (
          <div
            className={`mb-6 grid grid-cols-1 gap-3 ${
              speaking.images.length > 1 ? "sm:grid-cols-2" : ""
            }`}
          >
            {speaking.images.map((img, i) =>
              img.url ? (
                <Image
                  key={i}
                  src={img.url}
                  alt={t("photographAlt", { n: i + 1 })}
                  width={512}
                  height={384}
                  unoptimized
                  className="h-48 w-full rounded-xl object-cover"
                />
              ) : (
                <div
                  key={i}
                  className="flex h-48 w-full items-center justify-center rounded-xl border border-[#DED8CF] bg-[#F5F1E8] p-4 text-center text-sm text-[#676256]"
                >
                  {/* "Photograph N:" is chrome; img.prompt is content (R6). */}
                  {t("photographLabel", { n: i + 1 })} {img.prompt}
                </div>
              ),
            )}
          </div>
        ) : null}

        {/* Part 3 — the collaborative task: central question + five prompts, shown
            for the whole task so the candidate can discuss them. */}
        {isPart3 ? (
          <div className="mb-6 rounded-2xl border border-[#DED8CF] bg-[#F5F1E8] px-5 py-4">
            <p className="font-display text-lg font-bold text-[#2C2C24] mb-3">
              {speaking.centralQuestion}
            </p>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {speaking.prompts.map((p, i) => (
                <li
                  key={i}
                  className="rounded-lg border border-[#DED8CF] bg-white px-3 py-2 text-sm text-[#2C2C24]"
                >
                  {p}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Cue card (IELTS Part 2 / DELE monólogo): topic + "You should say"
            bullets, shown persistently through the uninterrupted long turn. */}
        {isCueCard ? (
          <div className="mb-6 rounded-2xl border border-[#DED8CF] bg-[#F5F1E8] px-5 py-4">
            {/* topicCard / bulletPrompts / roundOffQuestion are AI-generated
                content — rendered verbatim (R6). */}
            <p className="font-display text-lg font-bold text-[#2C2C24] mb-3">
              {speaking.topicCard}
            </p>
            <p className="text-xs font-bold uppercase tracking-wide text-[#676256] mb-2">
              {t("cueCardSay")}
            </p>
            <ul className="mb-3 list-disc space-y-1 pl-5 text-sm text-[#2C2C24]">
              {speaking.bulletPrompts.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
            <p className="text-xs text-[#676256]">
              {t("cueCardRoundOff")} {speaking.roundOffQuestion}
            </p>
          </div>
        ) : null}

        {/* Current turn (examiner, or the Part 3 peer candidate) */}
        {phase !== "intro" && examinerText ? (
          <div
            className={`mb-5 rounded-2xl px-5 py-4 ${
              speakerIsPeer ? "bg-[#A8763E]/10" : "bg-[#5D7052]/10"
            }`}
          >
            <p
              className={`text-xs font-bold uppercase tracking-wide mb-1 ${
                speakerIsPeer ? "text-[#A8763E]" : "text-[#5D7052]"
              }`}
            >
              {speakerIsPeer ? t("otherCandidate") : t("examiner")}
            </p>
            {/* examinerText is AI-generated turn content — rendered verbatim (R6). */}
            <p className="text-[#2C2C24]">{examinerText}</p>
          </div>
        ) : null}

        {error ? (
          <div className="mb-4 rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-4 py-3 text-sm font-bold text-[#A85448]">
            {error}
          </div>
        ) : null}

        {/* Controls */}
        {phase === "intro" ? (
          <Button onClick={startSession}>{t(startKey)}</Button>
        ) : null}

        {phase === "connecting" ? (
          <p className="inline-flex items-center gap-2 text-sm text-[#5D7052]">
            <span className="audio-spinner" /> {t("connecting")}
          </p>
        ) : null}

        {phase === "examiner" ? (
          <p className="inline-flex items-center gap-2 text-sm text-[#5D7052]">
            <span aria-hidden>🔊</span> {t("examinerSpeaking")}
          </p>
        ) : null}

        {phase === "listening" ? (
          <div className="flex flex-col gap-3">
            {remainingMs !== null ? (
              <div
                className={`inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                  remainingMs <= 10000
                    ? "animate-pulse bg-[#C15C5C]/15 text-[#C15C5C]"
                    : "bg-[#5D7052]/12 text-[#5D7052]"
                }`}
              >
                <span aria-hidden>⏱</span>
                {t("timeLeft", { time: formatClock(remainingMs) })}
              </div>
            ) : null}
            <div className="inline-flex items-center gap-2 text-sm font-medium text-[#2C2C24]">
              <span
                aria-hidden
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  background: isSpeaking ? "#5D7052" : "#C15C5C",
                  boxShadow: isSpeaking ? "0 0 0 4px rgba(93,112,82,0.18)" : "none",
                  transition: "background 120ms, box-shadow 120ms",
                }}
              />
              {isSpeaking ? t("keepGoing") : t("speakNow")}
            </div>
            {isLongTurn && candidateTurns === 0 ? (
              <p className="text-xs text-[#676256]">{t("longTurnHint")}</p>
            ) : null}
            {isPart3 && candidateTurns === 0 ? (
              <p className="text-xs text-[#676256]">{t("discussionHint")}</p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button onClick={endTurnNow} variant="outline">
                {t("doneSpeaking")}
              </Button>
              <Button onClick={endConversation} variant="outline">
                {t("endConversation")}
              </Button>
            </div>
          </div>
        ) : null}

        {phase === "processing" ? (
          <p className="inline-flex items-center gap-2 text-sm text-[#5D7052]">
            <span className="audio-spinner" /> {t("examinerListening")}
          </p>
        ) : null}

        {phase === "grading" ? (
          <p className="inline-flex items-center gap-2 text-sm text-[#5D7052]">
            <span className="audio-spinner" /> {t("grading")}
          </p>
        ) : null}

        {/* While the examiner speaks, still let the user bail out of the session. */}
        {phase === "examiner" || phase === "processing" ? (
          <div className="mt-3">
            <Button onClick={endConversation} variant="outline">
              {t("endConversation")}
            </Button>
          </div>
        ) : null}

        {phase === "error" ? <Button onClick={startSession}>{t("tryAgain")}</Button> : null}
      </Card>
    </div>
  );
}
