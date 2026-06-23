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

  // ── A1 : enregistrement très lent et simple, information concrète ──
  DELF_A1_delf_listening_mcq: [
    "ENREGISTREMENT (très court et simple, phrases au présent ; ici abrégé) :",
    'Locuteur : « Le magasin ouvre à neuf heures du matin et ferme à deux heures. »',
    "QUESTION (une seule option défendable, vocabulaire très basique) :",
    '- question: "À quelle heure ouvre le magasin ?"  options: ["À neuf heures", "À deux heures", "À sept heures"]  correctAnswer: "À neuf heures"',
    "RÈGLE montrée : phrases très courtes, données concrètes (heures, prix, lieux) ; la réponse est reformulée simplement. Écrivez 6 questions. Tout en français très basique (A1).",
  ].join("\n"),

  // ── A2 : enregistrement simple sur des thèmes quotidiens ──
  DELF_A2_delf_listening_mcq: [
    "ENREGISTREMENT (court, thèmes quotidiens, passé composé ; ici abrégé) :",
    'Locutrice : « Hier, je ne suis pas allée au cinéma parce que j\'étais fatiguée, alors je suis restée à la maison à regarder une série. »',
    "QUESTION (une seule option défendable) :",
    '- question: "Pourquoi est-elle restée à la maison ?"  options: ["Elle était fatiguée", "Il pleuvait beaucoup", "Elle n\'avait pas d\'argent"]  correctAnswer: "Elle était fatiguée"',
    "RÈGLE montrée : situation quotidienne avec une cause simple ; la réponse est reformulée et les distracteurs sont suggérés mais non confirmés. Écrivez 6 questions. Tout en français de niveau A2.",
  ].join("\n"),

  // ── C1 : enregistrement avec argumentation et implicite ──
  DALF_C1_delf_listening_mcq: [
    "ENREGISTREMENT (entretien ou débat avec nuances ; ici abrégé) :",
    'Experte : « Ce n\'est pas que l\'intelligence artificielle pense à notre place ; le problème, c\'est que nous lui déléguons des jugements sans en mesurer les angles morts. »',
    "QUESTION (exige d'inférer la position, pas une donnée littérale) :",
    '- question: "Que pense l\'experte de l\'intelligence artificielle ?"  options: ["Le risque tient à une délégation non réfléchie", "Elle remplace inévitablement le jugement humain", "Elle n\'a aucune utilité réelle"]  correctAnswer: "Le risque tient à une délégation non réfléchie"',
    "RÈGLE montrée : la réponse exige de saisir la nuance du locuteur ; les distracteurs sont des simplifications plausibles mais erronées. Écrivez 6 questions. Tout en français de niveau C1.",
  ].join("\n"),

  // ── C2 : enregistrement avec ironie, registre soutenu et implicite ──
  DALF_C2_delf_listening_mcq: [
    "ENREGISTREMENT (débat ou chronique parlée avec ironie et implicite ; ici abrégé) :",
    'Chroniqueur : « On nous promet la sérénité en trois étapes faciles… vendues séparément, abonnement reconductible, sérénité non garantie. »',
    "QUESTION (exige de saisir le ton ironique) :",
    '- question: "Quelle attitude le locuteur adopte-t-il ?"  options: ["Il raille avec ironie le commerce du bien-être", "Il recommande sincèrement ces méthodes", "Il rejette toute forme d\'introspection"]  correctAnswer: "Il raille avec ironie le commerce du bien-être"',
    "RÈGLE montrée : la réponse dépend de l'interprétation de l'ironie et de l'implicite ; les distracteurs prennent l'énoncé au pied de la lettre. Écrivez 6 questions. Tout en français de niveau C2.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a DELF listening generation prompt. Returns ""
 * for parts without an exemplar so callers can append unconditionally.
 */
export function delfListeningExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELF_LISTENING_EXEMPLARS[`${exam}_${part}`] ?? DELF_LISTENING_EXEMPLARS[part];
  if (!exemplar) return "";
  const diploma = exam.startsWith("DALF_") ? "DALF" : "DELF";
  return [
    "",
    `Voici UN exemple réel de ce type de tâche du ${diploma}. Copiez son FORMAT, son registre, ses règles et son nombre d'éléments, mais rédigez un enregistrement COMPLÈTEMENT NOUVEAU sur un sujet DIFFÉRENT. Ne réutilisez ni son sujet, ni sa formulation, ni son contenu.`,
    "--- DÉBUT DE L'EXEMPLE ---",
    exemplar,
    "--- FIN DE L'EXEMPLE ---",
  ].join("\n");
}
