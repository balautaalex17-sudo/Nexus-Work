import { EXAM_CODES } from "@/lib/exercises/types";

const examEnum = [...EXAM_CODES];
const gapRequired = Array.from({ length: 8 }, (_, i) => `gap${i + 1}`);
const writingGenres = [
  "note",
  "story",
  "email",
  "letter",
  "article",
  "essay",
  "discursive_essay",
  "proposal",
  "report",
  "review",
  "chart_description",
  "integrated_summary",
  "academic_discussion",
];

function gapStringProperties() {
  return Object.fromEntries(gapRequired.map((gap) => [gap, { type: "STRING" }]));
}

function gapOptionsProperties() {
  return Object.fromEntries(
    gapRequired.map((gap) => [gap, { type: "ARRAY", items: { type: "STRING" }, minItems: 4, maxItems: 4 }]),
  );
}

export const part1Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["use_of_english_part1"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    text: { type: "STRING" },
    options: { type: "OBJECT", properties: gapOptionsProperties(), required: gapRequired },
    correctAnswers: { type: "OBJECT", properties: gapStringProperties(), required: gapRequired },
  },
  required: ["type", "exam", "title", "topic", "text", "options", "correctAnswers"],
};

export const part2Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["use_of_english_part2"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    text: { type: "STRING" },
    correctAnswers: { type: "OBJECT", properties: gapStringProperties(), required: gapRequired },
  },
  required: ["type", "exam", "title", "topic", "text", "correctAnswers"],
};

export const part3Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["use_of_english_part3"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    text: { type: "STRING" },
    baseWords: { type: "OBJECT", properties: gapStringProperties(), required: gapRequired },
    lines: {
      type: "ARRAY",
      minItems: 8,
      maxItems: 8,
      items: {
        type: "OBJECT",
        properties: {
          text: { type: "STRING" },
          gapId: { type: "STRING" },
          baseWord: { type: "STRING" },
        },
        required: ["text", "gapId", "baseWord"],
      },
    },
    correctAnswers: { type: "OBJECT", properties: gapStringProperties(), required: gapRequired },
  },
  required: ["type", "exam", "title", "topic", "text", "baseWords", "lines", "correctAnswers"],
};

export const part4Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["use_of_english_part4"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    items: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          originalSentence: { type: "STRING" },
          keyWord: { type: "STRING" },
          startFragment: { type: "STRING" },
          endFragment: { type: "STRING" },
          correctAnswer: { type: "STRING" },
          wordLimit: {
            type: "ARRAY",
            minItems: 2,
            maxItems: 2,
            items: { type: "NUMBER" },
          },
        },
        required: [
          "id",
          "originalSentence",
          "keyWord",
          "startFragment",
          "endFragment",
          "correctAnswer",
          "wordLimit",
        ],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "items"],
};

export const part5Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["reading_part5"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    text: { type: "STRING" },
    questions: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          prompt: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" }, minItems: 4, maxItems: 4 },
          correctAnswer: { type: "STRING" },
        },
        required: ["id", "prompt", "options", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "text", "questions"],
};

export const part6Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["reading_part6"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    text: { type: "STRING" },
    paragraphs: {
      type: "ARRAY",
      minItems: 7,
      maxItems: 7,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, content: { type: "STRING" } },
        required: ["id", "content"],
      },
    },
    correctOrder: { type: "ARRAY", minItems: 6, maxItems: 6, items: { type: "STRING" } },
    distractor: { type: "STRING" },
  },
  required: ["type", "exam", "title", "topic", "text", "paragraphs", "correctOrder", "distractor"],
};

export const part7Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["reading_part7"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    texts: {
      type: "ARRAY",
      minItems: 4,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, content: { type: "STRING" } },
        required: ["id", "content"],
      },
    },
    prompts: {
      type: "ARRAY",
      minItems: 10,
      maxItems: 10,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "NUMBER" },
          statement: { type: "STRING" },
          correctTextId: { type: "STRING" },
        },
        required: ["id", "statement", "correctTextId"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "texts", "prompts"],
};

// IELTS Reading — True / False / Not Given. One passage + 7 statements, each
// keyed to one of the three verdicts.
export const ieltsReadingTfngSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["ielts_reading_tfng"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    passage: { type: "STRING" },
    statements: {
      type: "ARRAY",
      minItems: 7,
      maxItems: 7,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          text: { type: "STRING" },
          correctAnswer: { type: "STRING", enum: ["True", "False", "Not Given"] },
        },
        required: ["id", "text", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "passage", "statements"],
};

