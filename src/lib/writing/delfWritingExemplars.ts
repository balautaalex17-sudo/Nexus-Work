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
};

/**
 * The exemplar block appended to a DELF writing generation prompt. Returns "" for
 * parts without an exemplar so callers can append unconditionally.
 */
export function delfWritingExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELF_WRITING_EXEMPLARS[`${exam}_${part}`] ?? DELF_WRITING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Voici UN exemple du format de cette tâche de Production écrite du DELF. Copiez son FORMAT et son registre, mais rédigez un énoncé COMPLÈTEMENT NOUVEAU sur un sujet DIFFÉRENT. Ne réutilisez ni son sujet, ni son contenu. Écrivez seulement l'énoncé de la tâche, jamais la réponse modèle.",
    "--- DÉBUT DE L'EXEMPLE ---",
    exemplar,
    "--- FIN DE L'EXEMPLE ---",
  ].join("\n");
}
