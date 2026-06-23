import type { Exam, PartId } from "@/lib/exercises/types";

// One representative DELF example per French speaking task type, in the authentic
// DELF production orale format. Injected into the generation prompt so the
// generated SEED matches the real task framing. The model copies the FORMAT and
// writes a brand-new task on a DIFFERENT topic. Mirrors the DELE speaking
// exemplars; the seed is a frame for the live simulator, never a scripted
// conversation.

// Keyed by `part` (default, B1/B2) OR `${exam}_${part}` (level override, U5).
export const DELF_SPEAKING_EXEMPLARS: Record<string, string> = {
  delf_speaking_monologue: [
    "EXEMPLE de monologue suivi :",
    'topicCard: "Les transports en commun dans les villes."',
    'bulletPrompts: ["les avantages des transports en commun", "les problèmes dans votre ville", "ce que l\'on pourrait améliorer", "votre opinion personnelle"]',
    'roundOffQuestion: "Et vous, utilisez-vous souvent les transports en commun ? Pourquoi ?"',
    "RÈGLE montrée : le topicCard est un sujet général que le candidat présente et argumente sans interruption pendant quelques minutes ; les bulletPrompts sont de courts points de guidage (groupes de mots, pas des phrases complètes) ; la roundOffQuestion est une seule question brève de clôture. Tout en français.",
  ].join("\n"),

  delf_speaking_interaction: [
    "EXEMPLE d'exercice en interaction :",
    'examinerPersona: "Un examinateur cordial qui anime une discussion sur la vie quotidienne et pose des questions de relance pour faire développer les idées."',
    'openingQuestion: "Pensez-vous qu\'il soit important de cuisiner soi-même plutôt que d\'acheter des plats préparés ?"',
    'questionThemes: ["les habitudes alimentaires des jeunes", "le temps consacré à la cuisine", "le coût des plats préparés", "la transmission des recettes en famille"]',
    "RÈGLE montrée : l'examinateur mène un dialogue ; l'openingQuestion lance le thème et les questionThemes sont des axes que l'examinateur peut explorer. Le candidat donne son avis et le justifie à l'oral. Ce n'est PAS un dialogue scripté : c'est un cadre pour le simulateur. Tout en français.",
  ].join("\n"),

  // ── A1 : thème très concret et personnel, langue très simple ──
  DELF_A1_delf_speaking_monologue: [
    "EXEMPLE de monologue (A1) :",
    'topicCard: "Votre famille."',
    'bulletPrompts: ["combien de personnes vous êtes", "comment ils s\'appellent", "ce qu\'ils aiment faire"]',
    'roundOffQuestion: "Vous habitez avec votre famille ?"',
    "RÈGLE montrée : thème très concret et personnel que le candidat décrit avec des phrases très simples au présent pendant quelques minutes ; bulletPrompts très basiques. Tout en français très basique (A1).",
  ].join("\n"),

  // ── A2 : thème quotidien, expériences et projets simples ──
  DELF_A2_delf_speaking_monologue: [
    "EXEMPLE de monologue (A2) :",
    'topicCard: "Un voyage ou une sortie que vous avez faite."',
    'bulletPrompts: ["où vous êtes allé et avec qui", "ce que vous avez fait là-bas", "si vous avez aimé et pourquoi"]',
    'roundOffQuestion: "Vous aimez voyager ? Où voulez-vous aller ?"',
    "RÈGLE montrée : thème quotidien que le candidat raconte avec le passé composé et des connecteurs simples ; bulletPrompts simples. Tout en français de niveau A2.",
  ].join("\n"),

  // ── C1 : thème abstrait, argumentation nuancée ──
  DALF_C1_delf_speaking_monologue: [
    "EXEMPLE de monologue (DALF C1) :",
    'topicCard: "La place de l\'intelligence artificielle dans la vie quotidienne."',
    'bulletPrompts: ["usages concrets et bénéfices", "risques et angles morts", "votre appréciation personnelle et nuancée", "des garde-fous possibles"]',
    'roundOffQuestion: "Pensez-vous que l\'IA rendra certains métiers obsolètes ? Pourquoi ?"',
    "RÈGLE montrée : thème abstrait que le candidat présente et argumente avec des nuances, des connecteurs variés et un lexique précis. Tout en français de niveau C1.",
  ].join("\n"),

  // ── C2 : thème abstrait/polémique, appréciation critique ──
  DALF_C2_delf_speaking_monologue: [
    "EXEMPLE de monologue (DALF C2) :",
    'topicCard: "L\'essor de l\'industrie du développement personnel."',
    'bulletPrompts: ["en quoi consiste le phénomène", "ses contradictions et ses implications", "une appréciation critique et nuancée", "une conclusion personnelle"]',
    'roundOffQuestion: "Dans quelle mesure le bien-être est-il devenu un marché ?"',
    "RÈGLE montrée : thème abstrait que le candidat analyse avec une appréciation critique, de l'ironie ou de l'implicite le cas échéant, et une parfaite maîtrise du registre. Tout en français de niveau C2.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a DELF speaking generation prompt. Returns "" for
 * parts without an exemplar so callers can append unconditionally.
 */
export function delfSpeakingExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELF_SPEAKING_EXEMPLARS[`${exam}_${part}`] ?? DELF_SPEAKING_EXEMPLARS[part];
  if (!exemplar) return "";
  const diploma = exam.startsWith("DALF_") ? "DALF" : "DELF";
  return [
    "",
    `Voici UN exemple du format de cette tâche orale du ${diploma}. Copiez son FORMAT et son registre, mais rédigez une tâche COMPLÈTEMENT NOUVELLE sur un sujet DIFFÉRENT. Ne réutilisez ni son sujet, ni son contenu.`,
    "--- DÉBUT DE L'EXEMPLE ---",
    exemplar,
    "--- FIN DE L'EXEMPLE ---",
  ].join("\n");
}