// IELTS Reading — Matching Headings. 6 paragraphs (each with its correct heading
// id) + a heading bank of 8-10 options.
export const ieltsReadingHeadingsSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["ielts_reading_headings"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    paragraphs: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          content: { type: "STRING" },
          correctHeading: { type: "STRING" },
        },
        required: ["id", "content", "correctHeading"],
      },
    },
    headings: {
      type: "ARRAY",
      minItems: 8,
      maxItems: 10,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, text: { type: "STRING" } },
        required: ["id", "text"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "paragraphs", "headings"],
};

// IELTS Reading — Completion. Passage + 8 gapped notes, each answered with a
// verbatim word/phrase from the passage within wordLimit words.
export const ieltsReadingCompletionSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["ielts_reading_completion"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    passage: { type: "STRING" },
    wordLimit: { type: "NUMBER" },
    items: {
      type: "ARRAY",
      minItems: 8,
      maxItems: 8,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          textBefore: { type: "STRING" },
          textAfter: { type: "STRING" },
          answer: { type: "STRING" },
        },
        required: ["id", "textBefore", "textAfter", "answer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "passage", "wordLimit", "items"],
};

function writingSchema(typeLiteral: "writing_part1" | "writing_part2") {
  return {
    type: "OBJECT",
    properties: {
      type: { type: "STRING", enum: [typeLiteral] },
      exam: { type: "STRING", enum: examEnum },
      title: { type: "STRING" },
      topic: { type: "STRING" },
      genre: { type: "STRING", enum: writingGenres },
      prompt: { type: "STRING" },
      taskTitle: { type: "STRING" },
      taskContext: { type: "STRING" },
      taskPoints: {
        type: "ARRAY",
        items: { type: "STRING" },
      },
      finalInstruction: { type: "STRING" },
      picturePrompts: {
        type: "ARRAY",
        items: { type: "STRING" },
      },
      wordRange: {
        type: "ARRAY",
        minItems: 2,
        maxItems: 2,
        items: { type: "NUMBER" },
      },
      sourceTexts: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            id: { type: "STRING" },
            content: { type: "STRING" },
          },
          required: ["id", "content"],
        },
      },
      // IELTS Academic Task 1 only: structured chart data (see chartSpecZod).
      chartSpec: {
        type: "OBJECT",
        properties: {
          chartType: { type: "STRING", enum: ["bar", "line", "pie", "table"] },
          title: { type: "STRING" },
          categories: { type: "ARRAY", items: { type: "STRING" } },
          series: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                name: { type: "STRING" },
                values: { type: "ARRAY", items: { type: "NUMBER" } },
              },
              required: ["name", "values"],
            },
          },
          xLabel: { type: "STRING" },
          yLabel: { type: "STRING" },
          unit: { type: "STRING" },
        },
        required: ["chartType", "title", "categories", "series"],
      },
      // TOEFL integrated writing only: the reading passage + audio lecture + the
      // ground-truth relation pairing the grader marks the synthesis against.
      integratedSource: {
        type: "OBJECT",
        properties: {
          passage: { type: "STRING" },
          lectureSpeaker: {
            type: "OBJECT",
            properties: { id: { type: "STRING" }, role: { type: "STRING" } },
            required: ["id", "role"],
          },
          lectureLines: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
              required: ["speakerId", "text"],
            },
          },
          relations: {
            type: "ARRAY",
            minItems: 2,
            maxItems: 4,
            items: {
              type: "OBJECT",
              properties: {
                readingPoint: { type: "STRING" },
                lectureResponse: { type: "STRING" },
                relationship: { type: "STRING", enum: ["challenges", "supports", "extends"] },
              },
              required: ["readingPoint", "lectureResponse", "relationship"],
            },
          },
        },
        required: ["passage", "lectureSpeaker", "lectureLines", "relations"],
      },
    },
    required: ["type", "exam", "title", "topic", "genre", "prompt", "wordRange"],
  } as const;
}

export const writingPart1Schema = writingSchema("writing_part1");
export const writingPart2Schema = writingSchema("writing_part2");

