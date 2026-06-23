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

  // ── A1: tema muy concreto y personal, lenguaje muy sencillo ──
  DELE_A1_dele_speaking_monologo: [
    "EJEMPLO de monólogo (A1):",
    'topicCard: "Su familia."',
    'bulletPrompts: ["cuántas personas son", "cómo se llaman", "qué les gusta hacer"]',
    'roundOffQuestion: "¿Vive usted con su familia?"',
    "REGLA mostrada: tema muy concreto y personal que el candidato describe con frases muy sencillas en presente durante un par de minutos; bulletPrompts muy básicos. Todo en español muy básico (A1).",
  ].join("\n"),

  // ── A2: tema cotidiano, experiencias y planes sencillos ──
  DELE_A2_dele_speaking_monologo: [
    "EJEMPLO de monólogo (A2):",
    'topicCard: "Un viaje o una excursión que hizo."',
    'bulletPrompts: ["adónde fue y con quién", "qué hizo allí", "si le gustó y por qué"]',
    'roundOffQuestion: "¿Le gusta viajar? ¿Adónde quiere ir?"',
    "REGLA mostrada: tema cotidiano que el candidato cuenta con pretéritos básicos y conectores simples; bulletPrompts sencillos. Todo en español de nivel A2.",
  ].join("\n"),

  // ── C1: tema abstracto, argumentación matizada ──
  DELE_C1_dele_speaking_monologo: [
    "EJEMPLO de monólogo (C1):",
    'topicCard: "El impacto del teletrabajo en la vida personal."',
    'bulletPrompts: ["ventajas e inconvenientes", "efectos sobre el descanso y la familia", "su valoración personal y matizada", "posibles soluciones"]',
    'roundOffQuestion: "¿Cree que el teletrabajo será la norma en el futuro? ¿Por qué?"',
    "REGLA mostrada: tema abstracto que el candidato expone y argumenta con matices, conectores variados y léxico preciso. Todo en español de nivel C1.",
  ].join("\n"),

  // ── C2: tema abstracto/polémico, valoración crítica ──
  DELE_C2_dele_speaking_monologo: [
    "EJEMPLO de monólogo (C2):",
    'topicCard: "El culto a la productividad y el valor del ocio."',
    'bulletPrompts: ["en qué consiste el fenómeno", "sus contradicciones e implicaciones", "una valoración crítica y matizada", "una conclusión personal"]',
    'roundOffQuestion: "¿Hasta qué punto el ocio se ha convertido en otra forma de trabajo?"',
    "REGLA mostrada: tema abstracto que el candidato analiza con valoración crítica, ironía o implicación cuando proceda, y dominio pleno del registro. Todo en español de nivel C2.",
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
