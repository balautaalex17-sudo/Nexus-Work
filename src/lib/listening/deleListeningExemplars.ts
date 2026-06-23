import type { Exam, PartId } from "@/lib/exercises/types";

// One representative DELE example per Spanish listening task type, with a short
// tapescript so the model sees how the answers are spoken. Injected into the
// generation prompt so generated tasks match the real format and stay valid —
// above all that MC questions have exactly one defensible answer and that each
// matching speaker supports exactly one option. The model copies the FORMAT and
// writes a brand-new recording on a DIFFERENT topic. Mirrors the IELTS exemplars.

// Keyed by `part` (default, B1/B2) OR `${exam}_${part}` (level override, U3).
export const DELE_LISTENING_EXEMPLARS: Record<string, string> = {
  dele_listening_mcq: [
    "GRABACIÓN (un monólogo o diálogo en español; aquí abreviado):",
    'Locutora: "El museo abre de martes a domingo. Los lunes permanece cerrado por mantenimiento."',
    'Locutora: "La entrada general cuesta ocho euros, pero los estudiantes pagan la mitad."',
    "PREGUNTA (exactamente una opción defendible):",
    '- question: "¿Cuándo está cerrado el museo?"',
    '  options: ["Los lunes", "Los domingos", "Los festivos"]',
    '  correctAnswer: "Los lunes"',
    "REGLA mostrada: la respuesta está PARAFRASEADA, no citada literalmente; los distractores se mencionan o sugieren en la grabación pero NO son la respuesta. Solo una opción se apoya en lo que se dice. Escriba 6 preguntas para la tarea completa y varíe la posición de la opción correcta.",
  ].join("\n"),

  dele_listening_matching: [
    "TEMA común: personas hablando de cómo aprendieron a cocinar.",
    "OPCIONES (8 enunciados A-H; aquí abreviado):",
    '- A: "Aprendió viendo a su abuela."   - B: "Hizo un curso en una escuela."   - C: "Aprendió por necesidad al independizarse."',
    "EXTRACTOS (5 monólogos, cada uno de una persona distinta; aquí 1 abreviado):",
    'extract1 — Hombre joven: "Cuando me fui a vivir solo no sabía freír un huevo, así que no me quedó más remedio que ponerme a ello cada día." → correctOption: "C"',
    "REGLA mostrada: 5 de las 8 opciones son correctas (una por persona, cada una una vez); las otras 3 son distractores que nunca encajan mejor. Cada monólogo apoya su opción por lo que dice, sin citar la opción literalmente. Ninguna letra se repite entre extractos. Escriba 5 extractos y 8 opciones para la tarea completa.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a DELE listening generation prompt. Returns ""
 * for parts without an exemplar so callers can append unconditionally.
 */
export function deleListeningExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELE_LISTENING_EXEMPLARS[`${exam}_${part}`] ?? DELE_LISTENING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Aquí tiene UN ejemplo real de este tipo de tarea del DELE. Copie su FORMATO, registro, reglas y número de elementos, pero escriba una grabación COMPLETAMENTE NUEVA sobre un tema DIFERENTE. No reutilice su tema, redacción ni contenido.",
    "--- INICIO DEL EJEMPLO ---",
    exemplar,
    "--- FIN DEL EJEMPLO ---",
  ].join("\n");
}
