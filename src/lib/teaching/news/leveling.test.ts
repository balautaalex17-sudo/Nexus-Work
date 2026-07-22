import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { chatJson } = vi.hoisted(() => ({ chatJson: vi.fn() }));

vi.mock("@/lib/gemini/client", () => ({
  chatJson,
  GENERATION_MODEL: "google/gemini-3.5-flash-lite:nitro",
}));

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
    expect(chatJson).toHaveBeenCalledWith(
      expect.objectContaining({ reasoningEffort: "minimal" }),
    );
  });

  it("generates A2 sections concurrently and assembles one validated article", async () => {
    const firstSection = [
      [
        "Riverton has approved a new plan for cooler streets.",
        "The work will begin near schools and busy bus stops.",
        "Workers will plant many trees beside the main roads.",
        "They will also build simple shelters that give shade.",
        "New benches and water points will help people rest.",
        "The city chose places where many residents walk outside.",
        "Some streets become very hot during summer afternoons.",
        "Older people and young children can feel this heat strongly.",
        "The first building work is planned for next March.",
        "Local teams will check pipes before they plant trees.",
      ].join(" "),
      [
        "A university study helped the city choose the streets.",
        "Researchers used sensors during several very hot weeks.",
        "They found large temperature differences across the city.",
        "Areas with fewer trees were often much warmer outside.",
        "Traffic and tall buildings also changed the local temperature.",
        "The researchers did not blame one cause for everything.",
        "Their report asked the city to compare many measurements.",
        "Officials used this information when they wrote the plan.",
        "The council then discussed the costs in a public meeting.",
        "Most members voted to begin the five-year programme.",
      ].join(" "),
    ];
    const secondSection = [
      [
        "Supporters say cooler streets can protect public health.",
        "Shade may also make walking and waiting more comfortable.",
        "Rain gardens can collect water during strong summer storms.",
        "However, some residents worry about the programme's price.",
        "Shop owners also want space for deliveries near their doors.",
        "A tenants group fears that greener streets may raise rents.",
        "The city will publish reports about costs and local changes.",
        "Residents can share their views at meetings and online.",
        "These comments may change the final design of each street.",
        "The council says honest reports will guide later decisions.",
      ].join(" "),
      [
        "Young trees need years before they provide strong shade.",
        "Temporary covers will therefore help people much sooner.",
        "Workers must water and protect the trees after planting.",
        "The city has saved money for this long-term care.",
        "Teams will count living trees and measure street temperatures.",
        "They will also study safety, business activity, and satisfaction.",
        "One cool summer will not prove that the plan worked.",
        "Researchers need results from several different years.",
        "The project can succeed only with careful work and maintenance.",
        "Clear public reports will show whether Riverton reaches its goal.",
      ].join(" "),
    ];

    chatJson
      .mockResolvedValueOnce({
        title: "Riverton plans cooler streets",
        paragraphs: firstSection,
        keyPoints: ["Work begins near busy public places.", "A study guided the plan."],
        tags: ["city", "heat", "trees"],
        questions: [
          { question: "Where will the first work begin?", answer: "Near schools and busy bus stops." },
          { question: "What did researchers use?", answer: "They used street sensors." },
        ],
      })
      .mockResolvedValueOnce({
        title: "",
        paragraphs: [secondSection[0]],
        keyPoints: ["The city will report long-term results."],
        tags: [],
        questions: [
          { question: "What concern do some residents have?", answer: "They worry about the programme's price." },
          { question: "How can residents share views?", answer: "At meetings and online." },
        ],
      })
      .mockResolvedValueOnce({
        title: "",
        paragraphs: [secondSection[1]],
        keyPoints: ["Young trees require long-term care."],
        tags: [],
        questions: [
          { question: "Why are temporary covers needed?", answer: "Young trees need years to give strong shade." },
          { question: "How will the city measure progress?", answer: "It will study results over several years." },
        ],
      });

    const article = await levelArticleBody(
      { title: "Riverton approves a cooling plan", description: "The plan adds trees and shade." },
      "A2",
      "English",
    );

    expect(article.blocks?.filter((block) => block.t === "h2")).toHaveLength(3);
    expect(article.paragraphs).toHaveLength(7);
    expect(article.questions).toHaveLength(3);
    expect(chatJson).toHaveBeenCalledTimes(3);
    for (const [request] of chatJson.mock.calls) {
      expect(request.prompt).toContain(
        "Keep the article's average sentence length inside 7-18 words",
      );
    }
  });
});