export const listeningPart1Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["listening_part1"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    extracts: {
      type: "ARRAY",
      minItems: 8,
      maxItems: 8,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          contextPrompt: { type: "STRING" },
          speakers: {
            type: "ARRAY",
            minItems: 1,
            maxItems: 4,
            items: {
              type: "OBJECT",
              properties: {
                id: { type: "STRING" },
                role: { type: "STRING" },
              },
              required: ["id", "role"],
            },
          },
          lines: {
            type: "ARRAY",
            minItems: 1,
            items: {
              type: "OBJECT",
              properties: {
                speakerId: { type: "STRING" },
                text: { type: "STRING" },
              },
              required: ["speakerId", "text"],
            },
          },
          question: { type: "STRING" },
          options: {
            type: "ARRAY",
            minItems: 3,
            maxItems: 3,
            items: { type: "STRING" },
          },
          correctAnswer: { type: "STRING" },
        },
        required: [
          "id",
          "contextPrompt",
          "speakers",
          "lines",
          "question",
          "options",
          "correctAnswer",
        ],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "extracts"],
};

export const listeningPart2Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["listening_part2"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    speaker: {
      type: "OBJECT",
      properties: { id: { type: "STRING" }, role: { type: "STRING" } },
      required: ["id", "role"],
    },
    lines: {
      type: "ARRAY",
      minItems: 1,
      items: {
        type: "OBJECT",
        properties: {
          speakerId: { type: "STRING" },
          text: { type: "STRING" },
        },
        required: ["speakerId", "text"],
      },
    },
    sentences: {
      type: "ARRAY",
      minItems: 10,
      maxItems: 10,
      items: {
        type: "OBJECT",
        properties: {
          textBefore: { type: "STRING" },
          textAfter: { type: "STRING" },
          answer: { type: "STRING" },
        },
        required: ["textBefore", "textAfter", "answer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "speaker", "lines", "sentences"],
};

export const listeningPart3Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["listening_part3"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    options: { type: "ARRAY", minItems: 8, maxItems: 8, items: { type: "STRING" } },
    extracts: {
      type: "ARRAY",
      minItems: 5,
      maxItems: 5,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          speaker: {
            type: "OBJECT",
            properties: { id: { type: "STRING" }, role: { type: "STRING" } },
            required: ["id", "role"],
          },
          lines: {
            type: "ARRAY",
            minItems: 1,
            items: {
              type: "OBJECT",
              properties: {
                speakerId: { type: "STRING" },
                text: { type: "STRING" },
              },
              required: ["speakerId", "text"],
            },
          },
          correctOption: { type: "STRING", enum: ["A", "B", "C", "D", "E", "F", "G", "H"] },
        },
        required: ["id", "speaker", "lines", "correctOption"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "options", "extracts"],
};

export const listeningPart4Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["listening_part4"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    speakers: {
      type: "ARRAY",
      minItems: 2,
      maxItems: 2,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, role: { type: "STRING" } },
        required: ["id", "role"],
      },
    },
    lines: {
      type: "ARRAY",
      minItems: 1,
      items: {
        type: "OBJECT",
        properties: {
          speakerId: { type: "STRING" },
          text: { type: "STRING" },
        },
        required: ["speakerId", "text"],
      },
    },
    questions: {
      type: "ARRAY",
      minItems: 7,
      maxItems: 7,
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", minItems: 3, maxItems: 3, items: { type: "STRING" } },
          correctAnswer: { type: "STRING" },
        },
        required: ["question", "options", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "speakers", "lines", "questions"],
};

// Speaking seeds. The text model produces the conversational frame; for Part 2
// it emits two image *prompts* (scene descriptions) — the actual photos are
// generated separately (generateExamPhotos) and the URLs filled in by U3.
export const speakingPart1Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["speaking_part1"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    examinerPersona: { type: "STRING" },
    openingQuestion: { type: "STRING" },
    questionThemes: { type: "ARRAY", minItems: 1, items: { type: "STRING" } },
  },
  required: ["type", "exam", "title", "topic", "examinerPersona", "openingQuestion", "questionThemes"],
};

export const speakingPart2Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["speaking_part2"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    theme: { type: "STRING" },
    longTurnInstruction: { type: "STRING" },
    followUpQuestion: { type: "STRING" },
    imagePrompts: { type: "ARRAY", minItems: 2, maxItems: 2, items: { type: "STRING" } },
  },
  required: [
    "type",
    "exam",
    "title",
    "topic",
    "theme",
    "longTurnInstruction",
    "followUpQuestion",
    "imagePrompts",
  ],
};

