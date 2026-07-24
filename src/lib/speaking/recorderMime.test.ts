import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createRecorder,
  pickRecorderMime,
  SPEAKING_AUDIO_BITS_PER_SECOND,
} from "@/lib/speaking/recorderMime";

describe("speaking recorder format", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("prefers Opus and requests a speech-quality bitrate", () => {
    const recorder = vi.fn();
    Object.assign(recorder, {
      isTypeSupported: vi.fn((mime: string) => mime === "audio/webm;codecs=opus"),
    });
    vi.stubGlobal("MediaRecorder", recorder);

    expect(pickRecorderMime()).toBe("audio/webm;codecs=opus");
    createRecorder({} as MediaStream);
    expect(recorder).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        mimeType: "audio/webm;codecs=opus",
        audioBitsPerSecond: SPEAKING_AUDIO_BITS_PER_SECOND,
      }),
    );
  });
});
