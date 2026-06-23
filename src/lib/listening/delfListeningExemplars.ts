import type { Exam, PartId } from "@/lib/exercises/types";

// One representative DELF example per French listening task type, with a short
// tapescript so the model sees how the answers are spoken. Injected into the
// generation prompt so generated tasks match the real format and stay valid —
// above all that MC questions have exactly one defensible answer and that each
// matching speaker supports exactly one option. The model copies the FORMAT and
// writes a brand-new recording on a DIFFERENT topic. Mirrors the DELE exemplars.

// Keyed by `part` (default, B1/B2) OR `${exam}_${part}` (level override, U5).
export const DELF_LISTENING_EXEMPLARS: Record<string, string> = {
  delf_listening_mcq: [
    "ENREGISTREMENT (un monologue ou un dialogue en français ; ici abrégé) :",
    'Présentatrice : « La bibliothèque est ouverte du mardi au samedi. Elle ferme le dimanche et le lundi. »',
    'Présentatrice : « L\'inscription est gratuite pour les étudiants ; les autres adultes paient dix euros par an. »',
    "QUESTION (exactement une option défendable) :",
    '- question: "Quand la bibliothèque est-elle fermée ?"',
    '  options: ["Le dimanche et le lundi", "Le samedi", "Les jours fériés seulement"]',
    '  correctAnswer: "Le dimanche et le lundi"',
    "RÈGLE montrée : la réponse est REFORMULÉE, pas citée mot pour mot ; les distracteurs sont mentionnés ou suggérés dans l'enregistrement mais NE sont PAS la réponse. Une seule option s'appuie sur ce qui est dit. Écrivez 6 questions pour la tâche complète et variez la position de la bonne réponse.",
  ].join("\n"),

  delf_listening_matching: [
    "THÈME commun : des personnes expliquent pourquoi elles ont choisi leur métier.",
    "OPTIONS (8 énoncés A-H ; ici abrégé) :",
    '- A : « A suivi l\'exemple d\'un parent. »   - B : « A découvert sa vocation par hasard. »   - C : « A choisi pour aider les autres. »',
    "EXTRAITS (5 monologues, chacun d'une personne différente ; ici 1 abrégé) :",
    'extract1 — Jeune femme : « Au lycée, j\'ai fait un stage dans un hôpital et, en voyant les infirmières, j\'ai su tout de suite que je voulais soigner les gens. » → correctOption: "C"',
    "RÈGLE montrée : 5 des 8 options sont correctes (une par personne, chacune une seule fois) ; les 3 autres sont des distracteurs qui ne conviennent jamais mieux. Chaque monologue appuie son option par ce qu'il dit, sans citer l'option mot pour mot. Aucune lettre ne se répète entre les extraits. Écrivez 5 extraits et 8 options pour la tâche complète.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a DELF listening generation prompt. Returns ""
 * for parts without an exemplar so callers can append unconditionally.
 */
export function delfListeningExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELF_LISTENING_EXEMPLARS[`${exam}_${part}`] ?? DELF_LISTENING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Voici UN exemple réel de ce type de tâche du DELF. Copiez son FORMAT, son registre, ses règles et son nombre d'éléments, mais rédigez un enregistrement COMPLÈTEMENT NOUVEAU sur un sujet DIFFÉRENT. Ne réutilisez ni son sujet, ni sa formulation, ni son contenu.",
    "--- DÉBUT DE L'EXEMPLE ---",
    exemplar,
    "--- FIN DE L'EXEMPLE ---",
  ].join("\n");
}