// Speaking Part 3 — collaborative task seed (central question + 5 prompts +
// decision). No images. The peer is generated live, not part of the seed.
export const speakingPart3Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["speaking_part3"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    examinerPersona: { type: "STRING" },
    peerPersona: { type: "STRING" },
    centralQuestion: { type: "STRING" },
    collaborativeInstruction: { type: "STRING" },
    prompts: { type: "ARRAY", minItems: 5, maxItems: 5, items: { type: "STRING" } },
    decisionQuestion: { type: "STRING" },
  },
  required: [
    "type",
    "exam",
    "title",
    "topic",
    "examinerPersona",
    "peerPersona",
    "centralQuestion",
    "collaborativeInstruction",
    "prompts",
    "decisionQuestion",
  ],
};

// Speaking Part 4 — discussion seed (same shape as Part 1; deeper content).
export const speakingPart4Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["speaking_part4"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    examinerPersona: { type: "STRING" },
    openingQuestion: { type: "STRING" },
    questionThemes: { type: "ARRAY", minItems: 1, items: { type: "STRING" } },
  },
  required: ["type", "exam", "title", "topic", "examinerPersona", "openingQuestion", "questionThemes"],
};

// IELTS Listening — Completion. A conversation/monologue (1-2 speakers) + 10
// gapped notes answered with words heard verbatim in the recording.
export const ieltsListeningCompletionSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["ielts_listening_completion"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    speakers: {
      type: "ARRAY",
      minItems: 1,
      maxItems: 2,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, role: { type: "STRING" } },
        required: ["id", "role"],
      },
    },
    lines: {
      type: "ARRAY",
      minItems: 1,
      items: {
        type: "OBJECT",
        properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
        required: ["speakerId", "text"],
      },
    },
    items: {
      type: "ARRAY",
      minItems: 10,
      maxItems: 10,
      items: {
        type: "OBJECT",
        properties: {
          textBefore: { type: "STRING" },
          textAfter: { type: "STRING" },
          answer: { type: "STRING" },
        },
        required: ["textBefore", "textAfter", "answer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "speakers", "lines", "items"],
};

// IELTS Listening — Multiple Choice. A monologue/discussion (1-3 speakers) + 6
// MCQ questions with 3-4 options each.
export const ieltsListeningMcqSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["ielts_listening_mcq"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    speakers: {
      type: "ARRAY",
      minItems: 1,
      maxItems: 3,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, role: { type: "STRING" } },
        required: ["id", "role"],
      },
    },
    lines: {
      type: "ARRAY",
      minItems: 1,
      items: {
        type: "OBJECT",
        properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
        required: ["speakerId", "text"],
      },
    },
    questions: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", minItems: 3, maxItems: 4, items: { type: "STRING" } },
          correctAnswer: { type: "STRING" },
        },
        required: ["question", "options", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "speakers", "lines", "questions"],
};

// IELTS Speaking Part 1 — interview seed (examiner-led everyday questions).
export const ieltsSpeakingPart1Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["ielts_speaking_part1"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    examinerPersona: { type: "STRING" },
    openingQuestion: { type: "STRING" },
    questionThemes: { type: "ARRAY", minItems: 1, items: { type: "STRING" } },
  },
  required: ["type", "exam", "title", "topic", "examinerPersona", "openingQuestion", "questionThemes"],
};

// IELTS Speaking Part 2 — cue-card long turn (topic card + bullet prompts +
// round-off question). No images: the candidate speaks uninterrupted for ~2 min.
export const ieltsSpeakingPart2Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["ielts_speaking_part2"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    topicCard: { type: "STRING" },
    bulletPrompts: { type: "ARRAY", minItems: 3, maxItems: 5, items: { type: "STRING" } },
    roundOffQuestion: { type: "STRING" },
  },
  required: ["type", "exam", "title", "topic", "topicCard", "bulletPrompts", "roundOffQuestion"],
};

// IELTS Speaking Part 3 — two-way discussion seed (same shape as Part 1; deeper,
// more abstract questions linked to the Part 2 topic).
export const ieltsSpeakingPart3Schema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["ielts_speaking_part3"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    examinerPersona: { type: "STRING" },
    openingQuestion: { type: "STRING" },
    questionThemes: { type: "ARRAY", minItems: 1, items: { type: "STRING" } },
  },
  required: ["type", "exam", "title", "topic", "examinerPersona", "openingQuestion", "questionThemes"],
};

