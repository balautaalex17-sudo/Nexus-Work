import { beforeEach, describe, expect, it, vi } from "vitest";

const { assessPronunciationMock } = vi.hoisted(() => ({
  assessPronunciationMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/azure/pronunciation", () => ({
  assessPronunciation: assessPronunciationMock,
}));

import { assessScriptedUtterance } from "@/lib/speaking/assessment";

describe("scripted pronunciation assessment", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.stubEnv("OPENROUTER_API_KEY", "test-openrouter-key");
    vi.stubEnv("AZURE_SPEECH_KEY", "");
    vi.stubEnv("AZURE_SPEECH_REGION", "");
    assessPronunciationMock.mockReset();
  });

  it("scores a native WebM recording through OpenRouter", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                accuracy: 91,
                pron: 88,
                fluency: 84,
                completeness: 100,
              }),
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await assessScriptedUtterance({
      audio: new Uint8Array([1, 2, 3]),
      mimeType: "audio/webm;codecs=opus",
      referenceText: "photograph",
    });

    expect(result).toEqual({
      accuracy: 91,
      pron: 88,
      fluency: 84,
      completeness: 100,
    });
    const request = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(request).toMatchObject({
      model: "google/gemini-3.5-flash",
      messages: [
        {
          content: [
            { type: "text" },
            { type: "input_audio", input_audio: { format: "webm" } },
          ],
        },
      ],
      response_format: { type: "json_object" },
    });
    expect(assessPronunciationMock).not.toHaveBeenCalled();
  });

  it("uses Azure as a configured fallback", async () => {
    vi.stubEnv("AZURE_SPEECH_KEY", "test-azure-key");
    vi.stubEnv("AZURE_SPEECH_REGION", "test-region");
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(new Response("unavailable", { status: 503 })),
    );
    assessPronunciationMock.mockResolvedValue({
      accuracy: 82.4,
      pron: 80.2,
      fluency: 77.6,
      completeness: 99.5,
      words: [],
    });

    const result = await assessScriptedUtterance({
      audio: new Uint8Array([1, 2, 3]),
      mimeType: "audio/wav",
      referenceText: "photograph",
    });

    expect(result).toEqual({
      accuracy: 82,
      pron: 80,
      fluency: 78,
      completeness: 100,
    });
    expect(assessPronunciationMock).toHaveBeenCalledTimes(1);
  });
});
