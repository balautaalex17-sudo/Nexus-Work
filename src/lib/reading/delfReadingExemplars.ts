import type { Exam, PartId } from "@/lib/exercises/types";

// One representative DELF example per French reading task type, in the authentic
// DELF format. Injected into the generation prompt so generated tasks match the
// real format and the rules that make them valid — above all that exactly one
// answer is defensible per item. The model is told to copy the FORMAT and write a
// brand-new item on a DIFFERENT topic, never to copy this content. Authored in-app
// (format-only, copyright-clean), mirroring the DELE/IELTS exemplars.

// Keyed by `part` (default, B1/B2) OR `${exam}_${part}` (level override, U5).
export const DELF_READING_EXEMPLARS: Record<string, string> = {
  delf_reading_mcq: [
    "TEXTE (un texte continu en français : article, lettre ou témoignage ; ici abrégé) :",
    "« Depuis dix ans, la commune encourage le vélo. De nouvelles pistes cyclables relient les quartiers au centre, et la mairie prête des vélos électriques aux habitants qui travaillent loin de chez eux. »",
    "QUESTIONS (6 questions ; pour chacune, EXACTEMENT une réponse est défendable d'après le texte) :",
    '- id "q1", prompt: "Que propose la mairie aux habitants qui travaillent loin ?"',
    '  options: ["Des vélos électriques en prêt", "Des billets de train gratuits", "Une voiture de service", "Un parking au centre"]',
    '  correctAnswer: "Des vélos électriques en prêt"',
    "RÈGLE montrée : la bonne réponse est REFORMULÉE, pas recopiée du texte ; les trois distracteurs sont plausibles mais contredits ou absents du texte. Une seule option s'appuie sur ce qui est écrit. Écrivez 6 questions pour la tâche complète et variez la position de la bonne réponse.",
  ].join("\n"),

  delf_reading_matching: [
    "TEXTES (3 à 6 courts textes complets, chacun avec un id de lettre A, B, C… ; ici abrégé) :",
    'A — Camille : « Je cherche un emploi proche de chez moi ; je veux pouvoir y aller à pied, même si le salaire est modeste. »',
    'B — Karim : « Pour moi, ce qui compte, c\'est d\'apprendre un métier ; j\'accepterais un poste mal payé s\'il y a une vraie formation. »',
    'C — Léa : « Je privilégie les horaires souples pour m\'occuper de mes enfants ; le télétravail serait idéal. »',
    "ÉNONCÉS (6 phrases ; chacune correspond à EXACTEMENT un texte) :",
    '- id 1, statement: "Cette personne donne la priorité à la proximité du travail.", correctTextId: "A"',
    '- id 2, statement: "Pour cette personne, le plus important est de se former.", correctTextId: "B"',
    "RÈGLE montrée : chaque énoncé s'appuie clairement sur UN seul texte (reformulé, non recopié). Un même texte peut convenir à plusieurs énoncés, mais chaque énoncé correspond à un seul. Écrivez 6 énoncés pour la tâche complète.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a DELF reading generation prompt. Returns "" for
 * parts without an exemplar so callers can append unconditionally.
 */
export function delfReadingExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELF_READING_EXEMPLARS[`${exam}_${part}`] ?? DELF_READING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Voici UN exemple réel de ce type de tâche du DELF. Copiez son FORMAT, son registre, ses règles et son nombre d'éléments, mais rédigez une tâche COMPLÈTEMENT NOUVELLE sur un sujet DIFFÉRENT. Ne réutilisez ni son sujet, ni sa formulation, ni son contenu.",
    "--- DÉBUT DE L'EXEMPLE ---",
    exemplar,
    "--- FIN DE L'EXEMPLE ---",
  ].join("\n");
}
