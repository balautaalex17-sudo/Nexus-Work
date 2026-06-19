"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  speakingOpeningAction,
  speakingTurnAction,
  gradeSpeakingAction,
} from "@/actions/speaking";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { ExerciseProps } from "@/components/exercises/shared";
import type { SpeakingExercise } from "@/lib/exercises/types";

type Phase = "intro" | "turn" | "recording" | "processing" | "grading" | "error";
type Turn = { role: "examiner" | "candidate"; text: string };

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || "").split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function Speaking({ exercise }: ExerciseProps) {
  const speaking = exercise as SpeakingExercise;
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>("intro");
  const [history, setHistory] = useState<Turn[]>([]);
  const [examinerText, setExaminerText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);

  const attemptIdRef = useRef<string>(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const audioPathsRef = useRef<string[]>([]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function playExaminer(url: string) {
    if (!url) return;
    audioElRef.current?.pause();
    const audio = new Audio(url);
    audioElRef.current = audio;
    // Best-effort autoplay; if the browser blocks it the text is still shown and
    // the candidate can read it (and the Record button is always enabled).
    void audio.play().catch(() => {});
  }

  async function handleStart() {
    setError(null);
    setPhase("processing");
    try {
      const res = await speakingOpeningAction({ exercise });
      if (!res.ok) {
        setError("Could not start the speaking session. Try again.");
        setPhase("error");
        return;
      }
      setExaminerText(res.text);
      setHistory([{ role: "examiner", text: res.text }]);
      setPhase("turn");
      playExaminer(res.audioUrl); // inside the Start click gesture → autoplay allowed
    } catch {
      setError("Could not start the speaking session. Try again.");
      setPhase("error");
    }
  }

  async function startRecording() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => void finishRecording(recorder.mimeType || "audio/webm");
      recorderRef.current = recorder;
      recorder.start();
      setRecSeconds(0);
      timerRef.current = setInterval(() => setRecSeconds((s) => s + 1), 1000);
      setPhase("recording");
    } catch {
      setError("Microphone access is required to answer. Allow it and try again.");
    }
  }

  function stopTimerAndStream() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  function stopRecording() {
    recorderRef.current?.stop();
    stopTimerAndStream();
    setPhase("processing");
  }

  async function finishRecording(mimeType: string) {
    try {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const audioBase64 = await blobToBase64(blob);
      const res = await speakingTurnAction({
        exercise,
        attemptId: attemptIdRef.current,
        history,
        audioBase64,
        mimeType,
      });
      if (!res.ok) {
        setError("That turn could not be processed. Try answering again.");
        setPhase("turn");
        return;
      }
      audioPathsRef.current.push(res.audioPath);
      const nextHistory: Turn[] = [
        ...history,
        { role: "candidate", text: res.candidateTranscript },
        { role: "examiner", text: res.examinerText },
      ];
      setHistory(nextHistory);
      setExaminerText(res.examinerText);

      if (res.done) {
        setDone(true);
        playExaminer(res.examinerAudioUrl);
        await gradeAndGo(nextHistory);
        return;
      }
      setPhase("turn");
      playExaminer(res.examinerAudioUrl);
    } catch {
      setError("Something went wrong handling your answer. Try again.");
      setPhase("turn");
    }
  }

  async function gradeAndGo(finalHistory: Turn[]) {
    setPhase("grading");
    try {
      const res = await gradeSpeakingAction({
        exercise,
        transcript: finalHistory,
        audioPaths: audioPathsRef.current,
      });
      if ("error" in res) {
        setError(res.error);
        setPhase("error");
        return;
      }
      router.push(`/dashboard/speaking/${res.id}`);
    } catch {
      setError("Grading failed. Try again.");
      setPhase("error");
    }
  }

  const isPart2 = speaking.type === "speaking_part2";
  const candidateTurns = history.filter((t) => t.role === "candidate").length;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <Card shapeIndex={1} className="px-6 py-8">
        <p className="eyebrow mb-2">{speaking.exam} · Speaking</p>
        <h1 className="font-display text-2xl font-bold text-[#2C2C24] mb-1">{speaking.title}</h1>
        <p className="text-sm text-[#78786C] mb-6">
          AI examiner with a synthesized voice — not a real examiner. Speak your answers aloud.
        </p>

        {isPart2 ? (
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {speaking.images.map((img, i) =>
              img.url ? (
                <Image
                  key={i}
                  src={img.url}
                  alt={`Photograph ${i + 1}`}
                  width={512}
                  height={384}
                  unoptimized
                  className="h-48 w-full rounded-xl object-cover"
                />
              ) : (
                <div
                  key={i}
                  className="flex h-48 w-full items-center justify-center rounded-xl border border-[#DED8CF] bg-[#F5F1E8] p-4 text-center text-sm text-[#78786C]"
                >
                  Photograph {i + 1}: {img.prompt}
                </div>
              ),
            )}
          </div>
        ) : null}

        {/* Examiner turn */}
        {phase !== "intro" && examinerText ? (
          <div className="mb-5 rounded-2xl bg-[#5D7052]/10 px-5 py-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[#5D7052] mb-1">Examiner</p>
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
          <Button onClick={handleStart}>Start the {isPart2 ? "long turn" : "interview"}</Button>
        ) : null}

        {phase === "turn" && !done ? (
          <div className="flex flex-col gap-2">
            <Button onClick={startRecording}>🎙 Record your answer</Button>
            {isPart2 && candidateTurns === 0 ? (
              <p className="text-xs text-[#78786C]">
                Speak on your own for about a minute, comparing the two photographs.
              </p>
            ) : null}
          </div>
        ) : null}

        {phase === "recording" ? (
          <div className="flex flex-col gap-2">
            <Button onClick={stopRecording} variant="outline">
              ⏹ Stop ({recSeconds}s)
            </Button>
            <p className="text-xs text-[#78786C]">Recording… click stop when you have finished.</p>
          </div>
        ) : null}

        {phase === "processing" ? (
          <p className="inline-flex items-center gap-2 text-sm text-[#5D7052]">
            <span className="audio-spinner" /> Examiner is listening…
          </p>
        ) : null}

        {phase === "grading" ? (
          <p className="inline-flex items-center gap-2 text-sm text-[#5D7052]">
            <span className="audio-spinner" /> Grading your speaking…
          </p>
        ) : null}

        {phase === "error" ? <Button onClick={handleStart}>Try again</Button> : null}
      </Card>
    </div>
  );
}
