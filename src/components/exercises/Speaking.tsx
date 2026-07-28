"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import AudioWaveformIcon from "@hugeicons/core-free-icons/AudioWaveformIcon";
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon";
import KeyboardIcon from "@hugeicons/core-free-icons/KeyboardIcon";
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon";
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon";
import Timer01Icon from "@hugeicons/core-free-icons/Timer01Icon";
import VolumeHighIcon from "@hugeicons/core-free-icons/VolumeHighIcon";
import {
  speakingOpeningAction,
  speakingTurnAction,
  gradeSpeakingAction,
} from "@/actions/speaking";
import { Button } from "@/components/ui/Button";
import {
  VoiceTurnDetector,
  type VoiceActivityUpdate,
  type VoiceTurnEndReason,
} from "@/lib/speaking/voiceActivity";
import { createRecorder } from "@/lib/speaking/recorderMime";
import { playAudioUrl, primeAudioElement } from "@/lib/speaking/audioPlayback";
import { speakingTiming } from "@/lib/speaking/timing";
import { IntegratedSourcePanel } from "@/components/exercises/IntegratedSourcePanel";
import type { ExerciseProps } from "@/components/exercises/shared";
import type { SpeakingExercise } from "@/lib/exercises/types";

// One continuous conversation: the candidate hits Record once, then the mic
// stays open for the whole session. A voice-activity detector segments turns by
// trailing silence, so each answer is auto-sent, the examiner replies, and the
// mic resumes listening — no per-turn clicking. Strict turn-taking (no
// barge-in): mic analysis is idle while the examiner speaks so its voice can't
// retrigger a turn.
type Phase =
  | "intro"
  | "connecting"
  | "examiner"
  | "preparing"
  | "listening"
  | "processing"
  | "reviewing"
  | "advancing"
  | "ending"
  | "grading"
  | "complete"
  | "error";
type Turn = { role: "examiner" | "candidate" | "peer"; text: string };
type PreflightStatus = "idle" | "testing" | "ready" | "error";
type RecordingEndReason = VoiceTurnEndReason | "manual";
type PendingTurn = {
  audioBase64: string;
  mimeType: string;
  durationMs: number;
  speechDurationMs: number;
  endReason: RecordingEndReason;
};
type TranscriptReview = {
  candidateIndexes: number[];
  drafts: Record<number, string>;
  examinerAudioUrl: string;
  done: boolean;
  uncertain: boolean;
};

const TIMER_PREFERENCE_KEY = "nexas-speaking-timer-enabled";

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

function questionCountForType(type: SpeakingExercise["type"]): number {
  switch (type) {
    case "toefl_speaking_independent":
    case "toefl_speaking_integrated":
      return 1;
    case "speaking_part2":
    case "ielts_speaking_part2":
    case "dele_speaking_monologo":
    case "dele_speaking_photo":
    case "delf_speaking_monologue":
    case "goethe_speaking_monolog":
      return 2;
    case "speaking_part3":
      return 4;
    default:
      return 5;
  }
}

