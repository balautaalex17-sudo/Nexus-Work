import { describe, expect, it } from "vitest";
import {
  buildWordEntryPrompt,
  grammaticalDetailFields,
  mergeGrammaticalMetadata,
  normalizeGrammaticalMetadata,
  normalizeWordEntry,
} from "./wordDetails";

describe("contextual word details", () => {
  it("keeps verb lemma, infinitive, tense, and person", () => {
    const entry = normalizeWordEntry({
      gloss: "a alergat",
      grammar: {
        partOfSpeech: "past-tense verb",
        lemma: "run",
        infinitive: "to run",
        tense: "simple past",
        person: "third person singular",
        article: null,
        gender: null,
        plural: null,
      },
    });

    expect(entry?.grammar).toMatchObject({
      partOfSpeech: "verb",
      lemma: "run",
      infinitive: "to run",
      tense: "simple past",
      person: "third person singular",
    });
  });

  it("keeps relevant noun article, gender, and plural", () => {
    const entry = normalizeWordEntry({
      gloss: "the house",
      grammar: {
        partOfSpeech: "noun",
        lemma: "casa",
        article: "la",
        gender: "feminine",
        plural: "casas",
      },
    }, "es");

    expect(entry?.grammar).toMatchObject({
      partOfSpeech: "noun",
      lemma: "casa",
      article: "la",
      gender: "feminine",
      plural: "casas",
    });
  });

  it("rejects invented grammatical gender for English nouns", () => {
    const entry = normalizeWordEntry({
      gloss: "gravitație",
      grammar: {
        partOfSpeech: "noun",
        lemma: "gravity",
        article: "the",
        gender: "neuter",
        plural: null,
      },
    }, "English");

    expect(entry?.grammar).toMatchObject({
      partOfSpeech: "noun",
      lemma: "gravity",
      article: "the",
      gender: null,
      plural: null,
    });
  });

  it("uses null fallbacks for old or uncertain metadata", () => {
    const oldEntry = normalizeWordEntry({ gloss: "rapid", partOfSpeech: "adjective" });
    const uncertain = normalizeGrammaticalMetadata({
      partOfSpeech: "possibly noun",
      lemma: "unknown",
      gender: "N/A",
    });

    expect(oldEntry?.grammar.partOfSpeech).toBe("adjective");
    expect(oldEntry?.grammar.lemma).toBeNull();
    expect(uncertain.partOfSpeech).toBeNull();
    expect(uncertain.lemma).toBeNull();
    expect(uncertain.gender).toBeNull();
  });

  it("preserves old known fields when a later lookup has no evidence", () => {
    expect(mergeGrammaticalMetadata(
      { partOfSpeech: "noun", lemma: "record", plural: "records" },
      { partOfSpeech: null, lemma: "record", plural: null },
    )).toMatchObject({ partOfSpeech: "noun", lemma: "record", plural: "records" });
  });

  it("explicitly asks for sentence-context analysis and honest nulls", () => {
    const prompt = buildWordEntryPrompt({
      word: "record",
      sentence: "Please record the result before you leave.",
      fromLang: "English",
      toLang: "Romanian",
    });

    expect(prompt).toContain("Please record the result before you leave.");
    expect(prompt).toContain("sentence context");
    expect(prompt).toContain("English noun gender must always be null");
    expect(prompt).toContain("actual JSON null");
  });

  it("selects the shared verb fields and graceful fallbacks for every UI surface", () => {
    const entry = normalizeWordEntry({
      gloss: "a alergat",
      grammar: {
        partOfSpeech: "verb",
        lemma: "run",
        infinitive: "to run",
        tense: "simple past",
        person: null,
      },
    });
    const fields = grammaticalDetailFields(entry!.grammar);
    expect(fields.map((field) => field.key)).toEqual([
      "partOfSpeech",
      "lemma",
      "infinitive",
      "tense",
      "person",
    ]);
    expect(fields.find((field) => field.key === "infinitive")?.value).toBe("to run");
    expect(fields.find((field) => field.key === "person")?.value).toBeNull();
  });
});
