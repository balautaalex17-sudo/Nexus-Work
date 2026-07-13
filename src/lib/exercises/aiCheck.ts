import { chatJson } from "@/lib/gemini/client";
import type { Exercise } from "@/lib/exercises/types";
import { LANGUAGE_PROFILES, type ExamLanguage } from "@/lib/exams/registry";

export interface VerifyItem {
  key: string;
  context: string;
  expected: string;
  userAnswer: string;
  extra?: string;
}

const SYSTEM_PROMPT = `You are a Cambridge English senior examiner marking Use of English answers on Cambridge-style mark schemes for A2 Key (KET), B1 Preliminary (PET), B2 First (FCE), C1 Advanced (CAE), and C2 Proficiency (CPE).

For each item, decide whether the user's answer would receive the mark on the official mark scheme.

Mark CORRECT only when ALL of the following are true:
- The answer is grammatically well-formed in the gap.
- It is the correct part of speech.
- It collocates naturally with the surrounding text.
- The resulting sentence carries the SAME meaning as the expected answer in context, OR a fully natural meaning that an examiner would unambiguously accept.
- For Open Cloze: exactly one word (a contraction such as "wouldn't" is two words and is not allowed).
- For Word Formation: the answer is derived from the given base word, even if spelling differs slightly from the expected answer.
- For Key Word Transformation: the rewrite uses the given key word unchanged, fits the word count, and preserves the original meaning precisely.

Accept obvious spelling tolerance only when an examiner would (very minor typos that do not change the word, e.g. capitalisation, British vs American spelling).

Mark INCORRECT when:
- Wrong part of speech, wrong tense, wrong form, wrong number, wrong agreement.
- Word does not collocate or is unnaturally used.
- Meaning is shifted, weakened, or different.
- Open Cloze with more than one word or contraction.
- Word Formation answer not derived from the base word.
- Key Word Transformation that changes the key word, exceeds the word count, or alters meaning.

Reply with strict JSON only:
{ "verdicts": { "<key>": true|false, ... } }`;

function aiGradeSignal() {
  const timeoutMs = Number(process.env.AI_GRADE_TIMEOUT_MS ?? "4500");
  return AbortSignal.timeout(Number.isFinite(timeoutMs) ? timeoutMs : 4500);
}

export async function verifyAlternativeAnswers(
  items: VerifyItem[],
): Promise<Record<string, boolean>> {
  if (items.length === 0) return {};

  const itemBlock = items
    .map(
      (it) =>
        `- key: ${it.key}\n  context: ${JSON.stringify(it.context)}\n  expectedAnswer: ${JSON.stringify(it.expected)}\n  userAnswer: ${JSON.stringify(it.userAnswer)}${
          it.extra ? `\n  note: ${JSON.stringify(it.extra)}` : ""
        }`,
    )
    .join("\n");

  const prompt = `${SYSTEM_PROMPT}\n\nItems:\n${itemBlock}\n\nReturn strict JSON only.`;

  try {
    const parsed = await chatJson<{ verdicts?: Record<string, unknown> }>({
      prompt,
      temperature: 0.1,
      signal: aiGradeSignal(),
    });
    const verdicts = parsed.verdicts ?? {};
    const out: Record<string, boolean> = {};
    for (const item of items) {
      out[item.key] = verdicts[item.key] === true;
    }
    return out;
  } catch {
    return Object.fromEntries(items.map((i) => [i.key, false]));
  }
}

