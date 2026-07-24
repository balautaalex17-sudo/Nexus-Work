import { describe, expect, it } from "vitest";
import {
  fallbackVoiceIds,
  genderFromVoiceId,
  listeningVoicePool,
  normalizeSpeechLocale,
  normalizeSpeechText,
  resolveSpeechPlan,
} from "./profiles";

describe("speech locale and voice routing", () => {
  it.each([
    ["en", "en-GB"],
    ["en-US", "en-US"],
    ["es", "es-ES"],
    ["fr", "fr-FR"],
    ["de", "de-DE"],
  ] as const)("routes %s to %s", (input, expected) => {
    expect(normalizeSpeechLocale(input)).toBe(expected);
  });

  it("maps a legacy Azure male voice to the benchmarked locale-specific pool", () => {
    const plan = resolveSpeechPlan({
      text: "Guten Morgen",
      voiceId: "de-DE-FlorianMultilingualNeural",
      contentType: "listening",
    });
    expect(plan.locale).toBe("de-DE");
    expect(plan.gender).toBe("male");
    expect(plan.voice).toBe(listeningVoicePool("de-DE", "male")[0]);
  });

  it("preserves a selected OpenRouter voice", () => {
    const plan = resolveSpeechPlan({
      text: "Bonjour",
      voiceId: "fr-FR-Marc:MAI-Voice-2",
      locale: "fr-FR",
      contentType: "listening",
    });
    expect(plan.model).toBe("microsoft/mai-voice-2");
    expect(plan.voice).toBe("fr-FR-Marc:MAI-Voice-2");
  });

  it("uses blind-test winners with closely matched dialogue loudness", () => {
    expect(listeningVoicePool("en-GB", "female")[0]).toBe("bf_emma");
    expect(listeningVoicePool("en-GB", "male")[0]).toBe("bm_daniel");
    expect(listeningVoicePool("de-DE", "female")[0]).toBe("de-DE-Mia:MAI-Voice-2");
    expect(listeningVoicePool("de-DE", "male")[0]).toBe("de-DE-Klaus:MAI-Voice-2");
  });

  it("spreads recovery across different providers before retrying the same model", () => {
    const plan = resolveSpeechPlan({
      text: "A short British prompt",
      voiceId: "bf_emma",
      locale: "en-GB",
      contentType: "speaking_prompt",
    });
    expect(fallbackVoiceIds(plan).slice(0, 2)).toEqual(["aura-2-pandora-en", "eve"]);
  });

  it("uses separate natural pacing for examiners and conversational peers", () => {
    const examiner = resolveSpeechPlan({
      text: "What do you think?",
      voiceId: "bf_emma",
      locale: "en-GB",
      contentType: "speaking_prompt",
    });
    const peer = resolveSpeechPlan({
      text: "What do you think?",
      voiceId: "bm_daniel",
      locale: "en-GB",
      contentType: "speaking_peer",
    });
    expect(examiner.speed).toBe(0.98);
    expect(peer.speed).toBe(1);
    expect(examiner.cacheIdentity).not.toBe(peer.cacheIdentity);
  });

  it("recognizes legacy male and female names", () => {
    expect(genderFromVoiceId("en-GB-RyanNeural")).toBe("male");
    expect(genderFromVoiceId("es-ES-XimenaMultilingualNeural")).toBe("female");
  });
});

describe("speech text normalization", () => {
  it("preserves accents and expands initialisms without lowercasing", () => {
    expect(normalizeSpeechText("Élodie read the BBC résumé", "en-GB", "sentence")).toBe(
      "Élodie read the B B C résumé.",
    );
  });

  it("does not mistake an uppercase accented word for an initialism", () => {
    expect(normalizeSpeechText("ÉTÉ ÜBER BBC", "fr-FR", "sentence")).toBe(
      "ÉTÉ ÜBER B B C.",
    );
  });

  it("expands locale-specific symbols and abbreviations", () => {
    expect(normalizeSpeechText("Dr. Álvarez scored 50%", "es-ES", "sentence")).toBe(
      "Doctor Álvarez scored 50 por ciento.",
    );
    expect(normalizeSpeechText("It cost £12.50", "en-GB", "sentence")).toBe(
      "It cost 12 pounds and 50 pence.",
    );
  });

  it.each([
    ["Costó 1.250,50 euros", "es-ES", "Costó 1250 euros con 50 céntimos."],
    ["Il coûtait 1 250,50 €", "fr-FR", "Il coûtait 1250 euros et 50 centimes."],
    ["Es kostete € 1.250,50", "de-DE", "Es kostete 1250 Euro und 50 Cent."],
    ["It cost $1,250.50", "en-US", "It cost 1250 dollars and 50 cents."],
  ] as const)("disambiguates money for %s", (input, locale, expected) => {
    expect(normalizeSpeechText(input, locale, "sentence")).toBe(expected);
  });

  it("normalizes whitespace and gives short clips a clean ending", () => {
    expect(normalizeSpeechText("  über\n  ", "de-DE", "vocabulary")).toBe("über.");
    expect(normalizeSpeechText('“écureuil”', "fr-FR", "vocabulary")).toBe("écureuil.");
  });

  it("turns Cambridge slash prompts into natural examiner speech", () => {
    expect(
      normalizeSpeechText(
        "Do cities offer more opportunities? (Why? / Why not?)",
        "en-GB",
        "speaking_prompt",
      ),
    ).toBe("Do cities offer more opportunities? Why, or why not?");
  });

  it("changes cache identity when case or content profile changes", () => {
    const word = resolveSpeechPlan({ text: "Polish", locale: "en", contentType: "vocabulary" });
    const lowercase = resolveSpeechPlan({ text: "polish", locale: "en", contentType: "vocabulary" });
    const sentence = resolveSpeechPlan({ text: "Polish", locale: "en", contentType: "sentence" });
    expect(word.cacheIdentity).not.toBe(lowercase.cacheIdentity);
    expect(word.cacheIdentity).not.toBe(sentence.cacheIdentity);
  });
});