function preparationMsForType(type: SpeakingExercise["type"]): number {
  switch (type) {
    case "ielts_speaking_part2":
    case "dele_speaking_monologo":
    case "delf_speaking_monologue":
    case "goethe_speaking_monolog":
      return 60000;
    case "toefl_speaking_integrated":
      return 30000;
    case "toefl_speaking_independent":
    case "speaking_part2":
    case "dele_speaking_photo":
      return 15000;
    default:
      return 0;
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
  // Timed mock papers pass exam mode. Practice keeps replay, restart, and
  // transcript controls available without changing the scoring pipeline.
  sessionMode?: "practice" | "exam";
  // Development-only visual harness used by the authenticated /dev/speaking
  // route to inspect the completed state when external AI quota is unavailable.
  developmentPreview?: "complete" | "reviewing" | "turn-error";
};

export function Speaking({
  exercise,
  onSpeakingComplete,
  gradeAction = gradeSpeakingAction,
  sessionMode = "practice",
  developmentPreview,
}: ExerciseProps & SpeakingExtraProps) {
  const speaking = exercise as SpeakingExercise;
  const router = useRouter();
  const t = useTranslations("practice.speaking");

  const timing = speakingTiming(speaking.type, sessionMode);
  const turnCap = timing.maxTurnMs;

  const [phase, setPhase] = useState<Phase>("intro");
  const [history, setHistory] = useState<Turn[]>([]);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [examinerText, setExaminerText] = useState("");
  // Who said the currently shown turn (examiner, or the Part 3 peer candidate).
  const [currentSpeaker, setCurrentSpeaker] = useState<"examiner" | "peer">("examiner");
  const [error, setError] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [pauseDetected, setPauseDetected] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [preflightStatus, setPreflightStatus] = useState<PreflightStatus>("idle");
  const [microphoneName, setMicrophoneName] = useState("");
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [preparationMs, setPreparationMs] = useState<number | null>(null);
  const [confirmEnding, setConfirmEnding] = useState(false);
  const [retryKind, setRetryKind] = useState<"session" | "turn" | "grading">("session");
  const [processingStage, setProcessingStage] = useState<"finishing" | "transcribing">("finishing");
  const [transcriptReview, setTranscriptReview] = useState<TranscriptReview | null>(null);
  const [candidateAudioStatus, setCandidateAudioStatus] = useState<
    "idle" | "playing" | "error"
  >("idle");
  const [completionResult, setCompletionResult] = useState<{ id: string; total: number; max: number } | null>(null);

  const attemptIdRef = useRef<string>(newAttemptId());
  const audioPathsRef = useRef<string[]>([]);
  const historyRef = useRef<Turn[]>([]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<VoiceTurnDetector | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const candidateAudioElRef = useRef<HTMLAudioElement | null>(null);
  const candidateAudioUrlRef = useRef("");
  const pendingTurnRef = useRef<PendingTurn | null>(null);
  const endingRef = useRef(false);
  const speakingRef = useRef(false);
  const stoppingTurnRef = useRef(false);
  const recordingStartedAtRef = useRef(0);
  const speechDurationMsRef = useRef(0);
  const endReasonRef = useRef<RecordingEndReason>("manual");
  const turnEndsAtRef = useRef(0);
  const preparationTimerRef = useRef<number | null>(null);
  const preparationEndsAtRef = useRef(0);
  const lastExaminerAudioUrlRef = useRef("");
  const discardRecordingRef = useRef(false);
  const replayAfterDiscardRef = useRef(false);

  useEffect(() => {
    setTimerEnabled(window.localStorage.getItem(TIMER_PREFERENCE_KEY) === "true");
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" || !developmentPreview) return;
    if (developmentPreview === "complete") {
      const previewTurns: Turn[] = Array.from({ length: questionCountForType(speaking.type) }, () => ({
        role: "candidate",
        text: "Preview response",
      }));
      historyRef.current = previewTurns;
      setHistory(previewTurns);
      setCompletionResult({ id: "preview", total: 0, max: 0 });
      setPhase("complete");
      return;
    }

    const previewOpening =
      "openingQuestion" in speaking
        ? speaking.openingQuestion
        : "Tell me about your free time.";
    const previewHistory: Turn[] = [
      { role: "examiner", text: previewOpening },
      {
        role: "candidate",
        text: "I usually spend my free time playing music because it helps me relax after school.",
      },
      {
        role: "examiner",
        text: "That sounds enjoyable. Do you prefer practising alone or with other people?",
      },
    ];
    if (developmentPreview === "reviewing") {
      historyRef.current = previewHistory;
      setHistory(previewHistory);
      setExaminerText(previewHistory[2].text);
      setTranscriptReview({
        candidateIndexes: [1],
        drafts: { 1: previewHistory[1].text },
        examinerAudioUrl: "",
        done: false,
        uncertain: true,
      });
      candidateAudioUrlRef.current = URL.createObjectURL(
        new Blob([new Uint8Array([0])], { type: "audio/webm" }),
      );
      setPhase("reviewing");
      return;
    }

    const errorHistory = [previewHistory[0]];
    historyRef.current = errorHistory;
    setHistory(errorHistory);
    setExaminerText(previewHistory[0].text);
    pendingTurnRef.current = {
      audioBase64: "cHJldmlldw==",
      mimeType: "audio/webm",
      durationMs: 8_000,
      speechDurationMs: 5_500,
      endReason: "manual",
    };
    candidateAudioUrlRef.current = URL.createObjectURL(
      new Blob([new Uint8Array([0])], { type: "audio/webm" }),
    );
    setRetryKind("turn");
    setError("Your answer was recorded, but the transcript failed. Retry it or record again.");
    setPhase("error");
  }, [developmentPreview, speaking]);

  // Keyboard shortcuts only act while the student is recording, and never
  // intercept typing inside a form control.
  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, select, [contenteditable='true']")) return;

      if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && phase === "listening") {
        event.preventDefault();
        stopCurrentTurn("manual");
      }

      if (event.altKey && event.key.toLowerCase() === "r" && phase === "listening" && sessionMode === "practice") {
        event.preventDefault();
        detectorRef.current?.stopWindow();
        discardRecordingRef.current = true;
        replayAfterDiscardRef.current = true;
        const recorder = recorderRef.current;
        if (recorder && recorder.state !== "inactive") recorder.stop();
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [phase, sessionMode]);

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

  function handleActivity(update: VoiceActivityUpdate) {
    setMicLevel(Math.min(1, update.rms * 12));
    speechDurationMsRef.current = Math.max(
      speechDurationMsRef.current,
      update.speechSpanMs,
    );
    const isPaused =
      update.hasVoiced && !update.speaking && update.pauseMs >= timing.pauseNoticeMs;
    setPauseDetected(isPaused);
    if (update.speaking !== speakingRef.current) {
      speakingRef.current = update.speaking;
      setIsSpeaking(update.speaking);
    }
  }

  const clearCandidateAudio = useCallback(() => {
    candidateAudioElRef.current?.pause();
    candidateAudioElRef.current = null;
    setCandidateAudioStatus("idle");
    if (candidateAudioUrlRef.current) {
      URL.revokeObjectURL(candidateAudioUrlRef.current);
      candidateAudioUrlRef.current = "";
    }
  }, []);

  function setCandidateAudio(blob: Blob) {
    clearCandidateAudio();
    candidateAudioUrlRef.current = URL.createObjectURL(blob);
  }

  const cleanup = useCallback(() => {
    if (preparationTimerRef.current !== null) {
      window.clearInterval(preparationTimerRef.current);
      preparationTimerRef.current = null;
    }
    setPreparationMs(null);
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    clearCandidateAudio();
    pendingTurnRef.current = null;
    setTranscriptReview(null);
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
    stoppingTurnRef.current = false;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setMicLevel(0);
    setPauseDetected(false);
  }, [clearCandidateAudio]);

  // Tear everything down on unmount so the mic light turns off if the user
  // navigates away mid-conversation.
  useEffect(() => () => cleanup(), [cleanup]);

  function fail(message: string) {
    cleanup();
    setRetryKind("session");
    setError(message);
    setPhase("error");
  }

  function microphoneErrorMessage(cause: unknown): string {
    if (!navigator.mediaDevices?.getUserMedia) return t("errorMicUnsupported");
    if (cause instanceof Error && cause.message === "microphone_timeout") {
      return t("errorMicTimeout");
    }
    if (cause instanceof DOMException) {
      if (cause.name === "NotAllowedError" || cause.name === "SecurityError") {
        return t("errorMicDenied");
      }
      if (cause.name === "NotFoundError" || cause.name === "DevicesNotFoundError") {
        return t("errorMicNotFound");
      }
      if (cause.name === "NotReadableError" || cause.name === "TrackStartError") {
        return t("errorMicBusy");
      }
    }
    return t("errorMicRequired");
  }

  function requestMicrophone(): Promise<MediaStream> {
    if (!navigator.mediaDevices?.getUserMedia) {
      return Promise.reject(new Error("media_devices_unavailable"));
    }

    return new Promise((resolve, reject) => {
      let settled = false;
      const timeout = window.setTimeout(() => {
        settled = true;
        reject(new Error("microphone_timeout"));
      }, 12000);

      navigator.mediaDevices
        .getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: { ideal: 1 },
            sampleRate: { ideal: 48_000 },
            sampleSize: { ideal: 16 },
          },
        })
        .then((stream) => {
          window.clearTimeout(timeout);
          if (settled) {
            stream.getTracks().forEach((track) => track.stop());
            return;
          }
          settled = true;
          resolve(stream);
        })
        .catch((cause) => {
          window.clearTimeout(timeout);
          if (!settled) {
            settled = true;
            reject(cause);
          }
        });
    });
  }

  // Play the examiner clip and resolve when it finishes OR can't play (autoplay
  // block / error) — so the conversation loop never stalls waiting on audio.
  function examinerAudioElement(): HTMLAudioElement {
    if (!audioElRef.current) audioElRef.current = new Audio();
    return audioElRef.current;
  }

  function playExaminerAudio(url: string): Promise<boolean> {
    if (!url) return Promise.resolve(false);
    return playAudioUrl(examinerAudioElement(), url);
  }

  async function speakThenAdvance(url: string, done: boolean) {
    if (endingRef.current) return;
    setPhase("examiner");
    setAudioNotice(null);
    if (url) lastExaminerAudioUrlRef.current = url;
    const played = await playExaminerAudio(url);
    if (endingRef.current) return;
    if (url && !played) setAudioNotice(t("examinerAudioUnavailable"));
    if (done) {
      await gradeAndGo(historyRef.current);
      return;
    }
    // Give phone speakers a brief tail before reopening the microphone. This
    // keeps the examiner's final phoneme out of the learner's next recording.
    await new Promise((resolve) => window.setTimeout(resolve, 200));
    if (endingRef.current) return;
    beginPreparationOrListening();
  }

  function beginPreparationOrListening() {
    const completedTurns = historyRef.current.filter((turn) => turn.role === "candidate").length;
    const duration = completedTurns === 0 && timerEnabled ? preparationMsForType(speaking.type) : 0;
    if (duration <= 0) {
      beginListening();
      return;
    }

    if (preparationTimerRef.current !== null) window.clearInterval(preparationTimerRef.current);
    preparationEndsAtRef.current = Date.now() + duration;
    setPreparationMs(duration);
    setPhase("preparing");
    preparationTimerRef.current = window.setInterval(() => {
      const left = Math.max(0, preparationEndsAtRef.current - Date.now());
      setPreparationMs(left);
      if (left <= 0) {
        if (preparationTimerRef.current !== null) window.clearInterval(preparationTimerRef.current);
        preparationTimerRef.current = null;
        setPreparationMs(null);
        beginListening();
      }
    }, 250);
  }

  function skipPreparation() {
    if (preparationTimerRef.current !== null) window.clearInterval(preparationTimerRef.current);
    preparationTimerRef.current = null;
    setPreparationMs(null);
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
    stoppingTurnRef.current = false;
    speechDurationMsRef.current = 0;
    endReasonRef.current = "manual";
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const mimeType = recorder.mimeType || "audio/webm";
      const durationMs = Math.max(
        0,
        Math.round(performance.now() - recordingStartedAtRef.current),
      );
      const speechDurationMs = Math.min(
        durationMs,
        Math.max(0, Math.round(speechDurationMsRef.current)),
      );
      stoppingTurnRef.current = false;
      if (endingRef.current) {
        finishSession();
        return;
      }
      if (discardRecordingRef.current) {
        const replay = replayAfterDiscardRef.current;
        discardRecordingRef.current = false;
        replayAfterDiscardRef.current = false;
        chunksRef.current = [];
        void resumeDiscardedTurn(replay);
        return;
      }
      void handleTurnBlob(mimeType, durationMs, speechDurationMs, endReasonRef.current);
    };
    recorder.start(timing.chunkMs);
    recordingStartedAtRef.current = performance.now();
    setIsSpeaking(false);
    setPauseDetected(false);
    speakingRef.current = false;
    setPhase("listening");
    // Detector only times the turn; the recorder above captures the audio.
    detector.start((reason) => stopCurrentTurn(reason));
  }

  function stopCurrentTurn(reason: RecordingEndReason) {
    if (stoppingTurnRef.current) return;
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;

    stoppingTurnRef.current = true;
    endReasonRef.current = reason;
    detectorRef.current?.stopWindow();
    setPauseDetected(false);
    setProcessingStage("finishing");
    setPhase("processing");
    try {
      recorder.requestData();
    } catch {
      // Safari may not expose requestData at the instant a recorder is ending.
      // The 250 ms timeslice still preserves the last available audio chunk.
    }
    recorder.stop();
  }

  async function handleTurnBlob(
    mimeType: string,
    durationMs: number,
    speechDurationMs: number,
    endReason: RecordingEndReason,
  ) {
    detectorRef.current?.stopWindow();
    setProcessingStage("transcribing");
    setPhase("processing");
    try {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const audioBase64 = await blobToBase64(blob);
      if (!audioBase64) {
        setRetryKind("turn");
        setError(t("errorTurnFailed"));
        setPhase("error");
        return;
      }
      setCandidateAudio(blob);
      pendingTurnRef.current = {
        audioBase64,
        mimeType,
        durationMs,
        speechDurationMs,
        endReason,
      };
      await submitPendingTurn();
    } catch {
      if (endingRef.current) {
        finishSession();
        return;
      }
      setRetryKind("turn");
      setError(t("errorTurnGeneric"));
      setPhase("error");
    }
  }

  async function submitPendingTurn() {
    const pending = pendingTurnRef.current;
    if (!pending) return;
    setError(null);
    setProcessingStage("transcribing");
    setPhase("processing");
    try {
      const res = await speakingTurnAction({
        exercise,
        attemptId: attemptIdRef.current,
        history: historyRef.current,
        audioBase64: pending.audioBase64,
        mimeType: pending.mimeType,
        durationMs: pending.durationMs,
        speechDurationMs: pending.speechDurationMs,
        endReason: pending.endReason,
      });
      if (endingRef.current) {
        finishSession();
        return;
      }
      if (!res.ok) {
        // Keep the exact local recording. The learner can replay it, retry the
        // provider, or deliberately record a new answer.
        setRetryKind("turn");
        setError(t("errorTurnFailed"));
        setPhase("error");
        return;
      }
      pendingTurnRef.current = null;
      setError(null);
      if (!audioPathsRef.current.includes(res.audioPath)) {
        audioPathsRef.current.push(res.audioPath);
      }
      const candidateIndex = historyRef.current.length;
      const nextHistory = [
        ...historyRef.current,
        { role: "candidate", text: res.candidateTranscript },
        { role: res.speaker, text: res.examinerText },
      ] satisfies Turn[];
      historyRef.current = nextHistory;
      setHistory(nextHistory);
      setCurrentSpeaker(res.speaker);
      setExaminerText(res.examinerText);

      const shouldReview =
        res.transcriptNeedsReview ||
        pending.endReason === "max" ||
        (sessionMode === "practice" && res.done === true);
      if (shouldReview) {
        const candidateIndexes =
          sessionMode === "practice" && res.done
            ? nextHistory.flatMap((turn, index) => (turn.role === "candidate" ? [index] : []))
            : [candidateIndex];
        const drafts = Object.fromEntries(
          candidateIndexes.map((index) => [index, nextHistory[index]?.text ?? ""]),
        );
        setTranscriptReview({
          candidateIndexes,
          drafts,
          examinerAudioUrl: res.examinerAudioUrl,
          done: res.done,
          uncertain: res.transcriptNeedsReview,
        });
        setPhase("reviewing");
        return;
      }

      clearCandidateAudio();
      await continueAcceptedTurn(res.examinerAudioUrl, res.done);
    } catch {
      if (endingRef.current) {
        finishSession();
        return;
      }
      setRetryKind("turn");
      setError(t("errorTurnGeneric"));
      setPhase("error");
    }
  }

  async function continueAcceptedTurn(examinerAudioUrl: string, done: boolean) {
    if (!done) {
      setPhase("advancing");
      await new Promise((resolve) => window.setTimeout(resolve, 220));
    }
    await speakThenAdvance(examinerAudioUrl, done);
  }

  function updateTranscriptDraft(index: number, text: string) {
    setTranscriptReview((current) =>
      current
        ? { ...current, drafts: { ...current.drafts, [index]: text } }
        : current,
    );
  }

  function confirmTranscriptReview() {
    if (!transcriptReview) return;
    const corrected = historyRef.current.map((turn, index) => {
      const draft = transcriptReview.drafts[index]?.trim();
      return draft && turn.role === "candidate" ? { ...turn, text: draft } : turn;
    });
    historyRef.current = corrected;
    setHistory(corrected);
    const { examinerAudioUrl, done } = transcriptReview;
    setTranscriptReview(null);
    clearCandidateAudio();
    void continueAcceptedTurn(examinerAudioUrl, done);
  }

  async function replayCandidateAnswer() {
    if (!candidateAudioUrlRef.current) return;
    if (!candidateAudioElRef.current) candidateAudioElRef.current = new Audio();
    setCandidateAudioStatus("playing");
    const played = await playAudioUrl(
      candidateAudioElRef.current,
      candidateAudioUrlRef.current,
    );
    setCandidateAudioStatus(played ? "idle" : "error");
  }

  function recordTurnAgain() {
    pendingTurnRef.current = null;
    clearCandidateAudio();
    setError(null);
    setRetryKind("session");
    beginListening();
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
        setRetryKind("grading");
        setError(res.error);
        setPhase("error");
        return;
      }
      setCompletionResult(res);
      setPhase("complete");
      if (onSpeakingComplete) {
        onSpeakingComplete(res);
        return;
      }
    } catch {
      setRetryKind("grading");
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
      setPreflightStatus("idle");
      setMicrophoneName("");
      setPhase("intro");
    }
  }

  async function testMicrophone() {
    setPhase("intro");
    setError(null);
    setAudioNotice(null);
    setPreflightStatus("testing");
    cleanup();
    try {
      const stream = await requestMicrophone();
      streamRef.current = stream;
      const detector = new VoiceTurnDetector(stream, {
        onActivity: handleActivity,
        silenceMs: timing.silenceMs,
        maxTurnMs: timing.maxTurnMs,
      });
      detectorRef.current = detector;
      detector.monitor();
      setMicrophoneName(stream.getAudioTracks()[0]?.label || t("microphoneDefault"));
      setPreflightStatus("ready");
    } catch (cause) {
      cleanup();
      setError(microphoneErrorMessage(cause));
      setPreflightStatus("error");
      setRetryKind("session");
      setPhase("error");
    }
  }

  async function startSession() {
    // This must run before the first await so iOS treats it as part of the
    // learner's Start-button gesture. Later turns reuse the same audio element.
    primeAudioElement(examinerAudioElement());
    setError(null);
    setAudioNotice(null);
    setConfirmEnding(false);
    setCompletionResult(null);
    setRetryKind("session");
    endingRef.current = false;
    historyRef.current = [];
    setHistory([]);
    setCurrentSpeaker("examiner");
    setExaminerText("");
    audioPathsRef.current = [];
    pendingTurnRef.current = null;
    clearCandidateAudio();
    setTranscriptReview(null);
    attemptIdRef.current = newAttemptId();
    setPhase("connecting");
    try {
      const existingStream = streamRef.current;
      if (existingStream && !existingStream.active) {
        detectorRef.current?.close();
        detectorRef.current = null;
      }
      const stream = existingStream?.active
        ? existingStream
        : await requestMicrophone();
      streamRef.current = stream;
      detectorRef.current?.stopWindow();
      if (!detectorRef.current) {
        detectorRef.current = new VoiceTurnDetector(stream, {
          onActivity: handleActivity,
          silenceMs: timing.silenceMs,
          maxTurnMs: timing.maxTurnMs,
        });
      }
      setMicrophoneName(stream.getAudioTracks()[0]?.label || t("microphoneDefault"));
      setPreflightStatus("ready");
      const res = await speakingOpeningAction({ exercise });
      if (!res.ok) {
        fail(t("errorStartFailed"));
        return;
      }
      setExaminerText(res.text);
      pushHistory([{ role: "examiner", text: res.text }]);
      await speakThenAdvance(res.audioUrl, false); // gesture-activated → autoplay allowed
    } catch (cause) {
      setPreflightStatus("error");
      fail(microphoneErrorMessage(cause));
    }
  }

  // Force the current turn to end without stopping the session — a fallback for
  // when silence detection mistunes (noisy room, quiet speaker).
  function endTurnNow() {
    stopCurrentTurn("manual");
  }

  function requestEndConversation() {
    setConfirmEnding(true);
  }

  function endConversation() {
    setConfirmEnding(false);
    endingRef.current = true;
    setPhase("ending");
    audioElRef.current?.pause();
    detectorRef.current?.stopWindow();
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop(); // onstop → finishSession (endingRef is set)
    } else {
      finishSession();
    }
  }

  async function resumeDiscardedTurn(replay: boolean) {
    if (replay && lastExaminerAudioUrlRef.current) {
      setPhase("examiner");
      setAudioNotice(null);
      const played = await playExaminerAudio(lastExaminerAudioUrlRef.current);
      if (!played) setAudioNotice(t("examinerAudioUnavailable"));
    } else {
      // Restarting keeps the same listening phase, so reset the independent
      // countdown clock explicitly instead of waiting for a phase change.
      turnEndsAtRef.current = Date.now() + turnCap;
      setRemainingMs(turnCap);
    }
    if (!endingRef.current) beginListening();
  }

  function discardCurrentRecording(replay: boolean) {
    if (phase !== "listening" || discardRecordingRef.current) return;
    detectorRef.current?.stopWindow();
    discardRecordingRef.current = true;
    replayAfterDiscardRef.current = replay;
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    } else {
      discardRecordingRef.current = false;
      replayAfterDiscardRef.current = false;
      void resumeDiscardedTurn(replay);
    }
  }

  function toggleTimerPreference() {
    setTimerEnabled((enabled) => {
      const next = !enabled;
      window.localStorage.setItem(TIMER_PREFERENCE_KEY, String(next));
      return next;
    });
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
  const totalQuestions = questionCountForType(speaking.type);
  const currentQuestion = Math.min(
    totalQuestions,
    phase === "reviewing" ? Math.max(1, candidateTurns) : candidateTurns + 1,
  );
  const progressPercent = Math.round((candidateTurns / totalQuestions) * 100);
  const latestCandidateTranscript = [...history].reverse().find((turn) => turn.role === "candidate")?.text;
  const reviewHasEmpty =
    transcriptReview?.candidateIndexes.some(
      (index) => !(transcriptReview.drafts[index] ?? "").trim(),
    ) ?? false;
  const stateCopy = {
    intro: [t("stateReady"), t("stateReadyHint")],
    connecting: [t("stateConnecting"), t("stateConnectingHint")],
    examiner: [t("stateExaminer"), t("stateExaminerHint")],
    preparing: [t("statePreparing"), t("statePreparingHint")],
    listening: [
      pauseDetected
        ? t("stateRecordingPause")
        : isSpeaking
          ? t("stateRecordingActive")
          : t("stateRecordingWaiting"),
      pauseDetected
        ? t("stateRecordingPauseHint")
        : isSpeaking
          ? t("stateRecordingActiveHint")
          : t("stateRecordingWaitingHint"),
    ],
    processing:
      processingStage === "finishing"
        ? [t("stateFinishing"), t("stateFinishingHint")]
        : [t("stateProcessing"), t("stateProcessingHint")],
    reviewing: [t("stateReviewing"), t("stateReviewingHint")],
    advancing: [t("stateAdvancing"), t("stateAdvancingHint")],
    ending: [t("stateEnding"), t("stateEndingHint")],
    grading: [t("stateGrading"), t("stateGradingHint")],
    complete: [t("stateComplete"), t("stateCompleteHint")],
    error: [t("stateError"), t("stateErrorHint")],
  } satisfies Record<Phase, [string, string]>;
  const [stateLabel, stateHint] = stateCopy[phase];

  return (
    <section data-testid="speaking-workspace" className="mx-auto w-full max-w-[1120px]">
      <header className="mb-5 px-1 sm:mb-6">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#5D7052]">
          {speaking.exam} · {t("labelSuffix")}
        </p>
        <h1 className="max-w-3xl text-pretty font-display text-2xl font-bold leading-tight text-[#2C2C24] sm:text-3xl">
          {speaking.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#676256]">{t("intro")}</p>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-5">
        <div
          role="region"
          aria-label={t("workspaceLabel")}
          className="overflow-hidden rounded-2xl border border-[#D8D2C8] bg-[#FEFEFA]"
        >
          <div className="flex flex-col gap-3 border-b border-[#E4DED5] bg-[#F7F4EE] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div
              key={phase}
              className="speaking-state-enter flex min-w-0 items-start gap-3"
              aria-live="polite"
              aria-atomic="true"
            >
              <span
                className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                  phase === "error"
                    ? "border-[#A85448]/30 bg-[#A85448]/10 text-[#A85448]"
                    : phase === "listening" ||
                        phase === "preparing" ||
                        phase === "reviewing" ||
                        phase === "complete"
                      ? "border-[#5D7052]/30 bg-[#5D7052]/10 text-[#5D7052]"
                      : "border-[#183F73]/20 bg-[#183F73]/[0.08] text-[#183F73]"
                }`}
              >
                <HugeiconsIcon
                  icon={
                    phase === "error"
                      ? Alert02Icon
                      : phase === "complete" || (phase === "intro" && preflightStatus === "ready")
                        ? CheckmarkCircle02Icon
                        : phase === "preparing"
                          ? Timer01Icon
                          : phase === "reviewing"
                            ? KeyboardIcon
                          : phase === "advancing"
                            ? ArrowRight01Icon
                          : phase === "examiner"
                            ? VolumeHighIcon
                            : phase === "connecting" ||
                                phase === "processing" ||
                                phase === "ending" ||
                                phase === "grading"
                              ? AudioWaveformIcon
                              : Mic01Icon
                  }
                  size={18}
                  strokeWidth={2}
                  aria-hidden
                />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-[#2C2C24]">{stateLabel}</p>
                <p className="mt-0.5 text-sm leading-5 text-[#676256]">{stateHint}</p>
              </div>
            </div>
            <p className="shrink-0 text-sm font-bold tabular-nums text-[#4A4A40]">
              {t("questionProgress", { current: currentQuestion, total: totalQuestions })}
            </p>
          </div>

          <div className="px-4 py-5 sm:px-6 sm:py-6">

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
                  className="h-48 w-full rounded-lg object-cover"
                />
              ) : (
                <div
                  key={i}
                    className="flex h-48 w-full items-center justify-center rounded-lg border border-[#DED8CF] bg-[#F5F1E8] p-4 text-center text-sm text-[#676256]"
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
          <div className="mb-6 rounded-xl border border-[#DED8CF] bg-[#F5F1E8] px-5 py-4">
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
          <div className="mb-6 rounded-xl border border-[#DED8CF] bg-[#F5F1E8] px-5 py-4">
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
        {(phase === "examiner" ||
          phase === "preparing" ||
          phase === "listening" ||
          phase === "processing" ||
          phase === "advancing") && examinerText ? (
          <div className="mb-5 border-y border-[#D8D2C8] py-5">
            <p
              className={`mb-2 text-xs font-bold uppercase tracking-[0.12em] ${
                speakerIsPeer ? "text-[#A8763E]" : "text-[#5D7052]"
              }`}
            >
              {speakerIsPeer ? t("otherCandidate") : t("examiner")}
            </p>
            {/* examinerText is AI-generated turn content — rendered verbatim (R6). */}
            <p className="max-w-[68ch] text-lg leading-7 text-[#2C2C24]">{examinerText}</p>
          </div>
        ) : null}

        {error ? (
          <div role="alert" className="mb-4 rounded-lg border border-[#A85448]/30 bg-[#A85448]/10 px-4 py-3 text-sm font-bold text-[#8F4037]">
            {error}
          </div>
        ) : null}

        {audioNotice ? (
          <div role="status" className="mb-4 flex items-start gap-2 rounded-lg border border-[#8F5E35]/25 bg-[#8F5E35]/8 px-4 py-3 text-sm text-[#6F492C]">
            <HugeiconsIcon icon={Alert02Icon} size={18} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden />
            <span>{audioNotice}</span>
          </div>
        ) : null}

        {/* Controls */}
        {phase === "intro" ? (
          <div className="speaking-state-enter">
            <Button onClick={startSession} size="lg" className="w-full sm:w-auto">
              <HugeiconsIcon icon={Mic01Icon} size={19} strokeWidth={2.2} aria-hidden />
              {t(startKey)}
              <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2.2} aria-hidden />
            </Button>

            <div className="mt-5 border-t border-[#E4DED5] pt-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-[#2C2C24]">{t("microphoneCheckHeading")}</p>
                  <p className="mt-0.5 text-sm leading-5 text-[#676256]">{t("microphoneCheckHint")}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={testMicrophone}
                  disabled={preflightStatus === "testing"}
                  className="w-full shrink-0 sm:w-auto"
                >
                  <HugeiconsIcon
                    icon={preflightStatus === "ready" ? Refresh01Icon : Mic01Icon}
                    size={17}
                    strokeWidth={2}
                    aria-hidden
                  />
                  {preflightStatus === "testing"
                    ? t("microphoneTesting")
                    : preflightStatus === "ready"
                      ? t("microphoneRetest")
                      : t("microphoneTest")}
                </Button>
              </div>
              {preflightStatus === "ready" ? (
                <div className="mt-4 rounded-lg border border-[#5D7052]/25 bg-[#5D7052]/[0.07] px-4 py-3" aria-live="polite">
                  <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#486040]">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} strokeWidth={2} aria-hidden />
                    <span>{t("microphoneReady")}</span>
                  </div>
                  <MicrophoneLevel level={micLevel} label={t("inputLevel")} />
                  <p className="mt-2 truncate text-xs text-[#676256]" title={microphoneName}>
                    {microphoneName}
                  </p>
                </div>
              ) : null}
            </div>

            <ol className="mt-5 grid border-t border-[#E4DED5] pt-5 sm:grid-cols-3 sm:divide-x sm:divide-[#E4DED5]">
              {[
                [t("flowListen"), t("flowListenHint")],
                [t("flowSpeak"), t("flowSpeakHint")],
                [t("flowContinue"), t("flowContinueHint")],
              ].map(([label, hint], index) => (
                <li key={label} className="flex gap-3 py-2 first:pt-0 last:pb-0 sm:px-4 sm:py-0 sm:first:pl-0 sm:last:pr-0">
                  <span className="mt-0.5 text-sm font-bold tabular-nums text-[#5D7052]">0{index + 1}</span>
                  <span>
                    <span className="block text-sm font-bold text-[#2C2C24]">{label}</span>
                    <span className="mt-0.5 block text-[13px] leading-5 text-[#676256]">{hint}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {phase === "connecting" ? (
          <StatusActivity label={t("connecting")} />
        ) : null}

        {phase === "preparing" ? (
          <div className="speaking-state-enter py-3" aria-live="polite">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#676256]">
              {t("preparationTime")}
            </p>
            <p className="mt-2 font-display text-5xl font-bold tabular-nums text-[#2C2C24]">
              {formatClock(preparationMs ?? 0)}
            </p>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#676256]">{t("preparationGuidance")}</p>
            {sessionMode === "practice" ? (
              <Button onClick={skipPreparation} variant="outline" className="mt-5">
                {t("startAnswerNow")}
              </Button>
            ) : null}
          </div>
        ) : null}

        {phase === "listening" ? (
          <div className="speaking-state-enter flex flex-col gap-4">
            {timerEnabled && remainingMs !== null ? (
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm tabular-nums">
                <span className="font-bold text-[#2C2C24]">
                  {t("speakingTime", { time: formatClock(turnCap - remainingMs) })}
                </span>
                <span className={remainingMs <= 10000 ? "font-bold text-[#A85448]" : "text-[#676256]"}>
                  {t("timeLimit", { time: formatClock(turnCap) })}
                </span>
              </div>
            ) : null}
            <div className="max-w-lg space-y-3 rounded-xl border border-[#C9D4C3] bg-[#F7FAF4] p-4">
              <div className="inline-flex items-center gap-2 text-sm font-bold text-[#2C2C24]">
                <HugeiconsIcon icon={Mic01Icon} size={18} strokeWidth={2} className="text-[#5D7052]" aria-hidden />
                {pauseDetected
                  ? t("stateRecordingPause")
                  : isSpeaking
                    ? t("keepGoing")
                    : t("speakNow")}
              </div>
              <MicrophoneLevel level={micLevel} label={t("inputLevel")} />
              {pauseDetected ? (
                <p className="text-xs font-medium leading-5 text-[#486040]" role="status">
                  {t("stateRecordingPauseHint")}
                </p>
              ) : null}
              <p className="truncate text-xs text-[#676256]" title={microphoneName}>
                {microphoneName}
              </p>
            </div>
            {isLongTurn && candidateTurns === 0 ? (
              <p className="text-xs text-[#676256]">{t("longTurnHint")}</p>
            ) : null}
            {isPart3 && candidateTurns === 0 ? (
              <p className="text-xs text-[#676256]">{t("discussionHint")}</p>
            ) : null}
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button
                onClick={endTurnNow}
                className="min-w-44"
                aria-keyshortcuts="Control+Enter Meta+Enter"
              >
                {t("doneSpeaking")}
              </Button>
              {!confirmEnding ? (
                <Button onClick={requestEndConversation} variant="ghost">
                  {t("endConversation")}
                </Button>
              ) : null}
            </div>
            {confirmEnding ? (
              <EndConfirmation
                heading={t("confirmEndHeading")}
                hint={t("confirmEndHint")}
                endLabel={t("confirmEndAction")}
                keepLabel={t("keepPractising")}
                onEnd={endConversation}
                onKeep={() => setConfirmEnding(false)}
              />
            ) : null}
            {sessionMode === "practice" ? (
              <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[#E4DED5] pt-4">
                <button
                  type="button"
                  onClick={() => discardCurrentRecording(true)}
                  aria-keyshortcuts="Alt+R"
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#4A4A40] underline-offset-4 hover:text-[#183F73] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#183F73] focus-visible:ring-offset-2"
                >
                  <HugeiconsIcon icon={VolumeHighIcon} size={17} strokeWidth={2} aria-hidden />
                  {t("replayQuestion")}
                </button>
                <button
                  type="button"
                  onClick={() => discardCurrentRecording(false)}
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#4A4A40] underline-offset-4 hover:text-[#183F73] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#183F73] focus-visible:ring-offset-2"
                >
                  <HugeiconsIcon icon={Refresh01Icon} size={17} strokeWidth={2} aria-hidden />
                  {t("restartAnswer")}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {sessionMode === "practice" &&
        latestCandidateTranscript &&
        (phase === "examiner" || phase === "processing" || phase === "advancing") ? (
          <details className="mt-5 border-t border-[#E4DED5] pt-4">
            <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold text-[#4A4A40] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#183F73]">
              {t("viewTranscript")}
            </summary>
            <p className="mt-2 max-w-[68ch] border-l-2 border-[#B9C5B3] pl-4 text-sm leading-6 text-[#4A4A40]">
              {latestCandidateTranscript}
            </p>
          </details>
        ) : null}

        {phase === "reviewing" && transcriptReview ? (
          <div className="speaking-state-enter space-y-4" aria-live="polite">
            {transcriptReview.uncertain ? (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-[#8F5E35]/25 bg-[#8F5E35]/[0.08] px-4 py-3 text-sm leading-6 text-[#6F492C]"
              >
                <HugeiconsIcon
                  icon={Alert02Icon}
                  size={18}
                  strokeWidth={2}
                  className="mt-0.5 shrink-0"
                  aria-hidden
                />
                <span>{t("transcriptUncertain")}</span>
              </div>
            ) : null}

            {transcriptReview.candidateIndexes.map((index) => {
              const answerNumber = history
                .slice(0, index + 1)
                .filter((turn) => turn.role === "candidate").length;
              const label = t("transcriptCorrectionLabel", { number: answerNumber });
              return (
                <div key={index}>
                  <label
                    htmlFor={`speaking-transcript-${index}`}
                    className="mb-2 block text-sm font-bold text-[#2C2C24]"
                  >
                    {label}
                  </label>
                  {sessionMode === "practice" ? (
                    <textarea
                      id={`speaking-transcript-${index}`}
                      value={transcriptReview.drafts[index] ?? ""}
                      onChange={(event) => updateTranscriptDraft(index, event.target.value)}
                      rows={3}
                      className="min-h-24 w-full resize-y rounded-lg border border-[#BDB6AA] bg-white px-3 py-2.5 text-sm leading-6 text-[#2C2C24] outline-none transition-colors focus:border-[#183F73] focus:ring-2 focus:ring-[#183F73]/20"
                    />
                  ) : (
                    <p
                      id={`speaking-transcript-${index}`}
                      className="rounded-lg border border-[#D8D2C8] bg-[#F7F4EE] px-4 py-3 text-sm leading-6 text-[#2C2C24]"
                    >
                      {transcriptReview.drafts[index]}
                    </p>
                  )}
                </div>
              );
            })}

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {candidateAudioUrlRef.current ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void replayCandidateAnswer()}
                  disabled={candidateAudioStatus === "playing"}
                  aria-busy={candidateAudioStatus === "playing"}
                >
                  <HugeiconsIcon icon={VolumeHighIcon} size={17} strokeWidth={2} aria-hidden />
                  {candidateAudioStatus === "playing"
                    ? t("replayingYourAnswer")
                    : t("replayYourAnswer")}
                </Button>
              ) : null}
              <Button
                type="button"
                onClick={confirmTranscriptReview}
                disabled={reviewHasEmpty}
              >
                {sessionMode === "practice" ? t("saveTranscript") : t("continueConversation")}
                <HugeiconsIcon icon={ArrowRight01Icon} size={17} strokeWidth={2} aria-hidden />
              </Button>
            </div>
            {candidateAudioStatus === "error" ? (
              <p role="alert" className="text-sm leading-6 text-[#A85448]">
                {t("replayYourAnswerError")}
              </p>
            ) : null}
          </div>
        ) : null}

        {phase === "processing" ? (
          <StatusActivity
            label={
              processingStage === "finishing"
                ? t("stateFinishingHint")
                : t("processingStatus")
            }
          />
        ) : null}

        {phase === "advancing" ? <StatusActivity label={t("advancingStatus")} /> : null}

        {phase === "ending" ? <StatusActivity label={t("endingStatus")} /> : null}

        {phase === "grading" ? (
          <StatusActivity label={t("grading")} />
        ) : null}

        {phase === "complete" && completionResult ? (
          <div className="speaking-state-enter py-3">
            <div className="flex items-start gap-3">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={24} strokeWidth={2} className="mt-0.5 shrink-0 text-[#5D7052]" aria-hidden />
              <div>
                <h2 className="font-sans text-lg font-bold text-[#2C2C24]">{t("completeHeading")}</h2>
                <p className="mt-1 max-w-xl text-sm leading-6 text-[#676256]">
                  {t("completeSummary", { complete: candidateTurns, total: totalQuestions })}
                </p>
              </div>
            </div>
            <Button onClick={() => router.push(`/dashboard/speaking/${completionResult.id}`)} className="mt-5">
              {t("viewFeedback")}
              <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} aria-hidden />
            </Button>
          </div>
        ) : null}

        {/* While the examiner speaks, still let the user bail out of the session. */}
        {phase === "examiner" || phase === "preparing" || phase === "processing" || phase === "advancing" ? (
          <div className="mt-3">
            {!confirmEnding ? (
              <Button onClick={requestEndConversation} variant="outline">
                {t("endConversation")}
              </Button>
            ) : (
              <EndConfirmation
                heading={t("confirmEndHeading")}
                hint={t("confirmEndHint")}
                endLabel={t("confirmEndAction")}
                keepLabel={t("keepPractising")}
                onEnd={endConversation}
                onKeep={() => setConfirmEnding(false)}
              />
            )}
          </div>
        ) : null}

        {phase === "error" ? (
          retryKind === "turn" ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {candidateAudioUrlRef.current ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void replayCandidateAnswer()}
                  disabled={candidateAudioStatus === "playing"}
                  aria-busy={candidateAudioStatus === "playing"}
                >
                  <HugeiconsIcon icon={VolumeHighIcon} size={17} strokeWidth={2} aria-hidden />
                  {candidateAudioStatus === "playing"
                    ? t("replayingYourAnswer")
                    : t("replayYourAnswer")}
                </Button>
              ) : null}
              {pendingTurnRef.current ? (
                <Button type="button" onClick={() => void submitPendingTurn()}>
                  {t("retryTranscript")}
                </Button>
              ) : null}
              <Button type="button" variant="ghost" onClick={recordTurnAgain}>
                <HugeiconsIcon icon={Refresh01Icon} size={17} strokeWidth={2} aria-hidden />
                {t("recordAgain")}
              </Button>
              {candidateAudioStatus === "error" ? (
                <p role="alert" className="basis-full text-sm leading-6 text-[#A85448]">
                  {t("replayYourAnswerError")}
                </p>
              ) : null}
            </div>
          ) : (
            <Button
              onClick={
                retryKind === "grading"
                  ? () => void gradeAndGo(historyRef.current)
                  : preflightStatus === "error"
                    ? testMicrophone
                    : startSession
              }
            >
              {retryKind === "grading"
                ? t("retrySaving")
                : preflightStatus === "error"
                  ? t("microphoneTest")
                  : t("tryAgain")}
            </Button>
          )
        ) : null}
          </div>
        </div>

        <aside
          className="rounded-2xl border border-[#D8D2C8] bg-[#F7F4EE] p-4 sm:p-5"
          aria-label={t("sessionOverview")}
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-sans text-base font-bold text-[#2C2C24]">{t("progressHeading")}</h2>
              <span className="text-sm font-bold tabular-nums text-[#5D7052]">{progressPercent}%</span>
            </div>
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#DDD8CF]"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={totalQuestions}
              aria-valuenow={candidateTurns}
              aria-label={t("progressHeading")}
            >
              <span
                className="block h-full origin-left rounded-full bg-[#5D7052] transition-transform duration-200 motion-reduce:transition-none"
                style={{ transform: `scaleX(${candidateTurns / totalQuestions})` }}
              />
            </div>
            <p className="mt-2 text-sm leading-5 text-[#676256]">
              {t("answersComplete", { complete: candidateTurns, total: totalQuestions })}
            </p>
          </div>

          <div className="mt-5 border-t border-[#D8D2C8] pt-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-sans text-base font-bold text-[#2C2C24]">
                  {sessionMode === "practice" ? t("practiceMode") : t("examMode")}
                </h2>
                <p className="mt-1 text-[13px] leading-5 text-[#676256]">
                  {sessionMode === "practice" ? t("practiceModeHint") : t("examModeHint")}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-4 border-y border-[#D8D2C8] py-4">
              <div className="flex min-w-0 items-start gap-2.5">
                <HugeiconsIcon
                  icon={Timer01Icon}
                  size={18}
                  strokeWidth={2}
                  className="mt-0.5 shrink-0 text-[#5D7052]"
                  aria-hidden
                />
                <div>
                  <p className="text-sm font-bold text-[#2C2C24]">{t("optionalTimer")}</p>
                  <p id="speaking-timer-hint" className="mt-0.5 text-[13px] leading-5 text-[#676256]">
                    {t("optionalTimerHint")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={timerEnabled}
                aria-describedby="speaking-timer-hint"
                aria-label={t("optionalTimer")}
                onClick={toggleTimerPreference}
                disabled={phase !== "intro"}
                className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#183F73] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${
                  timerEnabled ? "border-[#5D7052] bg-[#5D7052]" : "border-[#BDB6AA] bg-[#DDD8CF]"
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 motion-reduce:transition-none ${
                    timerEnabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="mt-4 flex items-start gap-2.5 text-[13px] leading-5 text-[#676256]">
              <HugeiconsIcon icon={KeyboardIcon} size={17} strokeWidth={2} className="mt-0.5 shrink-0" aria-hidden />
              <p>{sessionMode === "practice" ? t("practiceShortcuts") : t("examShortcuts")}</p>
            </div>
          </div>

        </aside>
      </div>
    </section>
  );
}

function MicrophoneLevel({ level, label }: { level: number; label: string }) {
  const percentage = Math.round(Math.min(1, Math.max(0, level)) * 100);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        className="h-2 min-w-28 flex-1 overflow-hidden rounded-full bg-[#D8D2C8]"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
      >
        <span
          className="block h-full origin-left rounded-full bg-[#5D7052] transition-transform duration-150 motion-reduce:transition-none"
          style={{ transform: `scaleX(${Math.max(0.025, level)})` }}
        />
      </div>
      <span className="shrink-0 text-xs font-medium text-[#676256]">{label}</span>
    </div>
  );
}

function StatusActivity({ label }: { label: string }) {
  return (
    <div className="speaking-state-enter flex min-h-12 items-center gap-3 text-sm font-bold text-[#4A4A40]" role="status">
      <span className="audio-spinner motion-reduce:animate-none" aria-hidden />
      <span>{label}</span>
    </div>
  );
}

function EndConfirmation({
  heading,
  hint,
  endLabel,
  keepLabel,
  onEnd,
  onKeep,
}: {
  heading: string;
  hint: string;
  endLabel: string;
  keepLabel: string;
  onEnd: () => void;
  onKeep: () => void;
}) {
  return (
    <div role="alert" className="speaking-state-enter border-y border-[#CFAE9B] bg-[#FBF6F1] px-3 py-4 sm:px-4">
      <p className="font-bold text-[#2C2C24]">{heading}</p>
      <p className="mt-1 text-sm leading-6 text-[#676256]">{hint}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button type="button" variant="outline" size="sm" onClick={onEnd}>
          {endLabel}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onKeep}>
          {keepLabel}
        </Button>
      </div>
    </div>
  );
}