// DELE Reading — Matching (relacionar). 3-6 short texts + 6 statements, each
// matched to one text. Mirrors part7Schema with 6 prompts.
export const deleReadingMatchingSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["dele_reading_matching"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    texts: {
      type: "ARRAY",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, content: { type: "STRING" } },
        required: ["id", "content"],
      },
    },
    prompts: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "NUMBER" },
          statement: { type: "STRING" },
          correctTextId: { type: "STRING" },
        },
        required: ["id", "statement", "correctTextId"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "texts", "prompts"],
};

// DELE Reading — Gapped text (completar con párrafos). Same shape as part6Schema.
export const deleReadingGappedSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["dele_reading_gapped"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    text: { type: "STRING" },
    paragraphs: {
      type: "ARRAY",
      minItems: 7,
      maxItems: 7,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, content: { type: "STRING" } },
        required: ["id", "content"],
      },
    },
    correctOrder: { type: "ARRAY", minItems: 6, maxItems: 6, items: { type: "STRING" } },
    distractor: { type: "STRING" },
  },
  required: ["type", "exam", "title", "topic", "text", "paragraphs", "correctOrder", "distractor"],
};

// DELE Reading — Multiple-choice cloze (rellenar huecos). Same shape as part1Schema.
export const deleReadingClozeSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["dele_reading_cloze"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    text: { type: "STRING" },
    options: { type: "OBJECT", properties: gapOptionsProperties(), required: gapRequired },
    correctAnswers: { type: "OBJECT", properties: gapStringProperties(), required: gapRequired },
  },
  required: ["type", "exam", "title", "topic", "text", "options", "correctAnswers"],
};

// DELE Listening — Multiple Choice. A Spanish monologue/dialogue (1-3 speakers)
// + 6 MCQ questions. Mirrors ieltsListeningMcqSchema.
export const deleListeningMcqSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["dele_listening_mcq"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    speakers: {
      type: "ARRAY",
      minItems: 1,
      maxItems: 3,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, role: { type: "STRING" } },
        required: ["id", "role"],
      },
    },
    lines: {
      type: "ARRAY",
      minItems: 1,
      items: {
        type: "OBJECT",
        properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
        required: ["speakerId", "text"],
      },
    },
    questions: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", minItems: 3, maxItems: 4, items: { type: "STRING" } },
          correctAnswer: { type: "STRING" },
        },
        required: ["question", "options", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "speakers", "lines", "questions"],
};

// DELE Speaking — Monólogo. A topic card + guiding points + round-off question.
// Mirrors ieltsSpeakingPart2Schema (cue card).
export const deleSpeakingMonologoSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["dele_speaking_monologo"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    topicCard: { type: "STRING" },
    bulletPrompts: { type: "ARRAY", minItems: 3, maxItems: 5, items: { type: "STRING" } },
    roundOffQuestion: { type: "STRING" },
  },
  required: ["type", "exam", "title", "topic", "topicCard", "bulletPrompts", "roundOffQuestion"],
};

// DELE Speaking — Descripción de foto. Theme + describe instruction + follow-up +
// a single image prompt (the photo is generated separately). Mirrors
// speakingPart2Schema with ONE imagePrompt.
export const deleSpeakingPhotoSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["dele_speaking_photo"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    theme: { type: "STRING" },
    longTurnInstruction: { type: "STRING" },
    followUpQuestion: { type: "STRING" },
    imagePrompts: { type: "ARRAY", minItems: 1, maxItems: 1, items: { type: "STRING" } },
  },
  required: ["type", "exam", "title", "topic", "theme", "longTurnInstruction", "followUpQuestion", "imagePrompts"],
};

// DELE Listening — Matching. Five Spanish monologues → 8 statement options (A-H).
// Mirrors listeningPart3Schema.
export const deleListeningMatchingSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["dele_listening_matching"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    options: { type: "ARRAY", minItems: 8, maxItems: 8, items: { type: "STRING" } },
    extracts: {
      type: "ARRAY",
      minItems: 5,
      maxItems: 5,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          speaker: {
            type: "OBJECT",
            properties: { id: { type: "STRING" }, role: { type: "STRING" } },
            required: ["id", "role"],
          },
          lines: {
            type: "ARRAY",
            minItems: 1,
            items: {
              type: "OBJECT",
              properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
              required: ["speakerId", "text"],
            },
          },
          correctOption: { type: "STRING", enum: ["A", "B", "C", "D", "E", "F", "G", "H"] },
        },
        required: ["id", "speaker", "lines", "correctOption"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "options", "extracts"],
};

