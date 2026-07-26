import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SpeakingExercise } from "@/lib/exercises/types";

const { chatJsonMock } = vi.hoisted(() => ({
  chatJsonMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/gemini/client", () => ({
  chatJson: chatJsonMock,
  withAiSlot: vi.fn(),
}));
vi.mock("@/lib/azure/pronunciation", () => ({
  assessPronunciation: vi.fn(),
}));

import { gradeSpeaking } from "@/lib/speaking/grade";

const exercise: SpeakingExercise = {
  type: "speaking_part4",
  exam: "FCE",
  title: "Discussion",
  topic: "Healthy living",
  examinerPersona: "Cambridge examiner",
  openingQuestion: "How can people live more healthily?",
  questionThemes: ["habits"],
};

const completeTranscript = Array.from({ length: 5 }, () => ({
  role: "candidate" as const,
  text: "I think healthy routines matter because regular exercise, balanced meals, enough sleep, and supportive communities improve both physical and mental wellbeing.",
}));

function transcriptGrade(grammarVocabulary: number) {
  return {
    bands: {
      grammarVocabulary,
      discourseManagement: 4,
      interactiveCommunication: 4,
    },
    notes: {
      grammarVocabulary: [
        "Sophisticated vocabulary and complex structures are generally accurate.",
        "One minor grammatical error prevents a higher band.",
      ],
      discourseManagement: ["Responses are coherent and well developed."],
      interactiveCommunication: ["The candidate responds effectively."],
    },
    overall: "A strong FCE performance with only minor errors.",
    turnFeedback: [],
  };
}

describe("speaking transcript grading", () => {
  beforeEach(() => {
    chatJsonMock.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("audits a zero band that contradicts an assessable transcript", async () => {
    chatJsonMock
      .mockResolvedValueOnce(transcriptGrade(0))
      .mockResolvedValueOnce(transcriptGrade(4));

    const result = await gradeSpeaking({
      exam: "FCE",
      exercise,
      transcript: completeTranscript,
      audioClips: [],
    });

    expect(result.bands.grammarVocabulary).toBe(4);
    expect(chatJsonMock).toHaveBeenCalledTimes(2);
    expect(chatJsonMock.mock.calls[1]?.[0]?.prompt).toContain(
      "Zero bands despite assessable candidate language: grammarVocabulary.",
    );
  });

  it("keeps legitimate zero bands for a silent attempt without another AI call", async () => {
    chatJsonMock.mockResolvedValueOnce({
      bands: {
        grammarVocabulary: 0,
        discourseManagement: 0,
        interactiveCommunication: 0,
      },
      notes: {
        grammarVocabulary: ["No spoken language produced for assessment."],
        discourseManagement: ["No spoken language produced for assessment."],
        interactiveCommunication: ["No interaction to assess."],
      },
      overall: "No assessable spoken language was produced.",
      turnFeedback: [],
    });

    const result = await gradeSpeaking({
      exam: "FCE",
      exercise,
      transcript: [{ role: "examiner", text: "Could you answer the question?" }],
      audioClips: [],
    });

    expect(result.bands.grammarVocabulary).toBe(0);
    expect(chatJsonMock).toHaveBeenCalledTimes(1);
  });
});
