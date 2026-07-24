import { describe, expect, it } from "vitest";
import { VoiceActivityTracker } from "@/lib/speaking/voiceActivity";

function tracker() {
  return new VoiceActivityTracker(
    { silenceMs: 4_500, minSpeechMs: 500, maxTurnMs: 120_000 },
    0,
  );
}

describe("VoiceActivityTracker", () => {
  it("keeps listening through a natural thinking pause", () => {
    const vad = tracker();
    expect(vad.sample(0.08, 600).update.speaking).toBe(true);
    expect(vad.sample(0.001, 4_700).endReason).toBeNull();
    expect(vad.sample(0.05, 4_800).update.speaking).toBe(true);
  });

  it("ends only after the full grace period", () => {
    const vad = tracker();
    vad.sample(0.08, 600);
    expect(vad.sample(0.001, 5_039).endReason).toBeNull();
    expect(vad.sample(0.001, 5_100).endReason).toBe("silence");
    expect(vad.sample(0.001, 5_200).endReason).toBeNull();
  });

  it("does not absorb quiet syllables into the noise floor", () => {
    const vad = tracker();
    vad.sample(0.08, 600);
    for (let now = 900; now <= 6_000; now += 300) {
      const rms = now % 600 === 0 ? 0.012 : 0.02;
      expect(vad.sample(rms, now).endReason).toBeNull();
    }
    expect(vad.sample(0.02, 6_300).update.speaking).toBe(true);
  });

  it("does not confuse steady room noise with the start of an answer", () => {
    const vad = tracker();
    for (let now = 60; now <= 3_000; now += 60) {
      const result = vad.sample(0.013, now);
      expect(result.update.hasVoiced).toBe(false);
      expect(result.endReason).toBeNull();
    }
    expect(vad.sample(0.035, 3_060).update.speaking).toBe(true);
  });

  it("resumes after a four-second thinking pause without ending", () => {
    const vad = tracker();
    vad.sample(0.07, 700);
    const pause = vad.sample(0.002, 4_690);
    expect(pause.update.pauseMs).toBe(3_990);
    expect(pause.endReason).toBeNull();
    expect(vad.sample(0.018, 4_750).update.speaking).toBe(true);
  });

  it("reports the spoken span without startup or trailing silence", () => {
    const vad = tracker();
    vad.sample(0.001, 1_500);
    vad.sample(0.07, 1_700);
    const finalVoice = vad.sample(0.05, 9_700);
    const ended = vad.sample(0.001, 14_200);

    expect(finalVoice.update.speechSpanMs).toBe(8_000);
    expect(ended.update.speechSpanMs).toBe(8_000);
    expect(ended.endReason).toBe("silence");
  });

  it("still has a finite safety stop without detected speech", () => {
    const vad = tracker();
    expect(vad.sample(0.001, 119_999).endReason).toBeNull();
    expect(vad.sample(0.001, 120_000).endReason).toBe("max");
  });
});
