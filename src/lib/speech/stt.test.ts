import { beforeEach, describe, expect, it, vi } from "vitest";

const { transcribeAzureSpeechMock } = vi.hoisted(() => ({
  transcribeAzureSpeechMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/azure/stt", () => ({
  transcribeSpeech: transcribeAzureSpeechMock,
}));

import {
  openRouterAudioFormat,
  transcribeSpeech,
} from "@/lib/speech/stt";

describe("speech transcription routing", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.stubEnv("OPENROUTER_API_KEY", "test-openrouter-key");
    vi.stubEnv("AZURE_SPEECH_KEY", "");
    vi.stubEnv("AZURE_SPEECH_REGION", "");
    transcribeAzureSpeechMock.mockReset();
  });

  it("maps browser recording MIME types to OpenRouter formats", () => {
    expect(openRouterAudioFormat("audio/webm;codecs=opus")).toBe("webm");
    expect(openRouterAudioFormat("audio/mp4")).toBe("m4a");
    expect(openRouterAudioFormat("audio/mpeg")).toBe("mp3");
  });

  it("transcribes WebM through OpenRouter without calling Azure", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ text: "I enjoy learning languages." }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await transcribeSpeech({
      audio: new Uint8Array([1, 2, 3]),
      mimeType: "audio/webm;codecs=opus",
      language: "en-GB",
    });

    expect(result).toBe("I enjoy learning languages.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const request = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(request).toMatchObject({
      model: "openai/whisper-large-v3",
      input_audio: { format: "webm" },
      language: "en",
      temperature: 0,
    });
    expect(transcribeAzureSpeechMock).not.toHaveBeenCalled();
  });

  it("falls back to Azure when OpenRouter transcription fails", async () => {
    vi.stubEnv("AZURE_SPEECH_KEY", "test-azure-key");
    vi.stubEnv("AZURE_SPEECH_REGION", "test-region");
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(new Response("unavailable", { status: 503 })),
    );
    transcribeAzureSpeechMock.mockResolvedValue("Azure fallback transcript");

    const result = await transcribeSpeech({
      audio: new Uint8Array([1, 2, 3]),
      mimeType: "audio/webm",
    });

    expect(result).toBe("Azure fallback transcript");
    expect(transcribeAzureSpeechMock).toHaveBeenCalledTimes(1);
  });
});
