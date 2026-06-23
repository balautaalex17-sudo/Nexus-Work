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
};

/**
 * The exemplar block appended to a DELF speaking generation prompt. Returns "" for
 * parts without an exemplar so callers can append unconditionally.
 */
export function delfSpeakingExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELF_SPEAKING_EXEMPLARS[`${exam}_${part}`] ?? DELF_SPEAKING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Voici UN exemple du format de cette tâche orale du DELF. Copiez son FORMAT et son registre, mais rédigez une tâche COMPLÈTEMENT NOUVELLE sur un sujet DIFFÉRENT. Ne réutilisez ni son sujet, ni son contenu.",
    "--- DÉBUT DE L'EXEMPLE ---",
    exemplar,
    "--- FIN DE L'EXEMPLE ---",
  ].join("\n");
}
