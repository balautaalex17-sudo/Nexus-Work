// Picks an explicit, predictable recording container per browser instead of
// leaving it to the MediaRecorder default. Desktop Chrome / Android prefer
// webm/opus; iOS Safari supports ONLY audio/mp4 (it has no webm encoder), so
// without an explicit choice an iOS recorder still works but the container is
// implicit. Choosing the first supported type up front keeps the value the
// server forwards to Azure deterministic across devices.
//
// The actual `recorder.mimeType` is still read after construction (it carries
// the codec detail), so callers don't depend on this return value — they pass
// the recorder's reported mime onward. Returns undefined when nothing can be
// confirmed (very old browsers), letting MediaRecorder fall back to its default.
//
// Referenced only inside functions, so this module is safe to import in SSR.

const PREFERRED_MIMES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
] as const;

export const SPEAKING_AUDIO_BITS_PER_SECOND = 128_000;

export function pickRecorderMime(): string | undefined {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function"
  ) {
    return undefined;
  }
  return PREFERRED_MIMES.find((m) => MediaRecorder.isTypeSupported(m));
}

// Construct a MediaRecorder with the preferred container when one is supported,
// otherwise the browser default. Single seam used by both the live speaking
// simulator and the single-clip drill recorder.
export function createRecorder(stream: MediaStream): MediaRecorder {
  const mimeType = pickRecorderMime();
  return new MediaRecorder(stream, {
    ...(mimeType ? { mimeType } : {}),
    // Browsers may clamp or ignore this hint, but capable devices now preserve
    // learner consonants above the lower default bitrates seen in real clips.
    audioBitsPerSecond: SPEAKING_AUDIO_BITS_PER_SECOND,
  });
}
