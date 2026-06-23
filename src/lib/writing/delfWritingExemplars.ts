import type { Exam, PartId } from "@/lib/exercises/types";

// One representative DELF example per French writing task, in the authentic DELF
// Production écrite format. Injected into the generation prompt (the task BRIEF,
// not a model answer) so generated briefs match the real framing. The model copies
// the FORMAT and writes a brand-new brief on a DIFFERENT topic. Mirrors the DELE
// writing exemplars; DELF writing reuses the shared writing path with French specs.

// Keyed by `part` (default, B1/B2) OR `${exam}_${part}` (level override, U5).
export const DELF_WRITING_EXEMPLARS: Record<string, string> = {
  writing_part1: [
    "EXEMPLE de Tâche 1 (courrier / message à partir d'une situation) :",
    "taskContext: « Vous avez reçu ce message d'un ami français : » suivi d'un court message (3-4 lignes) qui demande un conseil ou une information (par ex. un ami qui veut visiter votre région et demande quoi faire).",
    'taskPoints: ["saluer et réagir à sa nouvelle", "répondre à ses questions", "faire une proposition", "prendre congé"]',
    "prompt: la consigne complète qui demande d'écrire un message de réponse dans un nombre de mots donné, avec un registre adapté.",
    "RÈGLE montrée : la tâche donne une situation (le message reçu) et demande une RÉPONSE écrite couvrant plusieurs points. N'écrivez pas la réponse modèle ; écrivez seulement l'énoncé de la tâche. Tout en français.",
  ].join("\n"),

  writing_part2: [
    "EXEMPLE de Tâche 2 (essai / prise de position) :",
    "taskContext: un court énoncé qui pose un sujet de société (par ex. « De plus en plus de gens font leurs achats sur Internet. ») et parfois une situation déclenchante.",
    "prompt: la consigne qui demande de rédiger un texte argumenté exposant les avantages et les inconvénients ainsi que l'opinion personnelle du candidat, dans un nombre de mots donné.",
    'taskPoints: ["présenter le sujet", "exposer des arguments pour et contre", "donner et justifier son opinion", "conclure"]',
    "RÈGLE montrée : la tâche demande un texte structuré d'opinion avec des connecteurs et un registre adapté. N'écrivez pas le texte modèle ; écrivez seulement l'énoncé. Tout en français.",
  ].join("\n"),

  // ── A1 (très basique : notes et messages très courts) ──
  DELF_A1_writing_part1: [
    "EXEMPLE de Tâche 1 (A1 — note ou message très bref) :",
    "taskContext : « Un ami vous a écrit ce message : » suivi de 2-3 phrases très simples (par ex. « C'est mon anniversaire demain. Tu viens chez moi à six heures ? »).",
    'taskPoints : ["dire si vous venez ou non", "remercier", "poser une question simple (quoi apporter)"]',
    "RÈGLE montrée : la tâche demande une réponse TRÈS courte (25-45 mots) avec des phrases simples au présent. Écrivez seulement l'énoncé, en français très basique.",
  ].join("\n"),
  DELF_A1_writing_part2: [
    "EXEMPLE de Tâche 2 (A1 — texte personnel très simple) :",
    "taskContext : un thème très concret et personnel (par ex. « Votre journée habituelle » ou « Votre plat préféré »).",
    'taskPoints : ["dire ce que vous faites / ce que vous aimez", "quand ou avec qui", "une phrase finale simple"]',
    "RÈGLE montrée : la tâche demande un texte très bref (30-55 mots) avec des phrases courtes, au présent et un vocabulaire de base. Écrivez seulement l'énoncé, en français très basique.",
  ].join("\n"),

  // ── A2 (basique : messages et textes personnels simples) ──
  DELF_A2_writing_part1: [
    "EXEMPLE de Tâche 1 (A2 — lettre ou courriel personnel bref) :",
    "taskContext : « Vous avez reçu ce courriel d'un ami : » suivi d'un message simple (3-4 lignes) qui invite ou demande une information.",
    'taskPoints : ["saluer et réagir", "répondre à la question", "proposer quelque chose", "prendre congé"]',
    "RÈGLE montrée : réponse brève (40-70 mots) avec salutation et formule de fin, présent et passé composé, connecteurs simples (et, mais, parce que). Écrivez seulement l'énoncé, en français de niveau A2.",
  ].join("\n"),
  DELF_A2_writing_part2: [
    "EXEMPLE de Tâche 2 (A2 — texte sur des expériences ou des projets) :",
    "taskContext : un thème quotidien (par ex. « Vos dernières vacances » ou « Ce que vous ferez le week-end prochain »).",
    'taskPoints : ["raconter l\'expérience ou le projet", "donner des détails simples", "une opinion de base"]',
    "RÈGLE montrée : texte simple (60-90 mots) avec passé composé ou futur proche et connecteurs simples. Écrivez seulement l'énoncé, en français de niveau A2.",
  ].join("\n"),

  // ── C1 (avancé : textes formels et essais argumentés) ──
  DALF_C1_writing_part1: [
    "EXEMPLE de Tâche 1 (DALF C1 — texte formel / synthèse à partir d'un document) :",
    "taskContext : un document relativement long (un courriel formel, un article ou une réclamation) dont le candidat doit sélectionner et reformuler l'information pertinente.",
    'taskPoints : ["répondre à l\'objectif formel", "sélectionner et reformuler les données du document", "garder un registre formel et cohérent"]',
    "RÈGLE montrée : la tâche exige un texte formel (200-250 mots) avec reformulation, cohésion et précision lexicale de niveau C1. Écrivez seulement l'énoncé, en français de niveau C1.",
  ].join("\n"),
  DALF_C1_writing_part2: [
    "EXEMPLE de Tâche 2 (DALF C1 — essai argumenté) :",
    "taskContext : un énoncé qui pose un sujet de société ou abstrait, parfois avec de brèves données (par ex. « L'intelligence artificielle menace-t-elle vraiment l'emploi ? »).",
    'taskPoints : ["poser la question", "développer des arguments avec nuances et contre-arguments", "conclure par une position raisonnée"]',
    "RÈGLE montrée : essai argumenté (200-250 mots) avec connecteurs variés, nuances et registre formel. Écrivez seulement l'énoncé, en français de niveau C1.",
  ].join("\n"),

  // ── C2 (maîtrise : textes complexes à partir de plusieurs sources) ──
  DALF_C2_writing_part1: [
    "EXEMPLE de Tâche 1 (DALF C2 — texte intégrant plusieurs sources) :",
    "taskContext : deux sources brèves ou plus (un extrait d'article et des données, ou deux opinions opposées) que le candidat doit intégrer et confronter dans un texte au but précis.",
    'taskPoints : ["intégrer et confronter l\'information des sources", "remplir un objectif communicatif précis", "démontrer une maîtrise du registre et un lexique riche"]',
    "RÈGLE montrée : texte (200-250 mots) qui synthétise plusieurs sources avec une cohésion parfaite et un lexique précis de niveau C2. Écrivez seulement l'énoncé, en français de niveau C2.",
  ].join("\n"),
  DALF_C2_writing_part2: [
    "EXEMPLE de Tâche 2 (DALF C2 — essai d'opinion ou appréciation critique) :",
    "taskContext : un thème abstrait ou polémique qui exige une appréciation critique (par ex. « L'industrie du bien-être tient-elle réellement ses promesses ? »).",
    'taskPoints : ["formuler une thèse nuancée", "argumenter avec solidité, ironie ou implicite le cas échéant", "conclure avec une maîtrise totale"]',
    "RÈGLE montrée : essai (250-300 mots) avec une argumentation solide, des nuances et une maîtrise totale du registre et de la cohésion de niveau C2. Écrivez seulement l'énoncé, en français de niveau C2.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a DELF writing generation prompt. Returns "" for
 * parts without an exemplar so callers can append unconditionally.
 */
export function delfWritingExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELF_WRITING_EXEMPLARS[`${exam}_${part}`] ?? DELF_WRITING_EXEMPLARS[part];
  if (!exemplar) return "";
  const diploma = exam.startsWith("DALF_") ? "DALF" : "DELF";
  return [
    "",
    `Voici UN exemple du format de cette tâche de Production écrite du ${diploma}. Copiez son FORMAT et son registre, mais rédigez un énoncé COMPLÈTEMENT NOUVEAU sur un sujet DIFFÉRENT. Ne réutilisez ni son sujet, ni son contenu. Écrivez seulement l'énoncé de la tâche, jamais la réponse modèle.`,
    "--- DÉBUT DE L'EXEMPLE ---",
    exemplar,
    "--- FIN DE L'EXEMPLE ---",
  ].join("\n");
}