export function collectVerifyItems(
  exercise: Exercise,
  userAnswers: Record<string, string>,
  exactPerItem: Record<string, boolean>,
): VerifyItem[] {
  const items: VerifyItem[] = [];

  switch (exercise.type) {
    case "use_of_english_part2": {
      for (let i = 1; i <= 8; i += 1) {
        const key = `gap${i}`;
        if (exactPerItem[key]) continue;
        const user = String(userAnswers[key] ?? "").trim();
        if (!user) continue;
        const expected = exercise.correctAnswers[key as keyof typeof exercise.correctAnswers];
        items.push({
          key,
          context: `Open Cloze passage with gap ${key}:\n\n${exercise.text}`,
          expected,
          userAnswer: user,
        });
      }
      break;
    }
    case "use_of_english_part3": {
      for (let i = 1; i <= 8; i += 1) {
        const key = `gap${i}`;
        if (exactPerItem[key]) continue;
        const user = String(userAnswers[key] ?? "").trim();
        if (!user) continue;
        const expected = exercise.correctAnswers[key as keyof typeof exercise.correctAnswers];
        const base = exercise.baseWords[key as keyof typeof exercise.baseWords];
        items.push({
          key,
          context: `Word Formation passage with gap ${key} (base word: ${base}):\n\n${exercise.text}`,
          expected,
          userAnswer: user,
          extra: `Base word: ${base}`,
        });
      }
      break;
    }
    case "use_of_english_part4": {
      exercise.items.forEach((item, index) => {
        const key = `item${index + 1}`;
        if (exactPerItem[key]) return;
        const user = String(userAnswers[key] ?? "").trim();
        if (!user) return;
        items.push({
          key,
          context: `Original sentence: ${item.originalSentence}\nRewrite using key word: ${item.keyWord} (unchanged)\nWord limit: ${item.wordLimit[0]}-${item.wordLimit[1]} words including the key word.\nRewrite frame: "${item.startFragment} _____ ${item.endFragment}"`,
          expected: item.correctAnswer,
          userAnswer: user,
        });
      });
      break;
    }
    case "listening_part2": {
      exercise.sentences.forEach((sentence, index) => {
        const key = `gap${index + 1}`;
        if (exactPerItem[key]) return;
        const user = String(userAnswers[key] ?? "").trim();
        if (!user) return;
        items.push({
          key,
          context: `Listening sentence completion. The candidate heard a recording and completed this note: "${sentence.textBefore} _____ ${sentence.textAfter}". The answer is the 1-3 words spoken in the recording. Accept examiner-equivalent answers (minor spelling, articles, or an equally valid phrase the recording supports).`,
          expected: sentence.answer,
          userAnswer: user,
        });
      });
      break;
    }
    case "ielts_reading_completion": {
      exercise.items.forEach((item, index) => {
        const key = `gap${index + 1}`;
        if (exactPerItem[key]) return;
        const user = String(userAnswers[key] ?? "").trim();
        if (!user) return;
        items.push({
          key,
          context: `IELTS reading completion (note/sentence/summary). Using ONLY this passage:\n\n${exercise.passage}\n\nThe candidate completed the note "${item.textBefore} _____ ${item.textAfter}" with no more than ${exercise.wordLimit} word(s). The answer must come from the passage. Accept an examiner-equivalent answer (minor spelling/article differences, or a form of the same word the passage supports) within the word limit.`,
          expected: item.answer,
          userAnswer: user,
        });
      });
      break;
    }
    case "ielts_listening_completion": {
      exercise.items.forEach((item, index) => {
        const key = `gap${index + 1}`;
        if (exactPerItem[key]) return;
        const user = String(userAnswers[key] ?? "").trim();
        if (!user) return;
        items.push({
          key,
          context: `IELTS listening completion. The candidate heard a recording and completed this note: "${item.textBefore} _____ ${item.textAfter}". The answer is the word(s) spoken in the recording. Accept an examiner-equivalent answer (minor spelling, articles, singular/plural, or an equally valid spoken form the recording supports).`,
          expected: item.answer,
          userAnswer: user,
        });
      });
      break;
    }
  }

  return items;
}

// ── Generated answer-key validation (creation-time) ──────────────────────────
// Audits the answer key the model produced BEFORE it reaches a learner. Same
// idea as verifyAlternativeAnswers, but it judges the marked key itself rather
// than a user's answer. A wrong key marks correct students wrong, so for the
// dangerous parts (MC cloze, reading MC, key word transformation) we confirm
// the key is genuinely and unambiguously correct.

export interface KeyCheckItem {
  key: string;
  question: string;
  options?: string[];
  markedAnswer: string;
}

