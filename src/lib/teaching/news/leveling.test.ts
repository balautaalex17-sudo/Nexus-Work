import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { chatJson } = vi.hoisted(() => ({ chatJson: vi.fn() }));

vi.mock("@/lib/gemini/client", () => ({ chatJson }));

import { levelArticleBody } from "./leveling";

describe("standard article leveling", () => {
  beforeEach(() => {
    chatJson.mockReset();
  });

  it("publishes a valid A1 draft after one OpenRouter request", async () => {
    const paragraphs = [
      [
        "The city has a new garden near the central school.",
        "Local families helped workers choose flowers, trees, and safe paths.",
        "The work began in March after a public meeting.",
        "Students asked for quiet places where they could read outside.",
        "Parents wanted more shade during the hot summer months.",
        "The city also added benches and clean drinking water.",
        "People can enter the garden every day without paying.",
        "Officials say the space belongs to the whole community.",
      ].join(" "),
      [
        "Many neighbors came to the opening on Saturday morning.",
        "Children planted small herbs with help from their teachers.",
        "Older people walked slowly along the new flat paths.",
        "A local music group played simple songs near the gate.",
        "Volunteers showed visitors how to care for young plants.",
        "The school gave each family a small bag of seeds.",
        "Rain ended the event early, but everyone stayed cheerful.",
        "The garden will host another community day next month.",
      ].join(" "),
      [
        "The project has a simple goal for the coming year.",
        "Workers will check the trees and repair damaged paths.",
        "Teachers plan to hold science lessons beside the flowers.",
        "Families can share ideas through the city website.",
        "The mayor hopes more people will meet their neighbors.",
        "She also wants children to learn about local nature.",
        "The new garden is small, but it gives the area a calm and useful place for everyone.",
        "City staff will listen to visitors and improve it when they find a clear need.",
      ].join(" "),
    ];

    chatJson.mockResolvedValue({
      title: "A new garden for the city",
      blocks: paragraphs.map((text) => ({ t: "p", text })),
      keyPoints: ["The garden is free.", "Families helped.", "The city will care for it."],
      tags: ["city", "garden"],
      questions: [
        { question: "Where is the new garden?", answer: "It is near the central school." },
        { question: "What did children plant?", answer: "They planted small herbs." },
        { question: "Why will workers check the paths?", answer: "They will repair damaged paths." },
      ],
    });

    const article = await levelArticleBody(
      { title: "The city opens a garden", description: "Families helped make a public garden." },
      "A1",
      "English",
    );

    expect(article.paragraphs).toEqual(paragraphs);
    expect(chatJson).toHaveBeenCalledTimes(1);
  });
});