// DELF Reading — QCM. A French passage + 6 MC questions. Mirrors part5Schema.
export const delfReadingMcqSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["delf_reading_mcq"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    text: { type: "STRING" },
    questions: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          prompt: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" }, minItems: 4, maxItems: 4 },
          correctAnswer: { type: "STRING" },
        },
        required: ["id", "prompt", "options", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "text", "questions"],
};

// TOEFL Reading — academic passage + 10 MC questions. Mirrors part5Schema (10 items).
export const toeflReadingMcqSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["toefl_reading_mcq"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    text: { type: "STRING" },
    questions: {
      type: "ARRAY",
      minItems: 10,
      maxItems: 10,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          prompt: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" }, minItems: 4, maxItems: 4 },
          correctAnswer: { type: "STRING" },
        },
        required: ["id", "prompt", "options", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "text", "questions"],
};

// DELF Reading — Associer. 3-6 short French texts + 6 statements. Mirrors part7Schema
// with 6 prompts (= deleReadingMatchingSchema).
export const delfReadingMatchingSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["delf_reading_matching"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    texts: {
      type: "ARRAY",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, content: { type: "STRING" } },
        required: ["id", "content"],
      },
    },
    prompts: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "NUMBER" },
          statement: { type: "STRING" },
          correctTextId: { type: "STRING" },
        },
        required: ["id", "statement", "correctTextId"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "texts", "prompts"],
};

// DELF Listening — QCM. A French monologue/dialogue (1-3 speakers) + 6 MCQ.
// Mirrors deleListeningMcqSchema.
export const delfListeningMcqSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["delf_listening_mcq"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    speakers: {
      type: "ARRAY",
      minItems: 1,
      maxItems: 3,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, role: { type: "STRING" } },
        required: ["id", "role"],
      },
    },
    lines: {
      type: "ARRAY",
      minItems: 1,
      items: {
        type: "OBJECT",
        properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
        required: ["speakerId", "text"],
      },
    },
    questions: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", minItems: 3, maxItems: 4, items: { type: "STRING" } },
          correctAnswer: { type: "STRING" },
        },
        required: ["question", "options", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "speakers", "lines", "questions"],
};

// TOEFL Listening — Multiple Choice. A lecture or campus conversation + 6 MC
// questions. Mirrors delfListeningMcqSchema (en-US audio).
export const toeflListeningMcqSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["toefl_listening_mcq"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    speakers: {
      type: "ARRAY",
      minItems: 1,
      maxItems: 3,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, role: { type: "STRING" } },
        required: ["id", "role"],
      },
    },
    lines: {
      type: "ARRAY",
      minItems: 1,
      items: {
        type: "OBJECT",
        properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
        required: ["speakerId", "text"],
      },
    },
    questions: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", minItems: 3, maxItems: 4, items: { type: "STRING" } },
          correctAnswer: { type: "STRING" },
        },
        required: ["question", "options", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "speakers", "lines", "questions"],
};

// DELF Listening — Associer. Five French monologues → 8 statement options (A-H).
// Mirrors deleListeningMatchingSchema.
export const delfListeningMatchingSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["delf_listening_matching"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    options: { type: "ARRAY", minItems: 8, maxItems: 8, items: { type: "STRING" } },
    extracts: {
      type: "ARRAY",
      minItems: 5,
      maxItems: 5,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          speaker: {
            type: "OBJECT",
            properties: { id: { type: "STRING" }, role: { type: "STRING" } },
            required: ["id", "role"],
          },
          lines: {
            type: "ARRAY",
            minItems: 1,
            items: {
              type: "OBJECT",
              properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
              required: ["speakerId", "text"],
            },
          },
          correctOption: { type: "STRING", enum: ["A", "B", "C", "D", "E", "F", "G", "H"] },
        },
        required: ["id", "speaker", "lines", "correctOption"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "options", "extracts"],
};

// DELF Speaking — Monologue suivi. Topic card + guiding points + round-off.
// Mirrors deleSpeakingMonologoSchema.
export const delfSpeakingMonologueSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["delf_speaking_monologue"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    topicCard: { type: "STRING" },
    bulletPrompts: { type: "ARRAY", minItems: 3, maxItems: 5, items: { type: "STRING" } },
    roundOffQuestion: { type: "STRING" },
  },
  required: ["type", "exam", "title", "topic", "topicCard", "bulletPrompts", "roundOffQuestion"],
};

