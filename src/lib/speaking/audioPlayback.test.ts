import { describe, expect, it, vi } from "vitest";
import { playAudioUrl, primeAudioElement } from "@/lib/speaking/audioPlayback";

function fakeAudio() {
  const play = vi.fn(() => Promise.resolve());
  const pause = vi.fn();
  const load = vi.fn();
  const audio = {
    src: "",
    preload: "none",
    onended: null,
    onerror: null,
    play,
    pause,
    load,
  } as unknown as HTMLAudioElement;

  return { audio, play, pause, load };
}

describe("speaking audio playback", () => {
  it("primes an audio element synchronously with a silent clip", () => {
    const { audio, play, load } = fakeAudio();

    primeAudioElement(audio);

    expect(audio.src).toMatch(/^data:audio\/wav;base64,/);
    expect(audio.preload).toBe("auto");
    expect(load).toHaveBeenCalledOnce();
    expect(play).toHaveBeenCalledOnce();
  });

  it("reuses the primed element for the delayed examiner clip", async () => {
    const { audio, play, pause, load } = fakeAudio();
    primeAudioElement(audio);

    const completed = playAudioUrl(audio, "https://example.com/examiner.mp3");
    audio.onended?.(new Event("ended"));

    await expect(completed).resolves.toBe(true);
    expect(audio.src).toBe("https://example.com/examiner.mp3");
    expect(pause).toHaveBeenCalledOnce();
    expect(load).toHaveBeenCalledTimes(2);
    expect(play).toHaveBeenCalledTimes(2);
  });
});