function keyCheckSystem(language: ExamLanguage = "en"): string {
  // Non-English taught languages get a same-language examiner identity (the item's
  // question/options/answer are in that language); English keeps the Cambridge/IELTS
  // identity. Adding a language is a new branch here, driven by the exam's language.
  // Drive the taught-language name off the registry (single source of truth) so a
  // future non-English language gets the same-language examiner identity automatically
  // instead of silently falling back to the English examiner.
  const taught = language === "en" ? null : LANGUAGE_PROFILES[language].name;
  const identity = taught
    ? `You are a senior ${taught}-exam examiner auditing a ${taught} exam item BEFORE it is shown to a learner. The item's question, options, and answer are in ${taught}; judge them as a ${taught} examiner would.`
    : "You are a senior English-exam examiner (Cambridge and IELTS) auditing an exam item BEFORE it is shown to a learner.";
  return `${identity} For each item you are given the question (and the options, if multiple choice) and the answer the author marked as correct.

Classify each item's marked answer as exactly one of:
- "wrong" — the marked answer is NOT a correct answer for the item, another option is clearly MORE correct, or the item breaks its task rules:
  - Key Word Transformation: the completed sentence changes the key word, exceeds the word limit, is ungrammatical, or shifts the original meaning.
  - True/False/Not Given: the verdict does not follow strictly from the passage. A statement that is merely absent must be Not Given, NOT False; a statement the passage settles must be True or False, NOT Not Given.
  - Matching Headings: the marked heading names only a minor detail, or another heading clearly summarises the paragraph's MAIN idea better.
- "ambiguous" — the marked answer is correct and the best choice, but a second option could also be defended as acceptable.
- "valid" — the marked answer is correct and clearly the only defensible choice.

Reply with strict JSON only:
{ "verdicts": { "<key>": "valid"|"ambiguous"|"wrong", ... }, "corrections": { "<key>": "<option>" } }

For every key whose verdict is "wrong", add it to "corrections" naming the option that is the BEST correct answer for the item, copied EXACTLY as written. Omit a key from "corrections" ONLY when none of the given options can be defended as correct (the item itself is broken).`;
}

function keyCheckSignal() {
  const timeoutMs = Number(process.env.AI_KEY_CHECK_TIMEOUT_MS ?? "12000");
  return AbortSignal.timeout(Number.isFinite(timeoutMs) ? timeoutMs : 12000);
}

// The key check is a JUDGE call: tiny output, so a stronger model costs pennies
// and ~the same latency — and it has to out-judge the generator. Haiku misfired
// on Spanish B1 cloze (self-contradicting verdicts, corrections that were
// themselves ungrammatical); Sonnet produced zero false flags on clean items
// and caught + corrected a planted wrong key in probes. Generation stays on the
// fast GENERATION_MODEL; override per-env if needed.
const KEY_CHECK_MODEL =
  process.env.OPENROUTER_KEY_CHECK_MODEL ?? "anthropic/claude-sonnet-4.6";