// DELF Speaking — Exercice en interaction. Examiner-led discussion seed. Mirrors
// the examiner-led seed shape (speaking_part1 / ielts_speaking_part1).
export const delfSpeakingInteractionSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["delf_speaking_interaction"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    examinerPersona: { type: "STRING" },
    openingQuestion: { type: "STRING" },
    questionThemes: { type: "ARRAY", minItems: 1, items: { type: "STRING" } },
  },
  required: ["type", "exam", "title", "topic", "examinerPersona", "openingQuestion", "questionThemes"],
};

// Goethe Reading — Multiple Choice. A German passage + 6 MC questions. Mirrors
// delfReadingMcqSchema.
export const goetheReadingMcqSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["goethe_reading_mcq"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    text: { type: "STRING" },
    questions: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          prompt: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" }, minItems: 4, maxItems: 4 },
          correctAnswer: { type: "STRING" },
        },
        required: ["id", "prompt", "options", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "text", "questions"],
};

// Goethe Reading — Zuordnen. 3-6 short German texts + 6 statements. Mirrors
// delfReadingMatchingSchema.
export const goetheReadingMatchingSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["goethe_reading_matching"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    texts: {
      type: "ARRAY",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, content: { type: "STRING" } },
        required: ["id", "content"],
      },
    },
    prompts: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "NUMBER" },
          statement: { type: "STRING" },
          correctTextId: { type: "STRING" },
        },
        required: ["id", "statement", "correctTextId"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "texts", "prompts"],
};

// Goethe Listening — Multiple Choice. A German monologue/dialogue (1-3 speakers)
// + 6 MCQ. Mirrors delfListeningMcqSchema.
export const goetheListeningMcqSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["goethe_listening_mcq"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    speakers: {
      type: "ARRAY",
      minItems: 1,
      maxItems: 3,
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, role: { type: "STRING" } },
        required: ["id", "role"],
      },
    },
    lines: {
      type: "ARRAY",
      minItems: 1,
      items: {
        type: "OBJECT",
        properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
        required: ["speakerId", "text"],
      },
    },
    questions: {
      type: "ARRAY",
      minItems: 6,
      maxItems: 6,
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", minItems: 3, maxItems: 4, items: { type: "STRING" } },
          correctAnswer: { type: "STRING" },
        },
        required: ["question", "options", "correctAnswer"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "speakers", "lines", "questions"],
};

// Goethe Listening — Zuordnen. Five German monologues → 8 statement options (A-H).
// Mirrors delfListeningMatchingSchema.
export const goetheListeningMatchingSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["goethe_listening_matching"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    options: { type: "ARRAY", minItems: 8, maxItems: 8, items: { type: "STRING" } },
    extracts: {
      type: "ARRAY",
      minItems: 5,
      maxItems: 5,
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          speaker: {
            type: "OBJECT",
            properties: { id: { type: "STRING" }, role: { type: "STRING" } },
            required: ["id", "role"],
          },
          lines: {
            type: "ARRAY",
            minItems: 1,
            items: {
              type: "OBJECT",
              properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
              required: ["speakerId", "text"],
            },
          },
          correctOption: { type: "STRING", enum: ["A", "B", "C", "D", "E", "F", "G", "H"] },
        },
        required: ["id", "speaker", "lines", "correctOption"],
      },
    },
  },
  required: ["type", "exam", "title", "topic", "options", "extracts"],
};

// Goethe Speaking — Monolog. Topic card + guiding points + round-off question.
// Mirrors delfSpeakingMonologueSchema.
export const goetheSpeakingMonologSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["goethe_speaking_monolog"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    topicCard: { type: "STRING" },
    bulletPrompts: { type: "ARRAY", minItems: 3, maxItems: 5, items: { type: "STRING" } },
    roundOffQuestion: { type: "STRING" },
  },
  required: ["type", "exam", "title", "topic", "topicCard", "bulletPrompts", "roundOffQuestion"],
};

// Goethe Speaking — Gespräch. Examiner-led discussion seed. Mirrors
// delfSpeakingInteractionSchema.
export const goetheSpeakingInteractionSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["goethe_speaking_interaction"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    examinerPersona: { type: "STRING" },
    openingQuestion: { type: "STRING" },
    questionThemes: { type: "ARRAY", minItems: 1, items: { type: "STRING" } },
  },
  required: ["type", "exam", "title", "topic", "examinerPersona", "openingQuestion", "questionThemes"],
};

