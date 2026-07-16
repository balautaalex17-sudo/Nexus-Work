// Client-only voice-activity detector for the Speaking simulator's continuous
// open-mic loop. It does NOT record audio — the component owns a MediaRecorder.
// This watches the live mic stream and fires `onTurnEnd` once the candidate has
// spoken and then gone quiet, so the loop can segment turns without the user
// clicking stop. Uses the Web Audio API (no dependency); browser-only.

export interface VoiceTurnOptions {
  /** Trailing silence (ms) after speech that ends the turn. */
  silenceMs?: number;
  /** Minimum listening time (ms) before a turn may end — guards against blips. */
  minSpeechMs?: number;
  /** Hard cap (ms) on a single turn so a noisy room can't listen forever. */
  maxTurnMs?: number;
  /** Per-frame level callback for a live "speaking" indicator. */
  onLevel?: (rms: number, speaking: boolean) => void;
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
  private readonly onLevel?: (rms: number, speaking: boolean) => void;

  constructor(stream: MediaStream, options: VoiceTurnOptions = {}) {
    this.stream = stream;
    this.silenceMs = options.silenceMs ?? 1600;
    this.minSpeechMs = options.minSpeechMs ?? 500;
    this.maxTurnMs = options.maxTurnMs ?? 45000;
    this.onLevel = options.onLevel;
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
    // Explicit ArrayBuffer backing → Uint8Array<ArrayBuffer>, which
    // getByteTimeDomainData requires under strict TS (a bare `new Uint8Array(n)`
    // widens to ArrayBufferLike and fails the assignment).
    this.data = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
  }

  /**
   * Begin one listening window. `onTurnEnd` is called exactly once, when the
   * candidate has spoken and then fallen silent (or hit the max-turn cap).
   * Call `start` again for the next turn — the audio graph is reused.
   */
  start(onTurnEnd: () => void) {
    this.ensureGraph();
    void this.ctx?.resume();
    const analyser = this.analyser!;
    const data = this.data!;

    let noiseFloor = 0.02; // adaptive ambient floor
    let hasVoiced = false;
    let lastVoiceTs = performance.now();
    const startTs = performance.now();
    let ended = false;

    this.stopWindow(); // clear any previous window, keep the graph
    this.timer = setInterval(() => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i += 1) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const now = performance.now();
      const speakingThreshold = noiseFloor * 2 + 0.012;
      const speaking = rms > speakingThreshold;

      if (speaking) {
        hasVoiced = true;
        lastVoiceTs = now;
      } else {
        // Only adapt the floor while quiet, so speech doesn't inflate it.
        noiseFloor = noiseFloor * 0.95 + rms * 0.05;
      }
      this.onLevel?.(rms, speaking);

      const elapsed = now - startTs;
      const silentFor = now - lastVoiceTs;
      const endBySilence =
        hasVoiced && elapsed >= this.minSpeechMs && silentFor >= this.silenceMs;
      // The visible timer and recorder must agree even when the candidate stays
      // silent or speaks below the detector threshold.
      const endByMax = elapsed >= this.maxTurnMs;

      if (!ended && (endBySilence || endByMax)) {
        ended = true;
        this.stopWindow();
        onTurnEnd();
      }
    }, 60);
  }

  /**
   * Monitor the live input without opening a scored speaking turn. The setup
   * screen uses this to confirm permission, device availability, and level
   * before the learner starts the examiner loop.
   */
  monitor() {
    this.ensureGraph();
    void this.ctx?.resume();
    const analyser = this.analyser!;
    const data = this.data!;
    let noiseFloor = 0.02;

    this.stopWindow();
    this.timer = setInterval(() => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i += 1) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const speaking = rms > noiseFloor * 2 + 0.012;
      if (!speaking) noiseFloor = noiseFloor * 0.95 + rms * 0.05;
      this.onLevel?.(rms, speaking);
    }, 60);
  }

  /** Stop the current listening window but keep the audio graph for reuse. */
  stopWindow() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Full teardown — releases the audio graph (not the MediaStream tracks). */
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