export function collectKeyCheckItems(exercise: Exercise): KeyCheckItem[] {
  const items: KeyCheckItem[] = [];

  switch (exercise.type) {
    case "use_of_english_part1": {
      for (let i = 1; i <= 8; i += 1) {
        const key = `gap${i}`;
        items.push({
          key,
          question: `Multiple-choice cloze. Decide which option correctly fills [${key}] in the passage:\n\n${exercise.text}`,
          options: exercise.options[key as keyof typeof exercise.options],
          markedAnswer: exercise.correctAnswers[key as keyof typeof exercise.correctAnswers],
        });
      }
      break;
    }
    case "dele_reading_cloze": {
      // Same MC-cloze validity risk as part1, in Spanish — exactly one option per
      // gap should fit grammatically and semantically.
      for (let i = 1; i <= 8; i += 1) {
        const key = `gap${i}`;
        items.push({
          key,
          question: `Selección múltiple (rellenar huecos). Decida qué opción completa correctamente [${key}] en el texto:\n\n${exercise.text}`,
          options: exercise.options[key as keyof typeof exercise.options],
          markedAnswer: exercise.correctAnswers[key as keyof typeof exercise.correctAnswers],
        });
      }
      break;
    }
    case "reading_part5":
    case "toefl_reading_mcq": {
      // Single-answer validity: exactly one option should be defensible from the
      // passage. The TOEFL slug carries 10 questions; the loop is count-agnostic.
      exercise.questions.forEach((q, index) => {
        items.push({
          key: `q${index + 1}`,
          question: `Reading comprehension. Based ONLY on this text:\n\n${exercise.text}\n\nQuestion: ${q.prompt ?? ""}`,
          options: q.options,
          markedAnswer: q.correctAnswer,
        });
      });
      break;
    }
    case "delf_reading_mcq": {
      // Same single-answer validity risk as part5, in French — exactly one option
      // should be defensible from the text.
      exercise.questions.forEach((q, index) => {
        items.push({
          key: `q${index + 1}`,
          question: `Compréhension écrite. Uniquement d'après ce texte :\n\n${exercise.text}\n\nQuestion : ${q.prompt ?? ""}`,
          options: q.options,
          markedAnswer: q.correctAnswer,
        });
      });
      break;
    }
    case "delf_reading_matching": {
      // Each statement should map to EXACTLY one text. Mirrors the headings check:
      // give the checker every text so it can spot a statement that fits two.
      const textContent = (id: string) =>
        exercise.texts.find((t) => t.id === id)?.content ?? id;
      exercise.prompts.forEach((prompt, index) => {
        items.push({
          key: `prompt${index + 1}`,
          question: `Association (DELF). Voici les textes :\n\n${exercise.texts
            .map((t) => `${t.id}. ${t.content}`)
            .join("\n\n")}\n\nÉnoncé : "${prompt.statement}". Un seul texte doit correspondre à cet énoncé ; si l'énoncé convient aussi bien à un autre texte, le marquage est ambigu.`,
          options: exercise.texts.map((t) => textContent(t.id)),
          markedAnswer: textContent(prompt.correctTextId),
        });
      });
      break;
    }
    case "goethe_reading_mcq": {
      // Same single-answer validity risk as part5, in German — exactly one option
      // should be defensible from the text.
      exercise.questions.forEach((q, index) => {
        items.push({
          key: `q${index + 1}`,
          question: `Leseverstehen. Ausschließlich auf Grundlage dieses Textes:\n\n${exercise.text}\n\nFrage: ${q.prompt ?? ""}`,
          options: q.options,
          markedAnswer: q.correctAnswer,
        });
      });
      break;
    }
    case "goethe_reading_matching": {
      // Each statement should map to EXACTLY one text (mirrors the DELF check).
      const textContent = (id: string) =>
        exercise.texts.find((t) => t.id === id)?.content ?? id;
      exercise.prompts.forEach((prompt, index) => {
        items.push({
          key: `prompt${index + 1}`,
          question: `Zuordnung (Goethe-Zertifikat). Hier sind die Texte:\n\n${exercise.texts
            .map((t) => `${t.id}. ${t.content}`)
            .join("\n\n")}\n\nAussage: "${prompt.statement}". Genau EIN Text darf zu dieser Aussage passen; passt die Aussage ebenso gut zu einem anderen Text, ist die Markierung mehrdeutig.`,
          options: exercise.texts.map((t) => textContent(t.id)),
          markedAnswer: textContent(prompt.correctTextId),
        });
      });
      break;
    }
    case "use_of_english_part4": {
      exercise.items.forEach((item, index) => {
        items.push({
          key: `item${index + 1}`,
          question: `Key word transformation. Original sentence: "${item.originalSentence}". The key word "${item.keyWord}" must be used unchanged. The completed second sentence reads: "${item.startFragment} ${item.correctAnswer} ${item.endFragment}". Gap word limit: ${item.wordLimit[0]}-${item.wordLimit[1]} words including the key word. Mark wrong ONLY if the completed sentence changes the original meaning, is ungrammatical, or drops/inflects the key word. Minor rewording (articles, pronouns, singular/plural, synonyms outside the gap) that preserves the meaning is valid — real mark schemes accept it. If wrong, the correction must be ONLY the replacement gap phrase.`,
          markedAnswer: item.correctAnswer,
        });
      });
      break;
    }
    case "ielts_reading_tfng": {
      // The IELTS authenticity risk #1 is a mis-keyed verdict (False vs Not Given).
      exercise.statements.forEach((statement, index) => {
        items.push({
          key: `q${index + 1}`,
          question: `IELTS True/False/Not Given. Based ONLY on this passage:\n\n${exercise.passage}\n\nStatement: "${statement.text}". Decide whether the marked verdict is correct: True (passage supports it), False (passage contradicts it), or Not Given (passage gives no information to decide). A statement merely absent from the passage must be Not Given, not False.`,
          options: ["True", "False", "Not Given"],
          markedAnswer: statement.correctAnswer,
        });
      });
      break;
    }
    case "ielts_reading_headings": {
      // Validate each paragraph's keyed heading by its TEXT (semantic fit), with
      // the whole heading bank as options so the checker can spot a better match.
      const headingText = (id: string) =>
        exercise.headings.find((h) => h.id === id)?.text ?? id;
      exercise.paragraphs.forEach((paragraph, index) => {
        items.push({
          key: `q${index + 1}`,
          question: `IELTS Matching Headings. Read this paragraph:\n\n${paragraph.content}\n\nWhich heading best summarises its MAIN idea? Exactly one heading should fit; a heading that names only a minor detail, or that fits another paragraph better, is wrong.`,
          options: exercise.headings.map((h) => h.text),
          markedAnswer: headingText(paragraph.correctHeading),
        });
      });
      break;
    }
  }

  return items;
}

