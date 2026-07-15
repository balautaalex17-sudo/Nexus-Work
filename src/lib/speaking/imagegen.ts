import "server-only";

import { getOrCreateImageUrl } from "@/lib/speaking/mediaCache";
import { withAiSlot } from "@/lib/gemini/client";

// Exam photo generation for Speaking Part 2 via OpenRouter image output
// (verified spike): a model with `modalities:["image","text"]` returns the PNG
// as a base64 data URL in choices[0].message.images[0].image_url.url. Reuses the
// existing OPENROUTER_API_KEY. The image model is configured SEPARATELY from
// OPENROUTER_MODEL (the text default is Haiku, which cannot generate images).
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const IMAGE_MODEL = process.env.SPEAKING_IMAGE_MODEL ?? "google/gemini-2.5-flash-image";

// Safety/quality constraints appended to every scene prompt. Exam photos must be
// simple, describable, real-world everyday scenes.
const STYLE_GUARD =
  "Render as a simple, realistic documentary-style colour photograph of an ordinary everyday scene. " +
  "No text, captions, words, numbers, logos, or watermarks anywhere in the image. " +
  "No recognisable real or famous people. Nothing violent, sexual, or otherwise sensitive.";

export interface ExamPhoto {
  prompt: string;
  url: string; // "" when generation failed → Part 2 degrades to text scene
}

async function generateOneImage(prompt: string): Promise<ArrayBuffer> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured.");

  return withAiSlot(async () => {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_REFERER ?? "http://localhost:3000",
        "X-Title": "Nexas Work",
      },
      body: JSON.stringify({
        model: IMAGE_MODEL,
        modalities: ["image", "text"],
        messages: [{ role: "user", content: `${prompt}\n\n${STYLE_GUARD}` }],
      }),
      signal: AbortSignal.timeout(45000),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`OpenRouter image ${response.status}: ${body.slice(0, 300)}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { images?: Array<{ image_url?: { url?: string } }> } }>;
    };
    const dataUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    if (!dataUrl || !dataUrl.startsWith("data:")) {
      throw new Error("OpenRouter returned no image data.");
    }
    const base64 = dataUrl.split(",", 2)[1] ?? "";
    const buf = Buffer.from(base64, "base64");
    if (buf.byteLength === 0) throw new Error("OpenRouter image was empty.");
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  });
}

/**
 * Generate (and cache) the two contrasting Part 2 photos. Each image is keyed by
 * its prompt, so the same scene is synthesized once. If a photo fails to
 * generate, its `url` is "" and the component shows the prompt as a text scene
 * description (graceful degradation — the project never hard-fails on an
 * external asset). Returns one entry per input prompt, order preserved.
 */
export async function generateExamPhotos(prompts: string[]): Promise<ExamPhoto[]> {
  return Promise.all(
    prompts.map(async (prompt) => {
      try {
        const url = await getOrCreateImageUrl({
          prompt,
          model: IMAGE_MODEL,
          produce: () => generateOneImage(prompt),
        });
        return { prompt, url };
      } catch (error) {
        // Surface the real cause in server logs; degrade to text scene for the user.
        console.error("generateExamPhotos failed for a photo:", error);
        return { prompt, url: "" };
      }
    }),
  );
}
