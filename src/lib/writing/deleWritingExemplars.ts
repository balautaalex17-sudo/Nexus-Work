import type { Exam, PartId } from "@/lib/exercises/types";

// One representative DELE example per Spanish writing task, in the authentic DELE
// Expresión escrita format. Injected into the generation prompt (the task BRIEF,
// not a model answer) so generated briefs match the real framing. The model copies
// the FORMAT and writes a brand-new brief on a DIFFERENT topic. Mirrors the IELTS
// writing exemplars; DELE writing reuses the shared writing path with Spanish specs.

// Keyed by `part` (default, B1/B2) OR `${exam}_${part}` (level override, U3).
export const DELE_WRITING_EXEMPLARS: Record<string, string> = {
  writing_part1: [
    "EJEMPLO de Tarea 1 (carta / correo a partir de un texto de entrada):",
    "taskContext: «Ha recibido este correo de un amigo:» seguido de un correo breve (3-4 líneas) que pide consejo o información (p. ej. un amigo que va a visitar su ciudad y pregunta qué hacer).",
    'taskPoints: ["saludar y reaccionar a su noticia", "responder a sus preguntas", "hacer una sugerencia", "despedirse"]',
    "prompt: la instrucción completa que pide escribir un correo de respuesta en un número de palabras dado, con registro adecuado.",
    "REGLA mostrada: la tarea da un texto de entrada (el correo recibido) y pide una RESPUESTA escrita que cubra varios puntos. No escriba la respuesta modelo; escriba solo el enunciado de la tarea. Todo en español.",
  ].join("\n"),

  writing_part2: [
    "EJEMPLO de Tarea 2 (texto de opinión / argumentación):",
    "taskContext: un enunciado breve que plantea un tema polémico (p. ej. «Cada vez más gente trabaja desde casa.») y a veces unos datos o una situación.",
    "prompt: la instrucción que pide redactar un texto argumentativo exponiendo ventajas e inconvenientes y la opinión personal del candidato, en un número de palabras dado.",
    'taskPoints: ["presentar el tema", "exponer argumentos a favor y en contra", "dar y justificar su opinión", "concluir"]',
    "REGLA mostrada: la tarea pide un texto estructurado de opinión con conectores y registro adecuado. No escriba el texto modelo; escriba solo el enunciado. Todo en español.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a DELE writing generation prompt. Returns "" for
 * parts without an exemplar so callers can append unconditionally.
 */
export function deleWritingExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELE_WRITING_EXEMPLARS[`${exam}_${part}`] ?? DELE_WRITING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Aquí tiene UN ejemplo del formato de esta tarea de Expresión escrita del DELE. Copie su FORMATO y registro, pero escriba un enunciado COMPLETAMENTE NUEVO sobre un tema DIFERENTE. No reutilice su tema ni su contenido. Escriba solo el enunciado de la tarea, nunca la respuesta modelo.",
    "--- INICIO DEL EJEMPLO ---",
    exemplar,
    "--- FIN DEL EJEMPLO ---",
  ].join("\n");
}