export interface KeyAudit {
  /** true = usable key ("valid"/"ambiguous"/no verdict); false = judged "wrong". */
  valid: Record<string, boolean>;
  /** For "wrong" MC keys: the option the checker says IS correct (re-key locally). */
  corrections: Record<string, string>;
}

export async function verifyGeneratedKey(
  items: KeyCheckItem[],
  language: ExamLanguage = "en",
): Promise<KeyAudit> {
  if (items.length === 0) return { valid: {}, corrections: {} };

  const itemBlock = items
    .map(
      (it) =>
        `- key: ${it.key}\n  question: ${JSON.stringify(it.question)}${
          it.options ? `\n  options: ${JSON.stringify(it.options)}` : ""
        }\n  markedAnswer: ${JSON.stringify(it.markedAnswer)}`,
    )
    .join("\n");

  const prompt = `${keyCheckSystem(language)}\n\nItems:\n${itemBlock}\n\nReturn strict JSON only.`;

  try {
    const parsed = await chatJson<{
      verdicts?: Record<string, unknown>;
      corrections?: Record<string, unknown>;
    }>({
      model: KEY_CHECK_MODEL,
      prompt,
      temperature: 0.1,
      signal: keyCheckSignal(),
    });
    const verdicts = parsed.verdicts ?? {};
    const rawCorrections = parsed.corrections ?? {};
    const valid: Record<string, boolean> = {};
    const corrections: Record<string, string> = {};
    const ambiguous: string[] = [];
    for (const item of items) {
      // Normalize before comparing: a capitalized "Wrong" or padded verdict
      // string must not silently count as valid and disable the audit.
      const rawVerdict = verdicts[item.key];
      const verdict =
        rawVerdict === false ? "wrong" : String(rawVerdict ?? "").trim().toLowerCase();
      // Only a genuinely mis-keyed answer ("wrong", or a legacy boolean false)
      // rejects — that is the catastrophic case. "ambiguous" (a defensible
      // second option) is tolerated: rejecting it doubled generation latency
      // for MC-cloze parts whose fresh attempts were routinely flagged, while
      // every non-key-checked part ships unchecked.
      valid[item.key] = verdict !== "wrong";
      if (verdict === "ambiguous") ambiguous.push(item.key);
      if (!valid[item.key]) {
        const correction = rawCorrections[item.key];
        if (typeof correction === "string" && correction.trim()) {
          const trimmed = correction.trim();
          if (trimmed === item.markedAnswer) {
            // The checker named the already-marked answer as the correct one —
            // a self-contradicting verdict. Treat it as confirmation.
            console.warn("[verifyGeneratedKey] self-contradicting verdict treated as valid", {
              key: item.key,
            });
            valid[item.key] = true;
          } else {
            corrections[item.key] = trimmed;
          }
        }
      }
    }
    if (ambiguous.length > 0) {
      console.warn("[verifyGeneratedKey] tolerating ambiguous keys", { keys: ambiguous });
    }
    return { valid, corrections };
  } catch (error) {
    // Best-effort: if the checker is down or times out, do not block generation
    // — but never silently: an unlogged degrade here hides a dead judge model.
    console.error("[verifyGeneratedKey] check failed, shipping unaudited", {
      message: error instanceof Error ? error.message : String(error),
    });
    return {
      valid: Object.fromEntries(items.map((i) => [i.key, true])),
      corrections: {},
    };
  }
}

export function applyAcceptedAnswers(
  perItem: Record<string, boolean>,
  accepted: Record<string, boolean>,
): Record<string, boolean> {
  const next = { ...perItem };
  for (const key of Object.keys(accepted)) {
    if (accepted[key]) next[key] = true;
  }
  return next;
}
