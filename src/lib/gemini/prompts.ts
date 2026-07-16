import type { Exam, PartId } from "@/lib/exercises/types";
import { schemaByPart } from "@/lib/gemini/schemas";
import { speakingExemplarBlock } from "@/lib/speaking/exemplars";
import { ieltsSpeakingExemplarBlock } from "@/lib/speaking/ieltsSpeakingExemplars";
import { ieltsReadingExemplarBlock } from "@/lib/reading/ieltsReadingExemplars";
import { ieltsListeningExemplarBlock } from "@/lib/listening/ieltsListeningExemplars";
import { ieltsWritingExemplarBlock } from "@/lib/writing/ieltsExemplars";
import { deleReadingExemplarBlock } from "@/lib/reading/deleReadingExemplars";
import { deleListeningExemplarBlock } from "@/lib/listening/deleListeningExemplars";
import { deleSpeakingExemplarBlock } from "@/lib/speaking/deleSpeakingExemplars";
import { deleWritingExemplarBlock } from "@/lib/writing/deleWritingExemplars";
import { delfReadingExemplarBlock } from "@/lib/reading/delfReadingExemplars";
import { delfListeningExemplarBlock } from "@/lib/listening/delfListeningExemplars";
import { delfSpeakingExemplarBlock } from "@/lib/speaking/delfSpeakingExemplars";
import { delfWritingExemplarBlock } from "@/lib/writing/delfWritingExemplars";
import { toeflExemplarBlock } from "@/lib/exercises/toeflExemplars";
import { goetheExemplarBlock } from "@/lib/gemini/goetheExemplars";
import { isSpeakingSlug } from "@/lib/exams/slugs";
import { examLanguage, languageProfile } from "@/lib/exams/registry";
import { PART_INSTRUCTIONS, PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import {
  WRITING_GENRE_HINTS,
  WRITING_GENRE_LABEL,
  isWritingPart,
  writingAllowedGenres,
  writingExamSpec,
  writingWordTarget,
  type WritingGenre,
  type WritingPartId,
} from "@/lib/exercises/writing";

function roleFor(exam: Exam): string {
  // Non-English exams supply their own examiner persona via the language profile
  // (DELE → Spanish, DELF → French). English exams keep the Cambridge/IELTS split.
  const role = languageProfile(exam).generationRole;
  if (role) return role;
  if (exam === "IELTS_A" || exam === "IELTS_GT") {
    return "You are an expert IELTS exam writer with 20+ years of experience creating high-validity IELTS Academic and General Training materials.";
  }
  if (exam === "TOEFL") {
    return "You are an expert TOEFL iBT (ETS) test developer with 20+ years of experience creating high-validity academic-English reading, listening, speaking, and integrated writing materials.";
  }
  return "You are an expert Cambridge English exam writer with 20+ years of experience creating high-validity KET, PET, FCE, CAE, and CPE materials.";
}

const TOPIC_POOL =
  "science, technology, arts, history, sport, psychology, environment, social issues, business, language and linguistics, literature, philosophy, food and culture, travel, education";

const exerciseTypeByPart: Record<PartId, string> = {
  part1: "use_of_english_part1",
  part2: "use_of_english_part2",
  part3: "use_of_english_part3",
  part4: "use_of_english_part4",
  part5: "reading_part5",
  part6: "reading_part6",
  part7: "reading_part7",
  ielts_reading_tfng: "ielts_reading_tfng",
  ielts_reading_headings: "ielts_reading_headings",
  ielts_reading_completion: "ielts_reading_completion",
  writing_part1: "writing_part1",
  writing_part2: "writing_part2",
  listening_part1: "listening_part1",
  listening_part2: "listening_part2",
  listening_part3: "listening_part3",
  listening_part4: "listening_part4",
  ielts_listening_completion: "ielts_listening_completion",
  ielts_listening_mcq: "ielts_listening_mcq",
  speaking_part1: "speaking_part1",
  speaking_part2: "speaking_part2",
  speaking_part3: "speaking_part3",
  speaking_part4: "speaking_part4",
  ielts_speaking_part1: "ielts_speaking_part1",
  ielts_speaking_part2: "ielts_speaking_part2",
  ielts_speaking_part3: "ielts_speaking_part3",
  dele_reading_matching: "dele_reading_matching",
  dele_reading_gapped: "dele_reading_gapped",
  dele_reading_cloze: "dele_reading_cloze",
  dele_listening_mcq: "dele_listening_mcq",
  dele_listening_matching: "dele_listening_matching",
  dele_speaking_monologo: "dele_speaking_monologo",
  dele_speaking_photo: "dele_speaking_photo",
  delf_reading_mcq: "delf_reading_mcq",
  delf_reading_matching: "delf_reading_matching",
  delf_listening_mcq: "delf_listening_mcq",
  delf_listening_matching: "delf_listening_matching",
  delf_speaking_monologue: "delf_speaking_monologue",
  delf_speaking_interaction: "delf_speaking_interaction",
  goethe_reading_mcq: "goethe_reading_mcq",
  goethe_reading_matching: "goethe_reading_matching",
  goethe_listening_mcq: "goethe_listening_mcq",
  goethe_listening_matching: "goethe_listening_matching",
  goethe_speaking_monolog: "goethe_speaking_monolog",
  goethe_speaking_interaction: "goethe_speaking_interaction",
  toefl_reading_mcq: "toefl_reading_mcq",
  toefl_listening_mcq: "toefl_listening_mcq",
  toefl_speaking_independent: "toefl_speaking_independent",
  toefl_speaking_integrated: "toefl_speaking_integrated",
};

function calibration(exam: Exam) {
  switch (exam) {
    case "KET":
      return [
        "Target level is A2 Key (KET).",
        "Use everyday vocabulary, concrete topics, and short clear sentences.",
        "Avoid rare idioms, dense academic language, and long embedded clauses.",
      ].join("\n");
    case "PET":
      return [
        "Target level is B1 Preliminary (PET).",
        "Use familiar school, travel, work, hobbies, and community topics.",
        "Sentence complexity should be moderate, with mostly transparent distractors.",
      ].join("\n");
    case "FCE":
      return [
        "Target level is B2 First (FCE).",
        "Use B1-B2 vocabulary with some B2 collocation pressure.",
        "Register is clear magazine, school, work, or general-interest prose.",
      ].join("\n");
    case "CAE":
      return [
        "Target level is C1 Advanced (CAE).",
        "Vocabulary at the B2-C1 boundary with C1 distractor pressure.",
        "Register is intelligent magazine or popular-academic prose.",
        "Sentence complexity is moderate to high.",
      ].join("\n");
    case "CPE":
      return [
        "Target level is C2 Proficiency (CPE).",
        "Vocabulary at C1-C2 with idiomatic and academic registers.",
        "Complex syntax expected, including inversion and embedding.",
        "Register is formal essay, literary non-fiction, or broadsheet journalism.",
      ].join("\n");
    case "IELTS_A":
      return [
        "Target level is IELTS Academic (write for a Band 7 candidate; CEFR B2-C1).",
        "Use academic topics and a formal register: data description and argument essays.",
        "Vocabulary at the B2-C1 boundary — precise and topic-appropriate, no slang.",
      ].join("\n");
    case "IELTS_GT":
      return [
        "Target level is IELTS General Training (write for a Band 7 candidate; CEFR B1-B2).",
        "Use everyday work, study, and social topics: letters and opinion essays.",
        "Register ranges from informal to formal depending on the task.",
      ].join("\n");
    case "DELE_A1":
      return [
        "Nivel objetivo: DELE A1 (CEFR A1). Escribe todo el contenido en español.",
        "Usa temas muy concretos y cotidianos: la familia, la casa, la comida, las compras, los horarios y la rutina diaria.",
        "Vocabulario y gramática muy básicos de nivel A1: presente de indicativo, frases muy cortas y sencillas; evita subordinadas, tiempos compuestos y vocabulario abstracto.",
      ].join("\n");
    case "DELE_A2":
      return [
        "Nivel objetivo: DELE A2 (CEFR A2). Escribe todo el contenido en español.",
        "Usa temas cotidianos: la vida diaria, el tiempo libre, los viajes sencillos, el trabajo y los estudios básicos.",
        "Vocabulario y gramática de nivel A2: presente, pretéritos básicos (indefinido y perfecto) y futuro próximo (ir a + infinitivo), frases sencillas algo más largas; evita estructuras complejas y léxico poco frecuente.",
      ].join("\n");
    case "DELE_B1":
      return [
        "Nivel objetivo: DELE B1 (CEFR B1). Escribe todo el contenido en español.",
        "Usa temas cotidianos y familiares: la vida diaria, los estudios, el trabajo, los viajes, las aficiones y la comunidad.",
        "Vocabulario y gramática de nivel B1, con frases de complejidad moderada; evita modismos poco frecuentes y estructuras muy complejas.",
      ].join("\n");
    case "DELE_B2":
      return [
        "Nivel objetivo: DELE B2 (CEFR B2). Escribe todo el contenido en español.",
        "Usa temas generales y algo abstractos: la sociedad, la tecnología, el medioambiente, la cultura y la actualidad.",
        "Vocabulario y gramática de nivel B2, con cierta presión léxica (colocaciones) y registro adecuado (formal o informal según la tarea); conectores y cohesión claros.",
      ].join("\n");
    case "DELE_C1":
      return [
        "Nivel objetivo: DELE C1 (CEFR C1). Escribe todo el contenido en español.",
        "Usa temas abstractos y especializados: la sociedad, la ciencia, la economía, la cultura, la actualidad y el ámbito académico o profesional.",
        "Vocabulario y gramática de nivel C1: amplia gama léxica y precisión, subordinación compleja, matices y cohesión avanzada; registro plenamente adecuado a la tarea.",
      ].join("\n");
    case "DELE_C2":
      return [
        "Nivel objetivo: DELE C2 (CEFR C2). Escribe todo el contenido en español.",
        "Usa temas abstractos, técnicos o especializados sin simplificación, incluida la prosa académica y periodística de calidad.",
        "Dominio de nivel C2: léxico muy rico y preciso (incluidos modismos y matices), estructuras complejas y variadas, registro plenamente controlado; admite ironía, implicación y connotación.",
      ].join("\n");
    case "DELF_A1":
      return [
        "Niveau visé : DELF A1 (CECR A1). Rédige tout le contenu en français.",
        "Utilise des thèmes très concrets et quotidiens : la famille, la maison, la nourriture, les achats, les horaires et la routine.",
        "Vocabulaire et grammaire très basiques de niveau A1 : présent de l'indicatif, phrases très courtes et simples ; évite les subordonnées, les temps composés et le vocabulaire abstrait.",
      ].join("\n");
    case "DELF_A2":
      return [
        "Niveau visé : DELF A2 (CECR A2). Rédige tout le contenu en français.",
        "Utilise des thèmes quotidiens : la vie quotidienne, les loisirs, les voyages simples, le travail et les études de base.",
        "Vocabulaire et grammaire de niveau A2 : présent, passé composé et futur proche (aller + infinitif), phrases simples un peu plus longues ; évite les structures complexes et le lexique rare.",
      ].join("\n");
    case "DELF_B1":
      return [
        "Niveau visé : DELF B1 (CECR B1). Rédige tout le contenu en français.",
        "Utilise des thèmes du quotidien et familiers : la vie quotidienne, les études, le travail, les voyages, les loisirs et la vie en société.",
        "Vocabulaire et grammaire de niveau B1, avec des phrases de complexité modérée ; évite les expressions idiomatiques rares et les structures très complexes.",
      ].join("\n");
    case "DELF_B2":
      return [
        "Niveau visé : DELF B2 (CECR B2). Rédige tout le contenu en français.",
        "Utilise des thèmes généraux et assez abstraits : la société, la technologie, l'environnement, la culture et l'actualité.",
        "Vocabulaire et grammaire de niveau B2, avec une certaine richesse lexicale (collocations) et un registre adapté (formel ou informel selon la tâche) ; connecteurs et cohésion clairs.",
      ].join("\n");
    case "DALF_C1":
      return [
        "Niveau visé : DALF C1 (CECR C1). Rédige tout le contenu en français.",
        "Utilise des thèmes abstraits et spécialisés : la société, la science, l'économie, la culture, l'actualité et le domaine académique ou professionnel.",
        "Vocabulaire et grammaire de niveau C1 : large éventail lexical et précision, subordination complexe, nuances et cohésion avancée ; registre pleinement adapté à la tâche.",
      ].join("\n");
    case "DALF_C2":
      return [
        "Niveau visé : DALF C2 (CECR C2). Rédige tout le contenu en français.",
        "Utilise des thèmes abstraits, techniques ou spécialisés sans simplification, y compris la prose académique et journalistique de qualité.",
        "Maîtrise de niveau C2 : lexique très riche et précis (y compris idiomes et nuances), structures complexes et variées, registre pleinement maîtrisé ; admet l'ironie, l'implicite et la connotation.",
      ].join("\n");
    case "GOETHE_A1":
      return [
        "Zielniveau: Goethe-Zertifikat A1 (GER A1). Schreib alle Inhalte auf Deutsch.",
        "Verwende sehr konkrete Alltagsthemen: Familie, Wohnung, Essen, Einkaufen, Uhrzeiten und Tagesablauf.",
        "Sehr einfacher Wortschatz und Grammatik der Stufe A1: Präsens, sehr kurze einfache Sätze; vermeide Nebensätze, zusammengesetzte Zeiten und abstrakten Wortschatz.",
      ].join("\n");
    case "GOETHE_A2":
      return [
        "Zielniveau: Goethe-Zertifikat A2 (GER A2). Schreib alle Inhalte auf Deutsch.",
        "Verwende Alltagsthemen: Tagesablauf, Freizeit, einfache Reisen, Arbeit und Schule.",
        "Wortschatz und Grammatik der Stufe A2: Präsens, Perfekt und einfache Modalverben, etwas längere einfache Sätze; vermeide komplexe Strukturen und seltenen Wortschatz.",
      ].join("\n");
    case "GOETHE_B1":
      return [
        "Zielniveau: Goethe-Zertifikat B1 (GER B1). Schreib alle Inhalte auf Deutsch.",
        "Verwende alltägliche und vertraute Themen: Alltag, Studium, Arbeit, Reisen, Hobbys und Zusammenleben.",
        "Wortschatz und Grammatik der Stufe B1 mit mäßig komplexen Sätzen (Nebensätze mit weil/dass/wenn); vermeide seltene Redewendungen und sehr komplexe Strukturen.",
      ].join("\n");
    case "GOETHE_B2":
      return [
        "Zielniveau: Goethe-Zertifikat B2 (GER B2). Schreib alle Inhalte auf Deutsch.",
        "Verwende allgemeine und teils abstrakte Themen: Gesellschaft, Technik, Umwelt, Kultur und Aktuelles.",
        "Wortschatz und Grammatik der Stufe B2 mit gewisser lexikalischer Breite (Kollokationen), Passiv und Konjunktiv II; angemessenes Register (formell oder informell je nach Aufgabe); klare Konnektoren und Kohäsion.",
      ].join("\n");
    case "GOETHE_C1":
      return [
        "Zielniveau: Goethe-Zertifikat C1 (GER C1). Schreib alle Inhalte auf Deutsch.",
        "Verwende abstrakte und fachliche Themen: Gesellschaft, Wissenschaft, Wirtschaft, Kultur, Aktuelles sowie akademische oder berufliche Kontexte.",
        "Wortschatz und Grammatik der Stufe C1: breites, präzises Lexikon, komplexe Nebensatzstrukturen, Nominalstil, Nuancen und fortgeschrittene Kohäsion; durchgehend aufgabengerechtes Register.",
      ].join("\n");
    case "GOETHE_C2":
      return [
        "Zielniveau: Goethe-Zertifikat C2 (GER C2). Schreib alle Inhalte auf Deutsch.",
        "Verwende abstrakte, technische oder spezialisierte Themen ohne Vereinfachung, einschließlich anspruchsvoller akademischer und journalistischer Prosa.",
        "Beherrschung auf C2-Niveau: sehr reicher, präziser Wortschatz (einschließlich Idiomatik und Nuancen), vielfältige komplexe Strukturen, vollständig kontrolliertes Register; Ironie, Implikation und Konnotation sind zulässig.",
      ].join("\n");
    case "TOEFL":
      return [
        "Target level is TOEFL iBT (write for a competitive score ~24-30 per section; CEFR B2-C1).",
        "Use academic, campus, and lecture-hall topics in standard American English: natural sciences, social sciences, humanities, business, and university life.",
        "Vocabulary at the B2-C1 boundary — academic and precise, no slang; register is undergraduate-textbook or lecture prose.",
      ].join("\n");
  }
}

// The Part 4 word band is a property of the EXAM (one band per paper). Exported
// as a tuple so the generator can pin each item's wordLimit to it — the model
// otherwise invents its own narrow band (e.g. [3,3]) and then violates it.
export function keyWordBand(exam: Exam): [number, number] {
  switch (exam) {
    case "KET":
      return [2, 4];
    case "PET":
    case "FCE":
      return [2, 5];
    case "CAE":
      return [3, 6];
    case "CPE":
      return [3, 8];
    // IELTS / DELE / DELF / TOEFL have no Key Word Transformation part; values
    // unused — declared so the switch never yields undefined for these exams.
    case "IELTS_A":
    case "IELTS_GT":
    case "DELE_A1":
    case "DELE_A2":
    case "DELE_B1":
    case "DELE_B2":
    case "DELE_C1":
    case "DELE_C2":
    case "DELF_A1":
    case "DELF_A2":
    case "DELF_B1":
    case "DELF_B2":
    case "DALF_C1":
    case "DALF_C2":
    case "GOETHE_A1":
    case "GOETHE_A2":
    case "GOETHE_B1":
    case "GOETHE_B2":
    case "GOETHE_C1":
    case "GOETHE_C2":
    case "TOEFL":
      return [2, 5];
  }
}

function keyWordLimit(exam: Exam) {
  const [min, max] = keyWordBand(exam);
  return `${min}-${max}`;
}

function readingWordTarget(exam: Exam) {
  switch (exam) {
    case "KET":
      return "280";
    case "PET":
      return "420";
    case "FCE":
      return "550";
    case "CAE":
      return "700";
    case "CPE":
      return "800";
    // IELTS has no Cambridge-style reading part; value unused (writing-only).
    case "IELTS_A":
    case "IELTS_GT":
      return "700";
    // DELE/DELF reading tasks set their own lengths inline; these are the passage
    // word targets (kept so the inferred-return switch never yields undefined).
    case "DELE_A1":
    case "DELF_A1":
    case "GOETHE_A1":
      return "180";
    case "DELE_A2":
    case "DELF_A2":
    case "GOETHE_A2":
      return "280";
    case "DELE_B1":
    case "DELF_B1":
    case "GOETHE_B1":
      return "400";
    case "DELE_B2":
    case "DELF_B2":
    case "GOETHE_B2":
      return "500";
    case "DELE_C1":
    case "DALF_C1":
    case "GOETHE_C1":
      return "650";
    case "DELE_C2":
    case "DALF_C2":
    case "GOETHE_C2":
      return "750";
    // TOEFL academic reading passages run ~700 words (set inline by the reading
    // slug; kept so the inferred-return switch never yields undefined).
    case "TOEFL":
      return "700";
  }
}

function exclusions(excludeTitles: string[], excludeTopics: string[]) {
  const titleList = excludeTitles.length ? JSON.stringify(excludeTitles) : "[]";
  const topicList = excludeTopics.length ? JSON.stringify(excludeTopics) : "[]";
  return `
You are generating a new exercise for this user.
AVOID these recent titles for this user: ${titleList}
AVOID these recent topics entirely: ${topicList}
Pick a topic the user has not encountered.
If you cannot avoid all topics, choose one semantically furthest from the list.
Rotate topics across this pool: ${TOPIC_POOL}
`;
}

// Instant Item Bank tag-steered refill (KTD1): biases a REFILL generation
// toward grammar/vocab points a cohort of users is weak on and this pool cell
// does not yet cover. Purely additive — when focusTags is empty this returns
// "" and buildPrompt's output is byte-identical to before this option existed.
function focusTagsBlock(tags: string[]): string {
  if (!tags.length) return "";
  return `\nContent focus (secondary to format correctness): this item must remain a completely standard exam item for this part. Where it fits naturally, choose content so the tested points cover: ${tags.join(
    ", ",
  )}. Never force a tag that does not fit this part's format, and never produce exotic or niche content to satisfy a tag — a tag that cannot be covered naturally is simply skipped.`;
}

const universalConstraints = `
Output MUST match the JSON contract exactly.
Every field whose contract says ARRAY must be a JSON array, never an object keyed by numbers.
Use only original text.
Do not use living real-person names.
Do not use copyrighted proper nouns.
Title must be concise and specific.
topic must be a canonical lowercase tag of 1-3 words.
When the exercise uses gaps, the passage text MUST contain the exact square-bracket placeholders [gap1], [gap2], and so on. Do not use parentheses, braces, underscores, blanks, or uppercase variants for gap placeholders.
For MC distractors: all options must be grammatically plausible, but only one must fit semantically and collocationally.
`;

const antiDetectionHardening = `
AUTHENTICITY REQUIREMENTS (anti-detection hardening):
The generated exercise must resist AI content detection tools. To achieve this:

1. AVOID AI-predictable text patterns:
- Do NOT start any paragraph with: "In recent years", "Throughout history", "In today's world", "It is widely acknowledged", "It goes without saying", "Needless to say", "Furthermore", "Moreover" as the first word.
- Do NOT use generic abstract topics: avoid "climate change", "social media", "artificial intelligence", "remote work" as the primary subject.
- Do NOT produce text with perfectly parallel sentence structures across more than two consecutive sentences.
- Do NOT end paragraphs with tidy summative statements.

2. ANCHOR in specificity:
- Include at least ONE specific proper noun: a place, a field-specific term, or a named historical period.
- Include at least ONE piece of numerical or statistical texture naturally.

3. REGISTER authenticity:
- Vary sentence length deliberately: include one short sentence (under 10 words) and complex multi-clause sentences.
- When the part has gaps, use at least one non-mainstream but authentic collocation per gap.
- Write with a specific perspective or slight bias, not neutral generic tone.

4. STRUCTURAL unpredictability:
- Do not structure the passage as introduction, main point, example, conclusion.
- Consider opening mid-argument or with a concrete scene.
- Vary paragraph lengths.

5. LEXICAL diversity:
- The first 5 content words of the passage must not include: significant, impact, challenge, issue, aspect, area, approach, development, factor, key.
- If a gap tests a common function word, surrounding context must remain unusual and specific.
`;

const writingConstraints = `
WRITING TASK RULES (you are generating the task brief, NOT the candidate's answer):
- The prompt must be a complete writing task brief, exactly as it would appear in the exam.
- Use plain text only. Do not use Markdown syntax such as **bold**, # headings, block quotes, or backticks.
- Also populate the optional structured fields where they fit: taskTitle, taskContext, taskPoints, finalInstruction, and picturePrompts.
- For email / letter / report / proposal tasks, include a short contextual scenario (1-2 sentences) and 2-4 bullet content points the candidate must address.
- For essay / discursive_essay tasks, include the proposition statement and 2-3 cues the candidate should weave in.
- For article / review tasks, include the publication / outlet context and the angle the candidate should take.
- For story tasks, include the opening sentence the candidate must continue, or the title to use.
- Do NOT write the model answer. Do NOT include sample wording the candidate would copy.
- Do NOT include gap placeholders.
- Set wordRange to the numeric min/max pair for validation. For A2 Key minimum-only tasks, use the official minimum with a generous maximum.
- title must be a short, scenario-appropriate label (e.g. "Festival volunteer brief", "Streaming-service review prompt"), not "Writing Part 2".
- topic is a lowercase 1-3 word tag.
- Only set sourceTexts for CPE Part 1 (discursive_essay). Provide exactly two short source texts (90-110 words each) representing different viewpoints the candidate must summarise. For all other writing tasks, omit sourceTexts.
`;

function writingTaskInstruction(exam: Exam, part: WritingPartId, genre: WritingGenre) {
  const spec = writingExamSpec(exam, part);
  const wordTarget = writingWordTarget(exam, part);
  const label = WRITING_GENRE_LABEL[genre];
  const hint = WRITING_GENRE_HINTS[genre];

  if (exam === "KET" && part === "writing_part1") {
    return [
      `Generate an A2 Key Reading and Writing Part 6 guided writing task (${wordTarget}).`,
      "The task must ask for a short email or note using simple everyday information.",
      "Provide taskContext, 3 short taskPoints, and finalInstruction.",
      spec.promptInstruction,
      hint,
    ].join("\n");
  }

  if (exam === "KET" && part === "writing_part2") {
    return [
      `Generate an A2 Key Reading and Writing Part 7 picture story task (${wordTarget}).`,
      "Provide exactly three picturePrompts as short scene descriptions instead of image files.",
      "The finalInstruction must tell the candidate to write a story using all three pictures.",
      spec.promptInstruction,
      hint,
    ].join("\n");
  }

  if (exam === "CPE" && part === "writing_part1" && genre === "discursive_essay") {
    return [
      `Generate a CPE Writing Part 1 discursive summary essay task brief (${wordTarget}).`,
      "Provide exactly two source texts (90-110 words each) that take different angles on the proposition.",
      "Prompt must instruct the candidate to summarise and evaluate the key points from both texts and add their own view.",
      hint,
    ].join("\n");
  }

  if (exam === "IELTS_A" && part === "writing_part1") {
    return [
      `Generate an IELTS Academic Writing Task 1 task brief (${wordTarget}).`,
      "The candidate is shown a chart, graph, table, or process and must describe it objectively.",
      "Populate the chartSpec field with REAL, INTERNALLY CONSISTENT data the description can be graded against:",
      "- chartType: one of bar, line, pie, or table.",
      "- title: a specific, realistic chart title (e.g. 'Average monthly rainfall in three cities, 2022').",
      "- categories: the x-axis or row labels (e.g. months, countries, years) — at least 3.",
      "- series: one or more data series; each has a name and a values array with EXACTLY ONE number per category (same length as categories).",
      "- For a pie chart use a single series whose values are parts of a whole (sum to ~100 when unit is '%').",
      "- xLabel, yLabel, and unit where they apply (e.g. unit '%', 'millions', '°C').",
      "Choose data with at least one clear feature worth describing (a rise, a fall, a peak, a largest/smallest, a crossover).",
      "The prompt field is the exam instruction the candidate reads, e.g. 'The chart below shows ... Summarise the information by selecting and reporting the main features, and make comparisons where relevant.'",
      "Do NOT describe the chart yourself and do NOT state opinions — provide only the task instruction and the data.",
      hint,
    ].join("\n");
  }

  if (exam === "IELTS_A" || exam === "IELTS_GT") {
    const variant = exam === "IELTS_A" ? "Academic" : "General Training";
    return [
      `Generate an IELTS ${variant} ${spec.examHeading} task brief (${wordTarget}).`,
      `Task type: ${spec.taskTypes}.`,
      spec.promptInstruction,
      part === "writing_part1" && exam === "IELTS_GT"
        ? "Provide taskContext (the real-world situation) and exactly THREE taskPoints (the bullet points the candidate must cover)."
        : "",
      part === "writing_part2"
        ? "Use a standard IELTS Task 2 question type: discuss both views, agree/disagree, advantages/disadvantages, problem/solution, or causes and effects."
        : "",
      hint,
      "Output ONE complete task brief, not multiple options.",
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (exam === "TOEFL" && part === "writing_part1") {
    return [
      `Generate a TOEFL iBT Integrated Writing task (${wordTarget}).`,
      "The candidate reads a passage, then hears a lecture that responds to it, then summarises how the lecture relates to the reading. Produce ALL of the source material in the integratedSource object:",
      "- integratedSource.passage: a ~230-300 word academic reading passage that states a clear position with EXACTLY THREE distinct supporting points.",
      "- integratedSource.lectureSpeaker: { id: 'L1', role: 'professor' }.",
      "- integratedSource.lectureLines: the lecture as ordered turns (all speakerId 'L1'), ~250-320 spoken words, in natural American-English lecture style. The lecture must address EACH of the reading's three points in turn — most commonly CASTING DOUBT on them with specific counter-evidence, examples, or reasoning.",
      "- integratedSource.relations: EXACTLY THREE objects, one per reading point, each with readingPoint (a short paraphrase of the reading's point), lectureResponse (a short paraphrase of how the lecture responds), and relationship (one of 'challenges', 'supports', 'extends' — usually 'challenges'). This is the ground-truth pairing the grader uses.",
      "Set the prompt field to the standard instruction: 'Summarize the points made in the lecture, being sure to explain how they respond to the specific points made in the reading passage.' Set topic to a short academic tag.",
      "Do NOT bake speaker labels or stage directions into lectureLines text — it is read aloud by a speech synthesizer. Do NOT write the candidate's answer.",
    ].join("\n");
  }

  if (exam === "TOEFL" && part === "writing_part2") {
    return [
      `Generate a TOEFL iBT "Writing for an Academic Discussion" task brief (${wordTarget}).`,
      "Set taskTitle to a short course name (e.g. 'Environmental Science', 'Marketing 101').",
      "Set taskContext to the professor's framing: 1-2 sentences introducing the topic, then ONE clear discussion question the students must respond to.",
      "Provide EXACTLY TWO sourceTexts: each is a short post (40-70 words) from a named student giving a DIFFERENT, specific opinion on the professor's question. Put the student's name at the start of the content (e.g. 'Marco: ...'). The two students should disagree or emphasise different angles so the candidate has something to engage with.",
      "The prompt is the on-screen instruction telling the candidate to contribute their own view, engaging with the professor's question and the other students, in at least 100 words.",
      hint,
      "Do NOT write the candidate's answer — only the professor's question and the two student posts.",
    ].join("\n");
  }

  return [
    `Generate a ${exam} ${spec.examHeading} task brief asking for a ${label} of ${wordTarget}.`,
    `Official task shape: ${spec.taskTypes}.`,
    spec.promptInstruction,
    hint,
    "Output ONE complete task brief, not multiple options.",
  ].join("\n");
}

function partInstructions(part: PartId, exam: Exam, genre?: WritingGenre) {
  switch (part) {
    case "part1":
      return [
        "Part 1 Multiple Choice Cloze: 8 gaps, each with 4 options, one correct answer per gap.",
        "All 4 options for a gap must be the same word class, and no option may repeat within a gap.",
        "MANDATORY distractor check on EACH gap before output: read the full sentence with each wrong option in the gap. A wrong option must be IMPOSSIBLE in this exact context — wrong collocation, wrong grammar pattern, or wrong meaning — not merely less common or less natural. If a wrong option produces a defensible sentence, REPLACE it with one that is clearly wrong, or rewrite the sentence so only the key fits.",
        "Every gap must be LOCKED by an objective anchor: a fixed collocation (pay attention, take part), a dependent preposition (insist on), a phrasal verb, or a grammar pattern (let + bare infinitive). NEVER test a bare shade-of-meaning choice between everyday near-synonyms (prepare/cook/make, pour/add, changed/shifted) — in a loose context two of them always fit. If the intended key is an everyday word with common synonyms, rewrite the sentence so an anchor locks it, or test a different point.",
        "Facts inside the passage must stay internally consistent (numbers, dates, sequence of events).",
      ].join("\n");
    case "part2":
      return "Part 2 Open Cloze: 8 single-word grammar gaps (articles, prepositions, auxiliaries, pronouns).";
    case "part3":
      return [
        "Part 3 Word Formation: 8 gaps, base words in uppercase, one derived form per gap. Include a lines array of exactly 8 items. Each line item must contain text with its exact [gapN] placeholder, the matching gapId, and the uppercase baseWord for line-by-line rendering.",
        "MANDATORY check on EACH gap before output, fix the gap if either step fails:",
        "1. The answer must be a SINGLE word.",
        "2. The answer must be a DIFFERENT word from the base word — the candidate must add a prefix or suffix or otherwise change the form (POPULAR -> popularity, never POPULAR -> popular). If the sentence needs the base word unchanged, rewrite the sentence so a derived form fits instead.",
        "3. The DERIVED form itself must sit within the exam's target vocabulary level — at A2/B1 test only common high-frequency derivations (teacher, dangerous, quickly, unhappy, useful, careful); never rare or academic nominalisations (regularity, persistence, adaptability) below B2. If the natural derivation is above level, choose a different base word.",
      ].join("\n");
    case "part4": {
      const [kwMin, kwMax] = keyWordBand(exam);
      return [
        `Part 4 Key Word Transformation: 6 items. Word limit is ${kwMin}-${kwMax} words including the key word. Set every item's wordLimit to exactly [${kwMin}, ${kwMax}].`,
        "Do NOT use contractions in any answer — write \"does not\", never \"doesn't\" (a contraction counts as two words and makes the count unreliable).",
        "MANDATORY check on EACH item before output, fix the item if any step fails:",
        `1. COUNT the words in the answer, including the key word: the count must be at least ${kwMin} and at most ${kwMax}.`,
        "2. The key word must appear in the answer EXACTLY as given — same spelling, same form, no inflection (if the key word is TURN, the answer contains \"turn\", never \"turned\" or \"turning\").",
        "3. The completed second sentence must mean the same as the first sentence and be grammatical.",
        "4. The answer must be a genuine transformation — not a copy of the first sentence's wording.",
        "5. The answer must be the SHORTEST natural phrasing that satisfies the count — never pad with extra words just to reach the minimum (\"the erosion and loss of\" when \"the loss of\" says the same), and never add information absent from the first sentence.",
        "6. Each item must test a genuine STRUCTURAL change (passive/active, comparison, inversion, reported speech, conditional, nominalisation, phrasal-verb paraphrase) — never a bare modal insertion or synonym swap that leaves the sentence structure unchanged.",
        "Do not include gap placeholders in this part.",
      ].join("\n");
    }
    case "part5":
      return `Part 5 Multiple Choice Reading: one complete un-gapped text of about ${readingWordTarget(
        exam,
      )} words and 6 questions with 4 options each. Do not include [gap1], [gap2], blanks, missing-word markers, or cloze placeholders anywhere in the text.`;
    case "part6":
      return "Part 6 Gapped Text: one text with 6 paragraph gaps, 7 candidate paragraphs (A-G), 1 distractor, and correct order.";
    case "part7":
      return "Part 7 Multiple Matching: 4-6 complete short texts and 10 prompts. Every prompt must map to exactly one text. Do not include [gap1], blanks, missing-word markers, or cloze placeholders anywhere in the texts.";
    case "toefl_reading_mcq":
      return [
        "TOEFL iBT Reading — academic passage with multiple choice.",
        `Write ONE complete academic passage of about ${readingWordTarget(exam)} words in standard American English (a university-textbook excerpt on a natural-science, social-science, or humanities topic). No gaps, blanks, or missing-word markers anywhere in the passage.`,
        "Then write EXACTLY 10 four-option multiple-choice questions, ordered to follow the passage. Mix the standard TOEFL question types: factual detail, negative factual ('which is NOT mentioned'), inference, rhetorical purpose ('why does the author mention…'), and vocabulary-in-context (the meaning of a specific word as used).",
        "Single-answer check: exactly one option is correct and supported by the passage; the other three are plausible but contradicted by, absent from, or a misreading of the passage. Do not let two options both be defensible.",
        "id: 'q1' through 'q10' in order. Do not bake question numbers or option letters into the strings — the app adds them.",
      ].join("\n");
    case "ielts_reading_tfng":
      return [
        "IELTS Reading — True / False / Not Given.",
        `Write ONE complete reading passage of about ${readingWordTarget(exam)} words on an academic or factual topic. No gaps, blanks, or missing-word markers anywhere in the passage.`,
        "Then write EXACTLY 7 statements about the passage, IN THE ORDER the relevant information appears.",
        'For each statement set correctAnswer to EXACTLY one of: "True" (the statement agrees with the information in the passage), "False" (the statement contradicts the information in the passage), or "Not Given" (there is no information in the passage to decide). Use these three labels only — never "Yes"/"No".',
        'Single-answer check, applied to EACH statement: a "Not Given" statement must be on-topic but genuinely undecidable from the passage (if the passage lets you decide, it is True or False, not Not Given). A "False" statement must be directly contradicted by something the passage states (not merely absent). A "True" statement must be supported by the passage, paraphrased — do not copy a sentence verbatim.',
        "Balance the key across the 7 statements: include at least two True, at least two False, and at least two Not Given.",
        "Each statement must hinge on ONE specific, checkable fact. Avoid degree and quantifier words (some, many, most, often, mainly, largely) that make truth arguable, and avoid statements a reader could defend either way. A False statement must contradict something the passage states EXPLICITLY, never by implication or omission.",
        "Each statement is a single plain sentence with no number or letter label.",
        "id: 's1' through 's7' in order.",
      ].join("\n");
    case "ielts_reading_headings":
      return [
        "IELTS Reading — Matching Headings.",
        `Write ONE reading passage of about ${readingWordTarget(exam)} words on an academic or factual topic, divided into EXACTLY 6 distinct paragraphs. No gaps or missing-word markers.`,
        "paragraphs: exactly 6 objects, each with id ('p1'..'p6'), content (the full paragraph text), and correctHeading (the id of the heading that best summarises THIS paragraph's main idea).",
        "headings: 8 to 10 heading options, each with id (a roman numeral 'i', 'ii', 'iii', ... in order) and text (a short heading naming a main idea, 3-8 words).",
        "Single-answer check: each paragraph's correctHeading must be the ONE heading that captures its central idea (a summary of the whole paragraph, not a minor detail). No two paragraphs may share the same correctHeading.",
        "Distractors: because there are more headings than paragraphs, at least two headings must be plausible but NOT the best match for any paragraph (they describe a detail, overgeneralise, or mix two paragraphs).",
        "Every paragraph's correctHeading must exactly equal one heading id. Do not put heading numbers or letters inside the paragraph content.",
      ].join("\n");
    case "ielts_reading_completion":
      return [
        "IELTS Reading — Completion (note / summary / sentence completion).",
        `Write ONE reading passage of about ${readingWordTarget(exam)} words on an academic or factual topic. No gaps or missing-word markers in the passage itself.`,
        "wordLimit: a single number, 1 or 2 (the maximum words allowed per answer — most answers should be a single distinctive noun or short noun phrase).",
        "items: EXACTLY 8 completion notes summarising points from the passage IN THE ORDER they appear. Each item has id ('g1'..'g8'), textBefore, textAfter, and answer.",
        "Each answer MUST appear VERBATIM in the passage (the exact word or phrase, same spelling) and MUST be within wordLimit words. Choose concrete, distinctive content words (names, terms, numbers, materials) — never function words.",
        "textBefore and textAfter are the words on either side of a single blank, paraphrasing the passage (do not copy a whole sentence verbatim). The answer words must NOT appear in this item's textBefore or textAfter. Either side may be empty if the gap is at the start or end.",
        "Keep each note short (under 12 words excluding the answer).",
      ].join("\n");
    case "writing_part1":
    case "writing_part2": {
      const resolvedGenre =
        genre ??
        writingExamSpec(exam, part).fixedGenre ??
        writingAllowedGenres(exam, part)[0];
      return writingTaskInstruction(exam, part, resolvedGenre);
    }
    case "ielts_listening_completion":
      return [
        "IELTS Listening — Completion (form / note / sentence completion).",
        "Produce ONE recording: either a conversation between TWO speakers (a Section 1 enquiry/booking — e.g. a customer and an agent) OR a single-speaker informational monologue (a Section 4 talk). Roughly 250-450 words spoken in total.",
        "speakers: 1 or 2, each with id ('S1', 'S2') and a role naming the persona (e.g. 'a travel agent', 'a customer', 'a tour guide'). Use 2 for a conversation, 1 for a monologue.",
        "lines: the recording as ordered turns, each with speakerId and plain spoken text. No stage directions, no '(pause)', and no speaker labels inside the text — it is read aloud by a speech synthesizer.",
        "items: EXACTLY 10 completion notes summarising factual details from the recording IN THE ORDER they are heard. Each item has textBefore, textAfter and answer.",
        "Each answer is 1-2 words that are spoken VERBATIM in the recording (a name, number, time, place, price, or concrete noun the candidate must catch). The answer words must NOT appear in that note's textBefore or textAfter.",
        "textBefore and textAfter are the words on either side of a single blank, paraphrasing the recording (do not copy a whole sentence). Keep each note short. Either side may be empty.",
        "Vary what is tested across the 10 gaps: names, numbers/times, places, prices, and concrete nouns. Avoid function words.",
      ].join("\n");
    case "ielts_listening_mcq":
      return [
        "IELTS Listening — Multiple Choice (Section 2 talk or Section 3 academic discussion).",
        "Produce ONE recording: either a single-speaker informational talk OR a discussion between 2-3 speakers (e.g. a tutor and two students discussing a project). Roughly 300-500 words spoken in total.",
        "speakers: 1 to 3, each with id ('S1', 'S2', 'S3') and a role naming the persona (e.g. 'a tour guide', 'a tutor', 'a student named Ben'). Use 1 for a talk, 2-3 for a discussion.",
        "lines: the recording as ordered turns, each with speakerId and plain spoken text. No stage directions and no speaker labels inside the text — it is read aloud by a speech synthesizer.",
        "questions: EXACTLY 6 multiple-choice questions IN THE ORDER the answers arise. Each tests opinion, attitude, gist, detail, or a speaker's main point.",
        "Each question has: question (the stem); options (3 or 4 plausible answer strings with NO leading 'A.'/'B.' labels); correctAnswer (exactly equal to the one correct option string).",
        "All options must be grammatically and semantically plausible; only one is supported by what is said. Distractors should reflect partially-correct or tempting misreadings of the recording.",
      ].join("\n");
    case "listening_part1":
      return [
        "Listening Part 1: produce exactly 8 short independent recording extracts.",
        "Each extract is an unrelated everyday scenario the candidate will hear once.",
        "For each extract provide:",
        "  - id: 'extract1' through 'extract8' in order.",
        "  - contextPrompt: a single sentence introducing what the candidate is about to hear, written from the candidate's perspective. Use the exact Cambridge format: 'You hear ...'. Examples: 'You hear a woman talking about her new job.', 'You hear two friends discussing a film they have just seen.'",
        "  - speakers: 1 to 2 speakers. Each speaker has id ('S1', 'S2', ...) and role ('woman', 'man', 'narrator', 'interviewer', 'customer', etc.). For dialogs use 2 speakers; for monologues use 1.",
        "  - lines: an array of ordered dialog/monologue turns. Each line has speakerId (one of the speakers above) and text (the spoken words, 1-3 sentences). Together the lines must take roughly 25-40 seconds when spoken aloud (so total spoken length per extract is ~60-100 words).",
        "  - question: a single Cambridge-style question testing inference, gist, attitude, opinion, function, feeling, agreement, purpose, detail, or specific information. Example: 'How does the woman feel about her new role?' or 'What are the speakers mainly discussing?'",
        "  - options: exactly 3 plausible answer strings (A, B and C). Do not include leading 'A.', 'B.' or letter labels in the option text itself. All three must be grammatically and semantically plausible; only one is correct.",
        "  - correctAnswer: exactly equal to the correct option string.",
        "Do not write transcripts that contain stage directions like '(laughs)' or '[pause]'. Use plain spoken sentences only — they will be read aloud by a speech synthesizer.",
        "Do not include speaker labels like 'Woman:' or 'S1:' inside the line text. The speakerId field carries that information.",
        "Vary the scenarios across the 8 extracts: workplace, travel, shopping, education, hobbies, family, media, services. Mix monologues and short dialogs.",
      ].join("\n");
    case "listening_part2":
      return [
        "Listening Part 2: Sentence completion.",
        "Produce ONE continuous monologue: a single speaker talking for about three to four minutes (roughly 450-550 words in total).",
        "speaker: one speaker with id 'S1' and a role naming the persona, e.g. 'a marine biologist', 'a museum curator', 'a woman describing her trip', 'a man'.",
        "lines: the monologue split into ordered turns, each with speakerId 'S1' and text (plain spoken sentences). The combined lines must total roughly 450-550 words. No stage directions, no '(pause)' or '[laughs]', and no speaker labels inside the text — they are read aloud by a speech synthesizer.",
        "sentences: exactly 10 sentence-completion notes summarising points from the monologue IN THE ORDER they are heard. Each note is an object with textBefore, textAfter and answer.",
        "Each answer is 1-3 words that appear VERBATIM somewhere in the monologue lines (a concrete noun, noun phrase, number, quantity, or name the candidate must catch). The answer words must NOT appear in that note's textBefore or textAfter.",
        "textBefore and textAfter are the words on either side of a single blank, paraphrasing the monologue (do not copy a whole sentence from the lines). Keep each note under 12 words excluding the answer. Either side may be empty if the gap is at the start or end.",
        "Vary what is tested across the 10 gaps: concrete nouns, numbers/quantities, names, and compound nouns. Avoid testing function words.",
      ].join("\n");
    case "listening_part3":
      return [
        "Listening Part 3: Multiple matching.",
        "Choose ONE shared theme (e.g. 'people talking about a job they used to do', 'speakers describing a memorable journey').",
        "options: exactly 8 short statements (A-H), each one possible answer to the theme (e.g. 'They found the work physically exhausting.'). Write them as plain statements with no leading 'A.' / 'B.' labels.",
        "extracts: exactly 5 short monologues, each a DIFFERENT speaker giving their own take on the theme (about 20-35 seconds, ~55-80 words each).",
        "For each extract provide: id ('extract1'..'extract5'); speaker (id 'S1' and a role describing the persona, e.g. 'a young teacher', 'an older man', 'a woman'); lines (ordered turns with speakerId and plain spoken text, no stage directions, no speaker labels in the text); correctOption (the single letter A-H of the option that best matches THIS speaker).",
        "Exactly 5 of the 8 options are correct (one per speaker, each used once); the other 3 are plausible distractors that are never the best match for any speaker. No two speakers may share the same correctOption.",
        "Each monologue must clearly support its matched option through what the speaker says, without quoting the option text verbatim.",
      ].join("\n");
    case "listening_part4":
      return [
        "Listening Part 4: Multiple choice over an interview.",
        "Produce ONE interview or discussion between exactly TWO speakers (an interviewer and a guest/expert), lasting about three to four minutes (roughly 450-550 words total).",
        "speakers: exactly two, each with id ('S1' for the interviewer, 'S2' for the guest) and a role (e.g. 'interviewer', 'a wildlife photographer'). Use a named persona for the guest where natural.",
        "lines: the conversation as ordered turns alternating between the two speakers, each with the matching speakerId and plain spoken text. No stage directions, no '(laughs)', and no speaker labels inside the text.",
        "questions: exactly 7 questions IN THE ORDER the answers arise in the conversation. Each question tests opinion, attitude, feeling, gist, detail, or the speaker's main point.",
        "Each question has: question (a Cambridge-style stem, e.g. 'What does Maria say about her first expedition?'); options (exactly 3 plausible answer strings with NO leading 'A.'/'B.'/'C.' labels); correctAnswer (exactly equal to the one correct option string).",
        "All three options must be grammatically and semantically plausible; only one is supported by what is said. Distractors should reflect partially-correct or tempting misreadings of the conversation.",
      ].join("\n");
    case "speaking_part1":
      return [
        "Speaking Part 1: Interview. Produce a SEED for a live spoken interview, not a transcript.",
        "examinerPersona: a one-line description of the examiner voice/manner (e.g. 'a warm, encouraging Cambridge oral examiner').",
        "openingQuestion: the first question the examiner asks, in the Cambridge Part 1 style (personal, everyday — name, where you live, work/study, free time). Plain spoken text, read aloud by a speech synthesizer.",
        "questionThemes: 4-6 short theme tags the examiner may explore (e.g. 'daily routine', 'hometown', 'hobbies', 'future plans', 'travel'). Each a 1-3 word lowercase tag.",
        "Do NOT script the whole conversation — the examiner's later turns are generated live in reaction to the candidate. No question numbers, no stage directions.",
      ].join("\n");
    case "speaking_part2":
      return [
        "Speaking Part 2: Long turn. Produce a SEED for a photo-based long turn.",
        "theme: a single everyday theme that two contrasting photographs can illustrate (e.g. 'ways people travel to work', 'people learning new skills').",
        "imagePrompts: exactly TWO scene descriptions for the photographs — each a simple, real-world, describable everyday situation that CONTRASTS with the other on the theme. Describe people doing ordinary activities. No text/words in the image, no logos, no famous or real people, nothing sensitive.",
        "longTurnInstruction: the examiner's instruction read aloud, in the Cambridge Part 2 style — ask the candidate to compare the two photographs AND answer a 'why' question about them (e.g. 'Compare the photographs and say why the people might have chosen these ways of travelling.'). Plain spoken text.",
        "followUpQuestion: one short question the examiner asks after the one-minute long turn (e.g. 'Which of these would you prefer?'). Plain spoken text.",
        "No question numbers, no stage directions, no option letters.",
      ].join("\n");
    case "speaking_part3":
      return [
        "Speaking Part 3: Collaborative task. Produce a SEED for a live collaborative discussion between the candidate and a simulated second candidate (a peer).",
        "examinerPersona: a one-line description of the examiner voice/manner.",
        "peerPersona: a one-line description of the SECOND candidate the user discusses with (a friendly, same-level peer — NOT an examiner; e.g. 'a relaxed fellow candidate named Sam who shares opinions and asks what you think').",
        "centralQuestion: the single mind-map question the discussion revolves around (e.g. 'How can people reduce stress in everyday life?'). Plain spoken text.",
        "collaborativeInstruction: the examiner's read-aloud instruction that opens the task, asking the pair to talk together about the ideas (e.g. 'Here are some things people do to reduce stress. Talk to each other about how effective each one is.'). Plain spoken text.",
        "prompts: EXACTLY FIVE short prompt ideas (2-5 words each) related to the central question (e.g. 'exercise', 'talking to friends', 'time in nature', 'less screen time', 'getting more sleep'). No full sentences, no numbering.",
        "decisionQuestion: the question the examiner asks after about two minutes, asking the pair to agree on one or two options (e.g. 'Now decide which two would be hardest to do.'). Plain spoken text.",
        "Do NOT script the discussion — the peer's and examiner's later turns are generated live. No question numbers, no stage directions.",
      ].join("\n");
    case "speaking_part4":
      return [
        "Speaking Part 4: Discussion. Produce a SEED for a live examiner-led discussion of broader, more abstract questions related to the Part 3 topic.",
        "examinerPersona: a one-line description of the examiner voice/manner.",
        "openingQuestion: the first discussion question — an open, opinion-led question that is broader and more abstract than Part 1 (e.g. 'Do you think people today are busier than in the past? Why?'). Plain spoken text.",
        "questionThemes: 4-6 short theme tags for deeper opinion questions the examiner may explore (e.g. 'work-life balance', 'technology and stress', 'society's expectations'). Each a 1-4 word lowercase tag.",
        "Do NOT script the whole discussion — later turns are generated live in reaction to the candidate. No question numbers, no stage directions.",
      ].join("\n");
    case "toefl_speaking_independent":
      return [
        "TOEFL iBT Independent Speaking. Produce a SEED for a single prepared spoken response (no conversation): the candidate prepares briefly, then speaks for ~45 seconds.",
        "prompt: ONE clear TOEFL-style independent question — a preference, an opinion, or a familiar choice the candidate justifies (e.g. 'Some students prefer to live on campus; others prefer to live off campus. Which do you think is better, and why?' or 'Describe a skill you would like to learn and explain why.'). It must be answerable from personal experience in under a minute. Plain spoken text, read aloud by a speech synthesizer.",
        "examinerPersona: a one-line description of the examiner voice/manner (e.g. 'a calm, professional TOEFL examiner').",
        "Do NOT provide answer content, sample responses, sub-questions, or option letters — only the single prompt.",
      ].join("\n");
    case "toefl_speaking_integrated":
      return [
        "TOEFL iBT Integrated Speaking (read + listen, then speak). Produce ALL of the source material in the integratedSource object plus the spoken instruction.",
        "- integratedSource.passage: a ~120-180 word academic reading passage stating a concept, plan, or position with TWO clear points.",
        "- integratedSource.lectureSpeaker: { id: 'L1', role: 'professor' }.",
        "- integratedSource.lectureLines: the lecture as ordered turns (all speakerId 'L1'), ~160-220 spoken words in natural American-English lecture style, giving a specific example or counter-point that responds to EACH of the reading's points.",
        "- integratedSource.relations: EXACTLY TWO objects (one per reading point) with readingPoint, lectureResponse, and relationship ('challenges', 'supports', or 'extends'). This is the ground-truth pairing the grader uses.",
        "prompt: the examiner's spoken instruction, e.g. 'Using the example from the lecture, explain how it relates to the points made in the reading passage.' examinerPersona: a one-line examiner description.",
        "Do NOT bake speaker labels into lectureLines and do NOT write the candidate's answer.",
      ].join("\n");
    case "ielts_speaking_part1":
      return [
        "IELTS Speaking Part 1: Introduction and interview. Produce a SEED for a live spoken interview on familiar, everyday topics, not a transcript.",
        "examinerPersona: a one-line description of the examiner voice/manner (e.g. 'a calm, professional IELTS examiner').",
        "openingQuestion: the first question the examiner asks after introductions, in the IELTS Part 1 style — about a familiar personal topic (home, work or studies, hometown, daily routine, hobbies). Plain spoken text, read aloud by a speech synthesizer.",
        "questionThemes: 3-4 short familiar everyday topic tags the examiner explores (e.g. 'hometown', 'work or studies', 'free time', 'food'). Each a 1-3 word lowercase tag.",
        "Do NOT script the whole interview — the examiner's later questions are generated live in reaction to the candidate. No question numbers, no stage directions.",
      ].join("\n");
    case "ielts_speaking_part2":
      return [
        "IELTS Speaking Part 2: Individual long turn from a cue card. Produce a SEED for a cue-card task — the candidate speaks UNINTERRUPTED for one to two minutes, then answers one short rounding-off question. There are NO photographs.",
        "topicCard: the cue-card heading the candidate speaks about, in the IELTS style, beginning 'Describe ...' (e.g. 'Describe a place you enjoy visiting.'). Plain spoken text.",
        "bulletPrompts: 3 to 4 short 'You should say:' prompts (noun phrases, not full sentences) that guide the long turn (e.g. 'where it is', 'how often you go there', 'what you do there'). The LAST prompt is usually an 'and explain ...' instruction (e.g. 'and explain why you enjoy it').",
        "roundOffQuestion: ONE short follow-up question the examiner asks immediately after the long turn (e.g. 'Do many people visit this place?'). Plain spoken text.",
        "No question numbers, no option letters, no stage directions, no image descriptions.",
      ].join("\n");
    case "ielts_speaking_part3":
      return [
        "IELTS Speaking Part 3: Two-way discussion. Produce a SEED for a live examiner-led discussion of broader, more abstract questions thematically linked to the Part 2 cue-card topic.",
        "examinerPersona: a one-line description of the examiner voice/manner.",
        "openingQuestion: the first discussion question — an abstract, opinion-led question that develops the Part 2 theme to a societal/general level (e.g. 'Why do you think some places become popular with tourists?'). Plain spoken text.",
        "questionThemes: 4-6 short theme tags for deeper analytical questions the examiner may explore (e.g. 'tourism and economy', 'environmental impact', 'cultural change', 'the future'). Each a 1-4 word lowercase tag.",
        "Do NOT script the whole discussion — later questions are generated live in reaction to the candidate. No question numbers, no stage directions.",
      ].join("\n");
    case "dele_reading_matching":
      return [
        "DELE Comprensión de lectura — Matching (Tarea de relacionar). Write everything in Spanish.",
        "texts: 3 to 6 SHORT complete texts on a shared theme — either statements by different people OR short independent notices/adverts. Each has id (a single uppercase letter 'A','B','C',... in order) and content (2-4 sentences). No gaps, blanks, or missing-word markers anywhere in the texts.",
        "prompts: EXACTLY 6 statements (questions). Each has id (a number 1-6), statement (a short sentence describing something said in or true of exactly ONE text), and correctTextId (the id letter of that text).",
        "Single-answer check: each statement must match exactly ONE text and be clearly supported by that text's content (paraphrased, not copied verbatim). A text may be the correct answer for more than one statement, but every statement maps to exactly one text.",
        "Do not write question numbers, option letters, or the rubric inside any content field — the app renders them.",
      ].join("\n");
    case "dele_reading_gapped":
      return [
        "DELE Comprensión de lectura — Gapped text (completar el texto con párrafos). Write everything in Spanish.",
        `One coherent text of about ${readingWordTarget(exam)} words from which SIX paragraphs have been removed. The text MUST contain the exact placeholders [gap1] [gap2] [gap3] [gap4] [gap5] [gap6] where the removed paragraphs belong (square brackets only).`,
        "paragraphs: EXACTLY 7 candidate paragraphs, each with id (a single uppercase letter 'A'..'G') and content (the removed paragraph text). Six are the correct fits; one is a plausible distractor that fits nowhere.",
        "correctOrder: an array of 6 letters — the paragraph id that fills [gap1], [gap2], ... [gap6] in order.",
        "distractor: the single letter (A-G) of the paragraph that is NOT used.",
        "Single-answer check: each gap must have exactly one paragraph that fits via cohesion (reference words, connectors, continued ideas). The distractor must not fit any gap.",
      ].join("\n");
    case "dele_reading_cloze":
      return [
        "DELE Comprensión de lectura — Multiple-choice cloze (rellenar huecos con selección múltiple). Write everything in Spanish.",
        "One coherent text with EXACTLY 8 gaps, marked with the exact placeholders [gap1] through [gap8] (square brackets only). Test grammar and vocabulary appropriate to the level: prepositions, connectors, verb forms, collocations, and lexical choice.",
        "options: for each gap (gap1..gap8) an array of EXACTLY 4 Spanish answer options.",
        "correctAnswers: for each gap (gap1..gap8) the single correct option string, copied EXACTLY from that gap's options.",
        "Single-answer check: only one option per gap may fit grammatically AND semantically in context; the other three must be plausible but wrong. Each correct answer must be present verbatim among that gap's 4 options.",
        "MANDATORY distractor check on EACH gap before output: read the full sentence with each wrong option in the gap. If a wrong option produces a defensible Spanish sentence, REPLACE it with one that is clearly wrong (wrong gender/number agreement, wrong preposition for the collocation, wrong verb form, or wrong meaning). Never let two options both be acceptable.",
        "Every gap must be LOCKED by an objective anchor: a fixed expression (llevar a cabo, tener en cuenta), a required preposition (depender DE, consistir EN), gender/number agreement, or a required verb form or mood — NEVER a loose stylistic choice between near-synonymous connectors or verbs (si bien/aunque, acudir/ir) where both read naturally. If two options could both be defended, rewrite the sentence or test a different point.",
      ].join("\n");
    case "dele_listening_mcq":
      return [
        "DELE Comprensión auditiva — Multiple Choice. Write everything in Spanish.",
        "Produce ONE recording: either a single-speaker Spanish monologue (an announcement, a talk, a message) OR a dialogue between 2-3 speakers. Roughly 250-450 spoken words in total.",
        "speakers: 1 to 3, each with id ('S1', 'S2', 'S3') and a Spanish role naming the persona (e.g. 'una locutora de radio', 'un cliente', 'una guía turística'). Use 1 for a monologue, 2-3 for a dialogue.",
        "lines: the recording as ordered turns, each with speakerId and plain spoken Spanish text. No stage directions and no speaker labels inside the text — it is read aloud by a speech synthesizer.",
        "questions: EXACTLY 6 multiple-choice questions in Spanish, IN THE ORDER the answers arise. Each tests gist, detail, opinion, attitude, or a speaker's main point.",
        "Each question has: question (the Spanish stem); options (3 or 4 plausible Spanish answer strings with NO leading 'A.'/'B.' labels); correctAnswer (exactly equal to the one correct option string).",
        "All options must be grammatically and semantically plausible; only one is supported by what is said. Distractors should reflect partially-correct or tempting misreadings of the recording.",
      ].join("\n");
    case "dele_listening_matching":
      return [
        "DELE Comprensión auditiva — Matching (relacionar). Write everything in Spanish.",
        "Choose ONE shared theme (e.g. 'personas hablando de un viaje memorable', 'gente describiendo su trabajo ideal').",
        "options: exactly 8 short Spanish statements (A-H), each one possible answer to the theme. Write them as plain statements with no leading 'A.' / 'B.' labels.",
        "extracts: exactly 5 short Spanish monologues, each a DIFFERENT speaker giving their own take on the theme (about 20-35 seconds, ~55-80 words each).",
        "For each extract provide: id ('extract1'..'extract5'); speaker (id 'S1' and a Spanish role describing the persona); lines (ordered turns with speakerId and plain spoken Spanish text, no stage directions, no speaker labels in the text); correctOption (the single letter A-H of the option that best matches THIS speaker).",
        "Exactly 5 of the 8 options are correct (one per speaker, each used once); the other 3 are plausible distractors that are never the best match for any speaker. No two speakers may share the same correctOption.",
        "Each monologue must clearly support its matched option through what the speaker says, without quoting the option text verbatim.",
      ].join("\n");
    case "dele_speaking_monologo":
      return [
        "DELE Expresión oral — Tarea 1 (monólogo). Produce a SEED for a live spoken monologue. Write everything in Spanish.",
        "topicCard: the topic/proposal the candidate presents and argues, in Spanish (e.g. 'Las ventajas y desventajas del teletrabajo.').",
        "bulletPrompts: 3 to 4 short Spanish guiding points the candidate should cover (noun phrases, not full sentences; e.g. 'ventajas para el trabajador', 'efectos en la vida familiar', 'su opinión personal').",
        "roundOffQuestion: ONE short Spanish follow-up question the examiner asks after the monologue (e.g. '¿Le gustaría a usted teletrabajar?').",
        "No question numbers, no option letters, no stage directions, no image descriptions. The candidate speaks uninterrupted for a couple of minutes.",
      ].join("\n");
    case "dele_speaking_photo":
      return [
        "DELE Expresión oral — Tarea 2 (descripción de una fotografía). Produce a SEED for a photo-description long turn. Write everything in Spanish.",
        "theme: a single everyday Spanish-language theme a photograph can illustrate (e.g. 'una comida familiar', 'gente en un mercado').",
        "imagePrompts: EXACTLY ONE scene description for the photograph — a simple, real-world, describable everyday situation with people doing ordinary activities. No text/words in the image, no logos, no famous or real people, nothing sensitive.",
        "longTurnInstruction: the examiner's read-aloud instruction in Spanish, asking the candidate to describe the photo and imagine the situation (e.g. 'Describa la fotografía: las personas, el lugar y qué cree que está pasando.').",
        "followUpQuestion: one short Spanish question the examiner asks after the description (e.g. '¿Le gusta a usted este tipo de situaciones? ¿Por qué?').",
        "No question numbers, no stage directions, no option letters.",
      ].join("\n");
    case "delf_reading_mcq":
      return [
        "DELF Compréhension des écrits — QCM. Write everything in French.",
        `One complete French text of about ${readingWordTarget(exam)} words (an article, a notice, or a short factual document) and 6 multiple-choice questions. No gaps, blanks, or missing-word markers anywhere in the text.`,
        "questions: EXACTLY 6 questions in French, each with id ('q1'..'q6'), a prompt (the question stem in French), options (4 plausible French answer strings with NO leading 'A.'/'B.' labels), and correctAnswer (exactly equal to the one correct option string).",
        "Single-answer check: only one option per question is supported by the text; the other three are plausible but wrong (a detail not stated, an over-generalisation, or a contradiction). Test detail, inference, tone, purpose, or vocabulary in context.",
      ].join("\n");
    case "delf_reading_matching":
      return [
        "DELF Compréhension des écrits — Associer (match texts to statements). Write everything in French.",
        "texts: 3 to 6 SHORT complete French texts on a shared theme — statements by different people OR short independent notices. Each has id (a single uppercase letter 'A','B','C',… in order) and content (2-4 sentences). No gaps or missing-word markers.",
        "prompts: EXACTLY 6 statements. Each has id (a number 1-6), statement (a short French sentence describing something said in or true of exactly ONE text), and correctTextId (the id letter of that text).",
        "Single-answer check: each statement matches exactly ONE text and is clearly supported by that text (paraphrased, not copied verbatim). A text may answer more than one statement, but every statement maps to exactly one text.",
        "Do not write question numbers, option letters, or the rubric inside any content field — the app renders them.",
      ].join("\n");
    case "delf_listening_mcq":
      return [
        "DELF Compréhension de l'oral — QCM. Write everything in French.",
        "Produce ONE recording: either a single-speaker French monologue (an announcement, a talk, a message) OR a dialogue between 2-3 speakers. Roughly 250-450 spoken words in total.",
        "speakers: 1 to 3, each with id ('S1','S2','S3') and a French role naming the persona (e.g. 'une journaliste', 'un client', 'une guide touristique'). Use 1 for a monologue, 2-3 for a dialogue.",
        "lines: the recording as ordered turns, each with speakerId and plain spoken French text. No stage directions, no speaker labels inside the text — it is read aloud by a speech synthesizer.",
        "questions: EXACTLY 6 multiple-choice questions in French, IN THE ORDER the answers arise. Each tests gist, detail, opinion, attitude, or a speaker's main point.",
        "Each question has: question (the French stem); options (3 or 4 plausible French answer strings with NO leading 'A.'/'B.' labels); correctAnswer (exactly equal to the one correct option string).",
        "All options must be grammatically and semantically plausible; only one is supported by what is said. Distractors should reflect partially-correct or tempting misreadings of the recording.",
      ].join("\n");
    case "toefl_listening_mcq":
      return [
        "TOEFL iBT Listening — multiple choice. Write everything in standard American English.",
        "Produce ONE recording: either an academic LECTURE (a single professor speaking, optionally with one brief student question) OR a campus CONVERSATION between 2-3 people (a student with an advisor, librarian, professor, or administrator). Roughly 350-550 spoken words in total.",
        "speakers: 1 to 3, each with id ('S1','S2','S3') and a role naming the persona (e.g. 'professor', 'student', 'academic advisor', 'librarian'). Use 1 for a lecture, 2-3 for a conversation.",
        "lines: the recording as ordered turns, each with speakerId and plain spoken English text. Use natural lecture/conversation features (a digression, a clarifying question, an example). No stage directions, no speaker labels inside the text — it is read aloud by a speech synthesizer.",
        "questions: EXACTLY 6 multiple-choice questions IN THE ORDER the answers arise. Mix the TOEFL listening types: gist-content ('what is the lecture mainly about'), gist-purpose ('why does the student come to the office'), detail, function ('why does the professor say X'), attitude, and connecting-content (organization or inference).",
        "Each question has: question (the stem); options (3 or 4 plausible answer strings with NO leading 'A.'/'B.' labels); correctAnswer (exactly equal to the one correct option string).",
        "All options must be grammatically and semantically plausible; only one is supported by what is said. Distractors should reflect partially-correct or tempting misreadings of the recording.",
      ].join("\n");
    case "delf_listening_matching":
      return [
        "DELF Compréhension de l'oral — Associer (relier). Write everything in French.",
        "Choose ONE shared theme (e.g. 'des personnes parlant d'un voyage mémorable', 'des gens décrivant leur métier idéal').",
        "options: exactly 8 short French statements (A-H), each one possible answer to the theme. Write them as plain statements with no leading 'A.' / 'B.' labels.",
        "extracts: exactly 5 short French monologues, each a DIFFERENT speaker giving their own take on the theme (about 20-35 seconds, ~55-80 words each).",
        "For each extract provide: id ('extract1'..'extract5'); speaker (id 'S1' and a French role describing the persona); lines (ordered turns with speakerId and plain spoken French text, no stage directions, no speaker labels in the text); correctOption (the single letter A-H of the option that best matches THIS speaker).",
        "Exactly 5 of the 8 options are correct (one per speaker, each used once); the other 3 are plausible distractors that are never the best match for any speaker. No two speakers may share the same correctOption.",
        "Each monologue must clearly support its matched option through what the speaker says, without quoting the option text verbatim.",
      ].join("\n");
    case "delf_speaking_monologue":
      return [
        "DELF Production orale — Monologue suivi. Produce a SEED for a live spoken monologue. Write everything in French.",
        "topicCard: the topic/proposal the candidate presents and argues, in French (e.g. 'Les avantages et les inconvénients du télétravail.').",
        "bulletPrompts: 3 to 4 short French guiding points to cover (noun phrases, not full sentences; e.g. 'avantages pour le salarié', 'effets sur la vie de famille', 'votre opinion personnelle').",
        "roundOffQuestion: ONE short French follow-up question the examiner asks after the monologue (e.g. 'Aimeriez-vous télétravailler ?').",
        "No question numbers, no option letters, no stage directions, no image descriptions. The candidate speaks uninterrupted for a couple of minutes.",
      ].join("\n");
    case "delf_speaking_interaction":
      return [
        "DELF Production orale — Exercice en interaction. Produce a SEED for a live examiner-led discussion. Write everything in French.",
        "examinerPersona: a one-line description of the examiner voice/manner (e.g. 'un examinateur du DELF, calme et bienveillant').",
        "openingQuestion: the first discussion question — an open, opinion-led question on an everyday or general theme (e.g. 'Pensez-vous qu'il est important de pratiquer une activité sportive ? Pourquoi ?'). Plain spoken French.",
        "questionThemes: 4-6 short French theme tags the examiner may explore (e.g. 'la santé', 'les loisirs', 'la vie en ville', 'les projets d'avenir'). Each a 1-4 word lowercase tag.",
        "Do NOT script the whole discussion — later questions are generated live in reaction to the candidate. No question numbers, no stage directions.",
      ].join("\n");
    case "goethe_reading_mcq":
      return [
        "Goethe-Zertifikat Lesen — Multiple Choice. Write everything in German.",
        `One complete German text of about ${readingWordTarget(exam)} words (an article, a notice, or a short factual document) and 6 multiple-choice questions. No gaps, blanks, or missing-word markers anywhere in the text.`,
        "questions: EXACTLY 6 questions in German, each with id ('q1'..'q6'), a prompt (the question stem in German), options (4 plausible German answer strings with NO leading 'A.'/'B.' labels), and correctAnswer (exactly equal to the one correct option string).",
        "Single-answer check: only one option per question is supported by the text; the other three are plausible but wrong (a detail not stated, an over-generalisation, or a contradiction). Test detail, inference, tone, purpose, or vocabulary in context.",
      ].join("\n");
    case "goethe_reading_matching":
      return [
        "Goethe-Zertifikat Lesen — Zuordnen (match texts to statements). Write everything in German.",
        "texts: 3 to 6 SHORT complete German texts on a shared theme — statements by different people OR short independent notices. Each has id (a single uppercase letter 'A','B','C',… in order) and content (2-4 sentences). No gaps or missing-word markers.",
        "prompts: EXACTLY 6 statements. Each has id (a number 1-6), statement (a short German sentence describing something said in or true of exactly ONE text), and correctTextId (the id letter of that text).",
        "Single-answer check: each statement matches exactly ONE text and is clearly supported by that text (paraphrased, not copied verbatim). A text may answer more than one statement, but every statement maps to exactly one text.",
        "Do not write question numbers, option letters, or the rubric inside any content field — the app renders them.",
      ].join("\n");
    case "goethe_listening_mcq":
      return [
        "Goethe-Zertifikat Hören — Multiple Choice. Write everything in German.",
        "Produce ONE recording: either a single-speaker German monologue (an announcement, a talk, a message) OR a dialogue between 2-3 speakers. Roughly 250-450 spoken words in total.",
        "speakers: 1 to 3, each with id ('S1','S2','S3') and a German role naming the persona (e.g. 'eine Journalistin', 'ein Kunde', 'eine Reiseleiterin'). Use 1 for a monologue, 2-3 for a dialogue.",
        "lines: the recording as ordered turns, each with speakerId and plain spoken German text. No stage directions, no speaker labels inside the text — it is read aloud by a speech synthesizer.",
        "questions: EXACTLY 6 multiple-choice questions in German, IN THE ORDER the answers arise. Each tests gist, detail, opinion, attitude, or a speaker's main point.",
        "Each question has: question (the German stem); options (3 or 4 plausible German answer strings with NO leading 'A.'/'B.' labels); correctAnswer (exactly equal to the one correct option string).",
        "All options must be grammatically and semantically plausible; only one is supported by what is said. Distractors should reflect partially-correct or tempting misreadings of the recording.",
      ].join("\n");
    case "goethe_listening_matching":
      return [
        "Goethe-Zertifikat Hören — Zuordnen. Write everything in German.",
        "Choose ONE shared theme (e.g. 'Menschen erzählen von einer unvergesslichen Reise', 'Leute beschreiben ihren Traumberuf').",
        "options: exactly 8 short German statements (A-H), each one possible answer to the theme. Write them as plain statements with no leading 'A.' / 'B.' labels.",
        "extracts: exactly 5 short German monologues, each a DIFFERENT speaker giving their own take on the theme (about 20-35 seconds, ~55-80 words each).",
        "For each extract provide: id ('extract1'..'extract5'); speaker (id 'S1' and a German role describing the persona); lines (ordered turns with speakerId and plain spoken German text, no stage directions, no speaker labels in the text); correctOption (the single letter A-H of the option that best matches THIS speaker).",
        "Exactly 5 of the 8 options are correct (one per speaker, each used once); the other 3 are plausible distractors that are never the best match for any speaker. No two speakers may share the same correctOption.",
        "Each monologue must clearly support its matched option through what the speaker says, without quoting the option text verbatim.",
      ].join("\n");
    case "goethe_speaking_monolog":
      return [
        "Goethe-Zertifikat Sprechen — Monolog (ein Thema präsentieren). Produce a SEED for a live spoken monologue. Write everything in German.",
        "topicCard: the topic/proposal the candidate presents and argues, in German (e.g. 'Vor- und Nachteile der Arbeit im Homeoffice.').",
        "bulletPrompts: 3 to 4 short German guiding points to cover (noun phrases, not full sentences; e.g. 'Vorteile für Arbeitnehmer', 'Auswirkungen auf das Familienleben', 'Ihre persönliche Meinung').",
        "roundOffQuestion: ONE short German follow-up question the examiner asks after the monologue (e.g. 'Würden Sie gern im Homeoffice arbeiten?').",
        "No question numbers, no option letters, no stage directions, no image descriptions. The candidate speaks uninterrupted for a couple of minutes.",
      ].join("\n");
    case "goethe_speaking_interaction":
      return [
        "Goethe-Zertifikat Sprechen — Gespräch. Produce a SEED for a live examiner-led discussion. Write everything in German.",
        "examinerPersona: a one-line description of the examiner voice/manner (e.g. 'eine Prüferin des Goethe-Instituts, ruhig und freundlich').",
        "openingQuestion: the first discussion question — an open, opinion-led question on an everyday or general theme (e.g. 'Finden Sie es wichtig, regelmäßig Sport zu treiben? Warum?'). Plain spoken German.",
        "questionThemes: 4-6 short German theme tags the examiner may explore (e.g. 'die Gesundheit', 'die Freizeit', 'das Leben in der Stadt', 'die Zukunftspläne'). Each a 1-4 word lowercase tag.",
        "Do NOT script the whole discussion — later questions are generated live in reaction to the candidate. No question numbers, no stage directions.",
      ].join("\n");
  }
}

// Feed the exact Cambridge surface conventions (heading, official rubric,
// question-number range, marks) into the generation prompt so the content is
// shaped to the authentic task framing. The app's renderer adds the actual
// numbering/headings/rubrics, so the model must NOT bake them into the JSON.
function surfaceConventions(part: PartId) {
  const range = PART_QUESTION_RANGE[part];
  const rubric = PART_INSTRUCTIONS[part];
  return [
    "Surface conventions for this part (shape the content to match the authentic paper):",
    `- Part heading: ${rubric.heading}`,
    `- Official rubric the candidate sees: "${rubric.instruction}"`,
    `- In the real paper this part occupies questions ${range.start}-${range.end} (${range.marks}).`,
    "Match this exact task framing, item count, option count, and rubric wording when writing the content.",
    "Do NOT write question numbers, the part heading, the rubric text, option letters (A./B./C./D.), or a worked example (0) inside any JSON string field. The app renders all numbering, headings, rubrics, labels, and the example. Output only the content fields the JSON contract defines.",
  ].join("\n");
}

export interface BuildPromptOptions {
  excludeTitles?: string[];
  excludeTopics?: string[];
  genre?: WritingGenre;
  focusTags?: string[];
  // Optional teacher-owned constraints for a private draft. Kept separate from
  // learner personalization so feedback from a rejected version cannot leak
  // into ordinary practice generation.
  teacherGuidance?: string;
}

export function buildPrompt(exam: Exam, part: PartId, options: BuildPromptOptions = {}) {
  const {
    excludeTitles = [],
    excludeTopics = [],
    genre,
    focusTags = [],
    teacherGuidance,
  } = options;
  const requiredType = exerciseTypeByPart[part];
  const responseSchema = JSON.stringify(schemaByPart[part], null, 2);
  const writing = isWritingPart(part);
  // Speaking seeds are conversational, not written items with question numbers —
  // skip the written-paper surface conventions and the anti-detection passage
  // rules (both meaningless for a spoken interview/long-turn frame). Uses the
  // shared slug helper so IELTS speaking parts (ielts_speaking_*) are covered too
  // (a `startsWith("speaking_part")` prefix gate would miss them — KTD8).
  const speaking = isSpeakingSlug(part);
  const ieltsSpeaking = part.startsWith("ielts_speaking_");
  const skipPaperFraming = writing || speaking;
  // One real example per part, grounding the format. IELTS speaking/reading/
  // listening use their own task-type exemplars; Cambridge speaking uses the FCE
  // ones (empty for any part without an exemplar).
  // Goethe parts resolve FIRST (before the generic `speaking` branch, which
  // would otherwise serve goethe_speaking_* the English FCE exemplars — the
  // dele_/delf_ lesson).
  const exemplar = part.startsWith("goethe_")
    ? goetheExemplarBlock(exam, part)
    : ieltsSpeaking
    ? ieltsSpeakingExemplarBlock(part)
    : part.startsWith("dele_speaking_")
      ? deleSpeakingExemplarBlock(exam, part)
      : part.startsWith("delf_speaking_")
        ? delfSpeakingExemplarBlock(exam, part)
        : part.startsWith("toefl_speaking_")
          ? toeflExemplarBlock(part)
          : speaking
            ? speakingExemplarBlock(part)
            : part.startsWith("ielts_reading_")
              ? ieltsReadingExemplarBlock(part)
              : part.startsWith("dele_reading_")
                ? deleReadingExemplarBlock(exam, part)
                : part.startsWith("delf_reading_")
                  ? delfReadingExemplarBlock(exam, part)
                  : part.startsWith("toefl_reading_") || part.startsWith("toefl_listening_")
                    ? toeflExemplarBlock(part)
                    : part.startsWith("ielts_listening_")
                      ? ieltsListeningExemplarBlock(part)
                      : part.startsWith("dele_listening_")
                        ? deleListeningExemplarBlock(exam, part)
                        : part.startsWith("delf_listening_")
                          ? delfListeningExemplarBlock(exam, part)
                          : "";
  // One real task per writing type, grounding the format (empty for exams/parts
  // without an exemplar, e.g. IELTS Academic Task 1).
  const writingExemplar =
    writing && (exam === "IELTS_A" || exam === "IELTS_GT")
      ? ieltsWritingExemplarBlock(exam, part)
      : writing && examLanguage(exam) === "es"
        ? deleWritingExemplarBlock(exam, part)
        : writing && examLanguage(exam) === "fr"
          ? delfWritingExemplarBlock(exam, part)
          : writing && examLanguage(exam) === "de"
            ? goetheExemplarBlock(exam, part)
            : writing && exam === "TOEFL"
              ? toeflExemplarBlock(part)
              : "";

  // Content-language directive (empty for English exams ⇒ identical prompt; a
  // non-English exam like DELE/DELF injects its "write everything in {language}"
  // rule from the language profile).
  const languageDirective = languageProfile(exam).contentDirective ?? "";

  return `${roleFor(exam)}${languageDirective}

Exam level:
${calibration(exam)}

Task:
${partInstructions(part, exam, genre)}
${exemplar}${writingExemplar}
${skipPaperFraming ? "" : `\n${surfaceConventions(part)}\n`}
Required discriminator values:
- type must be exactly "${requiredType}"
- exam must be exactly "${exam}"${
    writing && genre
      ? `\n- genre must be exactly "${genre}"`
      : ""
  }

JSON contract:
${responseSchema}

Do not output the JSON contract itself. Output one finished exercise object that satisfies it.

${universalConstraints}
${writing ? writingConstraints : ""}

${exclusions(excludeTitles, excludeTopics)}${focusTagsBlock(focusTags)}
${teacherGuidance ? `Teacher draft requirements:\n${teacherGuidance.trim()}\n` : ""}

${skipPaperFraming ? "" : antiDetectionHardening}

Return strict JSON only.`;
}
