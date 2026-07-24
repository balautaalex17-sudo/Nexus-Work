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
  transcriptAgreement,
  transcriptLooksUncertain,
  transcribeSpeech,
  transcriptionModels,
} from "@/lib/speech/stt";

describe("speech transcription routing", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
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
      durationMs: 4_000,
      context: "Topic: learning languages",
    });

    expect(result).toMatchObject({
      text: "I enjoy learning languages.",
      model: "openai/whisper-large-v3",
      needsReview: false,
      agreement: null,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const request = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(request).toMatchObject({
      model: "openai/whisper-large-v3",
      input_audio: { format: "webm" },
      language: "en",
      temperature: 0,
      provider: {
        options: {
          groq: {
            prompt: "Topic: learning languages",
          },
        },
      },
    });
    expect(transcribeAzureSpeechMock).not.toHaveBeenCalled();
  });

  it("uses the extended model and checks it against Whisper in parallel", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as { model: string };
      return Response.json({
        text:
          body.model === "openai/gpt-4o-transcribe"
            ? "People can have a balanced life when they plan their work, rest properly, and make time for friends and exercise."
            : "People can have a balance life when they plan their work, rest properly, and make time for friends and exercise.",
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await transcribeSpeech({
      audio: new Uint8Array([1, 2, 3]),
      durationMs: 30_000,
      language: "en-GB",
    });

    expect(transcriptionModels(30_000)[0]).toBe("openai/gpt-4o-transcribe");
    expect(result.text).toBe(
      "People can have a balanced life when they plan their work, rest properly, and make time for friends and exercise.",
    );
    expect(result.model).toBe("openai/gpt-4o-transcribe");
    expect(result.needsReview).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps a short utterance on Whisper when surrounding silence makes the file long", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as { model: string };
      return Response.json({
        text:
          body.model === "openai/whisper-large-v3"
            ? "I would say that watching films with subtitles is very useful."
            : "Watching films on Saturdays is useful.",
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await transcribeSpeech({
      audio: new Uint8Array([1, 2, 3]),
      durationMs: 14_000,
      speechDurationMs: 8_000,
      language: "en-GB",
    });

    expect(result.text).toBe(
      "I would say that watching films with subtitles is very useful.",
    );
    expect(result.model).toBe("openai/whisper-large-v3");
    expect(result.needsReview).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("marks an abruptly ending short transcript for learner review", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as { model: string };
      return Response.json({
        text:
          body.model === "openai/whisper-large-v3"
            ? "I think it is very"
            : "I think it",
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await transcribeSpeech({
      audio: new Uint8Array([1, 2, 3]),
      durationMs: 6_800,
      language: "en-GB",
    });

    expect(result.text).toBe("I think it is very");
    expect(result.needsReview).toBe(true);
    expect(result.agreement).toBeLessThan(0.72);
  });

  it("keeps the target locale when routing a Spanish answer", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ text: "Creo que aprender idiomas abre muchas oportunidades." }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await transcribeSpeech({
      audio: new Uint8Array([1, 2, 3]),
      mimeType: "audio/mp4",
      durationMs: 6_000,
      language: "es-ES",
    });

    const request = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(request.language).toBe("es");
    expect(request.input_audio.format).toBe("m4a");
  });

  it("asks for review when an extended cross-check provider fails", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as { model: string };
      if (body.model === "openai/whisper-large-v3") {
        return new Response("temporarily unavailable", { status: 503 });
      }
      return Response.json({
        text: "Students can balance school, rest, exercise, friends, and hobbies by planning their week carefully.",
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await transcribeSpeech({
      audio: new Uint8Array([1, 2, 3]),
      durationMs: 20_000,
      language: "en-GB",
    });

    expect(result.model).toBe("openai/gpt-4o-transcribe");
    expect(result.needsReview).toBe(true);
    expect(result.agreement).toBeNull();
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

    expect(result).toMatchObject({
      text: "Azure fallback transcript",
      model: "azure-fast-transcription",
    });
    expect(transcribeAzureSpeechMock).toHaveBeenCalledTimes(1);
  });
});

describe("transcript reliability signals", () => {
  it("compares words without penalizing punctuation", () => {
    expect(
      transcriptAgreement(
        "People can have a balanced life.",
        "People can have a balanced life",
      ),
    ).toBe(1);
  });

  it("recognizes captured phrases that end mid-thought", () => {
    expect(transcriptLooksUncertain("I think it is very", 6_800)).toBe(true);
    expect(transcriptLooksUncertain("I think it is very important.", 6_800)).toBe(false);
  });
});
