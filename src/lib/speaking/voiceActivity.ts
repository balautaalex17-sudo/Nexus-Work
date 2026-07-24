// Client-only voice-activity detector for the Speaking simulator's continuous
// open-mic loop. The component owns MediaRecorder; this module only decides
// whether the learner is speaking, thinking, or genuinely finished.

export type VoiceTurnEndReason = "silence" | "max";

export interface VoiceActivityUpdate {
  rms: number;
  speaking: boolean;
  hasVoiced: boolean;
  /** Time from the first detected voice frame to the latest one. */
  speechSpanMs: number;
  pauseMs: number;
  remainingGraceMs: number;
}

export interface VoiceTurnOptions {
  /** Trailing silence after speech that ends the turn. */
  silenceMs?: number;
  /** Minimum listening time before a turn may end. */
  minSpeechMs?: number;
  /** Absolute safety cap so a broken/noisy microphone cannot listen forever. */
  maxTurnMs?: number;
  /** Per-frame state for the microphone meter and pause reassurance. */
  onActivity?: (update: VoiceActivityUpdate) => void;
}

interface TrackerOptions {
  silenceMs: number;
  minSpeechMs: number;
  maxTurnMs: number;
  initialNoiseFloor?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Pure endpointing state machine. "Hysteresis" means speech uses a lower
 * threshold once it has started, so quiet endings are not reclassified as
 * room noise. Keeping this separate from Web Audio makes real pause sequences
 * deterministic in tests.
 */
export class VoiceActivityTracker {
  private readonly silenceMs: number;
  private readonly minSpeechMs: number;
  private readonly maxTurnMs: number;
  private readonly startTs: number;
  private noiseFloor: number;
  private hasVoiced = false;
  private firstVoiceTs: number | null = null;
  private lastVoiceTs: number;
  private ended = false;

  constructor(options: TrackerOptions, startTs = 0) {
    this.silenceMs = options.silenceMs;
    this.minSpeechMs = options.minSpeechMs;
    this.maxTurnMs = options.maxTurnMs;
    this.startTs = startTs;
    this.lastVoiceTs = startTs;
    this.noiseFloor = options.initialNoiseFloor ?? 0.008;
  }

  sample(rms: number, now: number): {
    update: VoiceActivityUpdate;
    endReason: VoiceTurnEndReason | null;
  } {
    const startThreshold = clamp(this.noiseFloor * 2.1 + 0.006, 0.014, 0.08);
    const continuationThreshold = clamp(this.noiseFloor * 1.15 + 0.002, 0.007, 0.055);
    const speaking = rms > (this.hasVoiced ? continuationThreshold : startThreshold);

    if (speaking) {
      if (!this.hasVoiced) this.firstVoiceTs = now;
      this.hasVoiced = true;
      this.lastVoiceTs = now;
    } else if (!this.hasVoiced && rms <= Math.max(0.015, this.noiseFloor * 1.5)) {
      // Calibrate only before the learner starts. The previous implementation
      // kept adapting here during speech and absorbed quiet syllables into the
      // floor, which raised its own threshold until it cut the learner off.
      this.noiseFloor = this.noiseFloor * 0.92 + rms * 0.08;
    }

    const elapsed = now - this.startTs;
    const pauseMs = this.hasVoiced ? Math.max(0, now - this.lastVoiceTs) : 0;
    const update: VoiceActivityUpdate = {
      rms,
      speaking,
      hasVoiced: this.hasVoiced,
      speechSpanMs:
        this.firstVoiceTs === null ? 0 : Math.max(0, this.lastVoiceTs - this.firstVoiceTs),
      pauseMs,
      remainingGraceMs: Math.max(0, this.silenceMs - pauseMs),
    };

    if (this.ended) return { update, endReason: null };

    const endBySilence =
      this.hasVoiced && elapsed >= this.minSpeechMs && pauseMs >= this.silenceMs;
    const endByMax = elapsed >= this.maxTurnMs;
    if (endBySilence || endByMax) {
      this.ended = true;
      return { update, endReason: endBySilence ? "silence" : "max" };
    }
    return { update, endReason: null };
  }
}

function frameRms(data: Uint8Array<ArrayBuffer>): number {
  let sum = 0;
  for (let i = 0; i < data.length; i += 1) {
    const value = (data[i] - 128) / 128;
    sum += value * value;
  }
  return Math.sqrt(sum / data.length);
}

export class VoiceTurnDetector {
  private readonly stream: MediaStream;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private data: Uint8Array<ArrayBuffer> | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  private readonly silenceMs: number;
  private readonly minSpeechMs: number;
  private readonly maxTurnMs: number;
  private readonly onActivity?: (update: VoiceActivityUpdate) => void;

  constructor(stream: MediaStream, options: VoiceTurnOptions = {}) {
    this.stream = stream;
    this.silenceMs = options.silenceMs ?? 3_500;
    this.minSpeechMs = options.minSpeechMs ?? 500;
    this.maxTurnMs = options.maxTurnMs ?? 90_000;
    this.onActivity = options.onActivity;
  }

  private ensureGraph() {
    if (this.ctx) return;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error("Web Audio API is not available in this browser.");
    this.ctx = new Ctor();
    this.source = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.source.connect(this.analyser);
    this.data = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
  }

  /**
   * Begin one listening window. The callback fires exactly once after genuine
   * trailing silence or the absolute safety cap.
   */
  start(onTurnEnd: (reason: VoiceTurnEndReason) => void) {
    this.ensureGraph();
    void this.ctx?.resume();
    const analyser = this.analyser!;
    const data = this.data!;
    const startTs = performance.now();
    const tracker = new VoiceActivityTracker(
      {
        silenceMs: this.silenceMs,
        minSpeechMs: this.minSpeechMs,
        maxTurnMs: this.maxTurnMs,
      },
      startTs,
    );

    this.stopWindow();
    this.timer = setInterval(() => {
      analyser.getByteTimeDomainData(data);
      const { update, endReason } = tracker.sample(frameRms(data), performance.now());
      this.onActivity?.(update);
      if (endReason) {
        this.stopWindow();
        onTurnEnd(endReason);
      }
    }, 60);
  }

  /** Monitor input without opening a scored speaking turn. */
  monitor() {
    this.ensureGraph();
    void this.ctx?.resume();
    const analyser = this.analyser!;
    const data = this.data!;
    let noiseFloor = 0.008;

    this.stopWindow();
    this.timer = setInterval(() => {
      analyser.getByteTimeDomainData(data);
      const rms = frameRms(data);
      const threshold = clamp(noiseFloor * 2.1 + 0.006, 0.014, 0.08);
      const speaking = rms > threshold;
      if (!speaking && rms <= Math.max(0.015, noiseFloor * 1.5)) {
        noiseFloor = noiseFloor * 0.92 + rms * 0.08;
      }
      this.onActivity?.({
        rms,
        speaking,
        hasVoiced: speaking,
        speechSpanMs: 0,
        pauseMs: 0,
        remainingGraceMs: this.silenceMs,
      });
    }, 60);
  }

  /** Stop the current listening window but keep the audio graph for reuse. */
  stopWindow() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Full teardown; MediaStream track ownership remains with the component. */
  close() {
    this.stopWindow();
    try {
      this.source?.disconnect();
      this.analyser?.disconnect();
    } catch {
      // already disconnected
    }
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.analyser = null;
    this.source = null;
    this.data = null;
  }
}