// TOEFL Speaking — Independent. A single opinion prompt the candidate speaks about.
export const toeflSpeakingIndependentSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["toefl_speaking_independent"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    prompt: { type: "STRING" },
    examinerPersona: { type: "STRING" },
  },
  required: ["type", "exam", "title", "topic", "prompt", "examinerPersona"],
};

// TOEFL Speaking — Integrated. Reading passage + audio lecture + a spoken synthesis.
export const toeflSpeakingIntegratedSchema = {
  type: "OBJECT",
  properties: {
    type: { type: "STRING", enum: ["toefl_speaking_integrated"] },
    exam: { type: "STRING", enum: examEnum },
    title: { type: "STRING" },
    topic: { type: "STRING" },
    prompt: { type: "STRING" },
    examinerPersona: { type: "STRING" },
    integratedSource: {
      type: "OBJECT",
      properties: {
        passage: { type: "STRING" },
        lectureSpeaker: {
          type: "OBJECT",
          properties: { id: { type: "STRING" }, role: { type: "STRING" } },
          required: ["id", "role"],
        },
        lectureLines: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: { speakerId: { type: "STRING" }, text: { type: "STRING" } },
            required: ["speakerId", "text"],
          },
        },
        relations: {
          type: "ARRAY",
          minItems: 2,
          maxItems: 4,
          items: {
            type: "OBJECT",
            properties: {
              readingPoint: { type: "STRING" },
              lectureResponse: { type: "STRING" },
              relationship: { type: "STRING", enum: ["challenges", "supports", "extends"] },
            },
            required: ["readingPoint", "lectureResponse", "relationship"],
          },
        },
      },
      required: ["passage", "lectureSpeaker", "lectureLines", "relations"],
    },
  },
  required: ["type", "exam", "title", "topic", "prompt", "examinerPersona", "integratedSource"],
};

export const schemaByPart = {
  part1: part1Schema,
  part2: part2Schema,
  part3: part3Schema,
  part4: part4Schema,
  part5: part5Schema,
  part6: part6Schema,
  part7: part7Schema,
  ielts_reading_tfng: ieltsReadingTfngSchema,
  ielts_reading_headings: ieltsReadingHeadingsSchema,
  ielts_reading_completion: ieltsReadingCompletionSchema,
  writing_part1: writingPart1Schema,
  writing_part2: writingPart2Schema,
  listening_part1: listeningPart1Schema,
  listening_part2: listeningPart2Schema,
  listening_part3: listeningPart3Schema,
  listening_part4: listeningPart4Schema,
  ielts_listening_completion: ieltsListeningCompletionSchema,
  ielts_listening_mcq: ieltsListeningMcqSchema,
  speaking_part1: speakingPart1Schema,
  speaking_part2: speakingPart2Schema,
  speaking_part3: speakingPart3Schema,
  speaking_part4: speakingPart4Schema,
  ielts_speaking_part1: ieltsSpeakingPart1Schema,
  ielts_speaking_part2: ieltsSpeakingPart2Schema,
  ielts_speaking_part3: ieltsSpeakingPart3Schema,
  dele_reading_matching: deleReadingMatchingSchema,
  dele_reading_gapped: deleReadingGappedSchema,
  dele_reading_cloze: deleReadingClozeSchema,
  dele_listening_mcq: deleListeningMcqSchema,
  dele_listening_matching: deleListeningMatchingSchema,
  dele_speaking_monologo: deleSpeakingMonologoSchema,
  dele_speaking_photo: deleSpeakingPhotoSchema,
  delf_reading_mcq: delfReadingMcqSchema,
  delf_reading_matching: delfReadingMatchingSchema,
  delf_listening_mcq: delfListeningMcqSchema,
  delf_listening_matching: delfListeningMatchingSchema,
  toefl_reading_mcq: toeflReadingMcqSchema,
  toefl_listening_mcq: toeflListeningMcqSchema,
  toefl_speaking_independent: toeflSpeakingIndependentSchema,
  toefl_speaking_integrated: toeflSpeakingIntegratedSchema,
  delf_speaking_monologue: delfSpeakingMonologueSchema,
  delf_speaking_interaction: delfSpeakingInteractionSchema,
  goethe_reading_mcq: goetheReadingMcqSchema,
  goethe_reading_matching: goetheReadingMatchingSchema,
  goethe_listening_mcq: goetheListeningMcqSchema,
  goethe_listening_matching: goetheListeningMatchingSchema,
  goethe_speaking_monolog: goetheSpeakingMonologSchema,
  goethe_speaking_interaction: goetheSpeakingInteractionSchema,
} as const;
