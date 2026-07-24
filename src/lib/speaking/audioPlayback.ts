// iOS WebKit only permits audible playback after a direct user gesture. The
// Start button plays this tiny silent WAV synchronously, then the speaking
// session reuses the same permitted <audio> element for every delayed AI turn.
const SILENT_WAV_DATA_URL =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA";

export function primeAudioElement(audio: HTMLAudioElement): void {
  audio.preload = "auto";
  audio.src = SILENT_WAV_DATA_URL;
  audio.load();
  void audio.play().catch(() => {
    // A failed primer is harmless: the normal playback path reports the visible
    // text-only fallback instead of interrupting the speaking session.
  });
}

export function playAudioUrl(audio: HTMLAudioElement, url: string): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (played: boolean) => {
      if (settled) return;
      settled = true;
      audio.onended = null;
      audio.onerror = null;
      resolve(played);
    };

    audio.pause();
    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);
    audio.src = url;
    audio.load();
    void audio.play().catch(() => finish(false));
  });
}
