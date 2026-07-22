import { beforeEach, describe, expect, it, vi } from "vitest";

const { synthesizeAzureSpeechMock } = vi.hoisted(() => ({
  synthesizeAzureSpeechMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/azure/tts", () => ({
  synthesizeAzureSpeech: synthesizeAzureSpeechMock,
}));

import { synthesizeSpeech } from "@/lib/speech/tts";

describe("synthesizeSpeech", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.stubEnv("OPENROUTER_API_KEY", "test-openrouter-key");
    vi.stubEnv("AZURE_SPEECH_KEY", "");
    vi.stubEnv("AZURE_SPEECH_REGION", "");
    synthesizeAzureSpeechMock.mockReset();
  });

  it("recovers with a compatible same-locale voice when the primary voice is rejected", async () => {
    const audio = new Uint8Array(300).fill(7);
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response("voice unavailable", {
          status: 400,
          headers: { "content-type": "text/plain" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(audio, {
          status: 200,
          headers: { "content-type": "audio/mpeg" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await synthesizeSpeech({
      text: "A calm speaking prompt.",
      locale: "en-GB",
      contentType: "speaking_prompt",
    });

    expect(new Uint8Array(result)).toEqual(audio);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstRequest = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    const fallbackRequest = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body));
    expect(firstRequest).toMatchObject({
      model: "hexgrad/kokoro-82m",
      voice: "bf_emma",
    });
    expect(fallbackRequest).toMatchObject({
      model: "deepgram/aura-2",
      voice: "aura-2-pandora-en",
    });
    expect(synthesizeAzureSpeechMock).not.toHaveBeenCalled();
  });
});
