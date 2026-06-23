import type { Exam, PartId } from "@/lib/exercises/types";

// One representative DELE example per Spanish speaking task type, in the authentic
// DELE oral format. Injected into the generation prompt so the generated SEED
// matches the real task framing. The model copies the FORMAT and writes a
// brand-new task on a DIFFERENT topic. Mirrors the IELTS speaking exemplars; the
// seed is a frame for the live simulator, never a scripted conversation.

// Keyed by `part` (default, B1/B2) OR `${exam}_${part}` (level override, U3).
export const DELE_SPEAKING_EXEMPLARS: Record<string, string> = {
  dele_speaking_monologo: [
    "EJEMPLO de monólogo (Tarea 1):",
    'topicCard: "El uso del transporte público en las ciudades."',
    'bulletPrompts: ["ventajas del transporte público", "problemas que tiene en su ciudad", "qué se podría mejorar", "su opinión personal"]',
    'roundOffQuestion: "¿Utiliza usted el transporte público a menudo? ¿Por qué?"',
    "REGLA mostrada: el topicCard es un tema general que el candidato expone y argumenta sin interrupciones durante un par de minutos; los bulletPrompts son puntos guía breves (sintagmas, no frases completas); la roundOffQuestion es una única pregunta breve de cierre. Todo en español.",
  ].join("\n"),

  dele_speaking_photo: [
    "EJEMPLO de descripción de foto (Tarea 2):",
    'theme: "una celebración familiar"',
    'imagePrompts: ["Una familia de tres generaciones sentada alrededor de una mesa con comida, brindando y sonriendo en el salón de una casa."]',
    'longTurnInstruction: "Describa la fotografía: las personas, el lugar y qué cree que está sucediendo. Imagine quiénes son y por qué están reunidos."',
    'followUpQuestion: "¿Le gustan a usted este tipo de reuniones familiares? ¿Por qué?"',
    "REGLA mostrada: EXACTAMENTE un imagePrompt (una sola foto), una escena cotidiana describible sin texto ni personas reales; la longTurnInstruction pide describir e imaginar la situación; una única pregunta de seguimiento. Todo en español.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a DELE speaking generation prompt. Returns "" for
 * parts without an exemplar so callers can append unconditionally.
 */
export function deleSpeakingExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELE_SPEAKING_EXEMPLARS[`${exam}_${part}`] ?? DELE_SPEAKING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Aquí tiene UN ejemplo del formato de esta tarea oral del DELE. Copie su FORMATO y registro, pero escriba una tarea COMPLETAMENTE NUEVA sobre un tema DIFERENTE. No reutilice su tema ni su contenido.",
    "--- INICIO DEL EJEMPLO ---",
    exemplar,
    "--- FIN DEL EJEMPLO ---",
  ].join("\n");
}
