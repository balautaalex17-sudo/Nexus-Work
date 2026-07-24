import "server-only";

import { z } from "zod";
import { assessPronunciation } from "@/lib/azure/pronunciation";
import { withAiSlot } from "@/lib/gemini/client";
import {
  audioToBase64,
  openRouterAudioFormat,
  type SpeechAudio,
} from "@/lib/speech/stt";

const OPENROUTER_AUDIO_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_PRONUNCIATION_MODEL = "google/gemini-3.5-flash";
const ASSESSMENT_TIMEOUT_MS = 30_000;

const scoreShape = z.object({
  accuracy: z.number().finite(),
  pron: z.number().finite(),
  fluency: z.number().finite(),
  completeness: z.number().finite(),
});

export interface ScriptedUtteranceAssessment {
  accuracy: number;
  pron: number;
  fluency: number;
  completeness: number;
}

interface AssessScriptedUtteranceParams {
  audio: SpeechAudio;
  mimeType: string;
  referenceText: string;
  language?: string;
  signal?: AbortSignal;
}

function clampScore(value: number): number {
  return Math.round(Math.max(0, Math.min(100, value)));
}

function normalizeScores(value: z.infer<typeof scoreShape>): ScriptedUtteranceAssessment {
  return {
    accuracy: clampScore(value.accuracy),
    pron: clampScore(value.pron),
    fluency: clampScore(value.fluency),
    completeness: clampScore(value.completeness),
  };
}

function stripFence(text: string): string {
  const trimmed = text.trim();
  return trimmed.startsWith("```")
    ? trimmed.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim()
    : trimmed;
}

function providerSignal(signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(ASSESSMENT_TIMEOUT_MS);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function assessWithOpenRouter({
  audio,
  mimeType,
  referenceText,
  signal,
}: AssessScriptedUtteranceParams): Promise<ScriptedUtteranceAssessment> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured.");

  const data = await audioToBase64(audio);
  const format = openRouterAudioFormat(mimeType);
  const model =
    process.env.SPEAKING_PRONUNCIATION_MODEL?.trim() || DEFAULT_PRONUNCIATION_MODEL;
  const prompt = [
    "You are a strict pronunciation coach. Listen to the learner audio and compare it with the exact reference text.",
    "Return four integer scores from 0 to 100:",
    "- accuracy: spoken sounds and word stress compared with the reference",
    "- pron: overall pronunciation and intelligibility",
    "- fluency: rhythm, pacing, and clean delivery",
    "- completeness: how much of the reference was actually spoken",
    "For a one-word reference, judge the stressed syllable carefully and treat fluency as clean delivery, not answer length.",
    "Do not infer a good performance from the visible reference; score only what is audible.",
    `Reference text: ${referenceText}`,
    'Return ONLY JSON: {"accuracy":0,"pron":0,"fluency":0,"completeness":0}',
  ].join("\n");

  return withAiSlot(async () => {
    const response = await fetch(OPENROUTER_AUDIO_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_REFERER ?? "https://nexaswork.com",
        "X-Title": "Nexas Work",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "input_audio", input_audio: { data, format } },
            ],
          },
        ],
        temperature: 0,
        max_tokens: 250,
        response_format: { type: "json_object" },
      }),
      signal: providerSignal(signal),
    });

    if (!response.ok) {
      throw new Error(
        `OpenRouter pronunciation ${response.status}: ${(await response.text()).slice(0, 300)}`,
      );
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      throw new Error("OpenRouter pronunciation returned no score.");
    }
    return normalizeScores(scoreShape.parse(JSON.parse(stripFence(content))));
  });
}

/**
 * Score a scripted word or sentence. OpenRouter accepts the browser's native
 * WebM/M4A recording; Azure remains a fallback for compatible PCM/OGG clips.
 */
export async function assessScriptedUtterance(
  input: AssessScriptedUtteranceParams,
): Promise<ScriptedUtteranceAssessment | null> {
  const errors: string[] = [];

  if (process.env.OPENROUTER_API_KEY) {
    try {
      return await assessWithOpenRouter(input);
    } catch (error) {
      errors.push(errorMessage(error));
    }
  }

  if (process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION) {
    try {
      const result = await assessPronunciation({
        audio: input.audio,
        mimeType: input.mimeType,
        referenceText: input.referenceText,
        language: input.language,
        signal: input.signal,
      });
      if (result) {
        return normalizeScores({
          accuracy: result.accuracy,
          pron: result.pron,
          fluency: result.fluency,
          completeness: result.completeness,
        });
      }
      errors.push("Azure pronunciation returned no score.");
    } catch (error) {
      errors.push(errorMessage(error));
    }
  }

  console.error("[speaking-assessment] every provider failed", {
    mimeType: input.mimeType,
    errors: errors.map((message) => message.slice(0, 240)),
  });
  return null;
}
