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

  // ── A1 (muy básico: notas y mensajes muy cortos) ──
  DELE_A1_writing_part1: [
    "EJEMPLO de Tarea 1 (A1 — nota o mensaje muy breve):",
    "taskContext: «Un amigo le ha escrito este mensaje:» seguido de 2-3 frases muy sencillas (p. ej. «Mañana es mi cumpleaños. ¿Vienes a mi casa a las seis?»).",
    'taskPoints: ["decir si va o no va", "dar las gracias", "preguntar algo sencillo (qué llevar)"]',
    "REGLA mostrada: la tarea pide una respuesta MUY corta (25-45 palabras) con frases sencillas en presente. Escriba solo el enunciado, en español muy básico.",
  ].join("\n"),
  DELE_A1_writing_part2: [
    "EJEMPLO de Tarea 2 (A1 — texto personal muy sencillo):",
    "taskContext: un tema muy concreto y personal (p. ej. «Su rutina un día normal» o «Su comida favorita»).",
    'taskPoints: ["decir qué hace / qué le gusta", "cuándo o con quién", "una frase final sencilla"]',
    "REGLA mostrada: la tarea pide un texto muy breve (30-55 palabras) con frases cortas, presente y vocabulario básico. Escriba solo el enunciado, en español muy básico.",
  ].join("\n"),

  // ── A2 (básico: mensajes y textos personales sencillos) ──
  DELE_A2_writing_part1: [
    "EJEMPLO de Tarea 1 (A2 — carta o correo personal breve):",
    "taskContext: «Ha recibido este correo de un amigo:» seguido de un mensaje sencillo (3-4 líneas) que invita o pide información.",
    'taskPoints: ["saludar y reaccionar", "responder a la pregunta", "proponer algo", "despedirse"]',
    "REGLA mostrada: respuesta breve (40-70 palabras) con saludo y despedida, presente y pretéritos básicos, conectores simples (y, pero, porque). Escriba solo el enunciado, en español de nivel A2.",
  ].join("\n"),
  DELE_A2_writing_part2: [
    "EJEMPLO de Tarea 2 (A2 — texto sobre experiencias o planes):",
    "taskContext: un tema cotidiano (p. ej. «Sus últimas vacaciones» o «Qué hará el próximo fin de semana»).",
    'taskPoints: ["contar la experiencia o el plan", "dar detalles sencillos", "una opinión básica"]',
    "REGLA mostrada: texto sencillo (60-90 palabras) con pretérito indefinido/perfecto o futuro próximo y conectores simples. Escriba solo el enunciado, en español de nivel A2.",
  ].join("\n"),

  // ── C1 (avanzado: textos formales y ensayos argumentativos) ──
  DELE_C1_writing_part1: [
    "EJEMPLO de Tarea 1 (C1 — texto formal a partir de un texto de entrada):",
    "taskContext: un texto de entrada relativamente extenso (un correo formal, una noticia o una queja) del que el candidato debe seleccionar y reformular la información relevante.",
    'taskPoints: ["responder al propósito formal", "seleccionar y reformular datos del texto", "mantener un registro formal y cohesionado"]',
    "REGLA mostrada: la tarea exige un texto formal (150-200 palabras) con reformulación, cohesión y precisión léxica de nivel C1. Escriba solo el enunciado, en español de nivel C1.",
  ].join("\n"),
  DELE_C1_writing_part2: [
    "EJEMPLO de Tarea 2 (C1 — ensayo argumentativo):",
    "taskContext: un enunciado que plantea un tema social o abstracto y, a veces, unos datos breves (p. ej. «El teletrabajo: ¿transforma realmente la vida laboral?»).",
    'taskPoints: ["plantear la cuestión", "desarrollar argumentos con matices y contraargumentos", "concluir con una postura razonada"]',
    "REGLA mostrada: ensayo argumentativo (200-250 palabras) con conectores variados, matices y registro formal. Escriba solo el enunciado, en español de nivel C1.",
  ].join("\n"),

  // ── C2 (dominio: textos complejos a partir de varias fuentes) ──
  DELE_C2_writing_part1: [
    "EJEMPLO de Tarea 1 (C2 — texto integrando varias fuentes):",
    "taskContext: dos o más fuentes breves (un fragmento de artículo y unos datos, o dos opiniones contrapuestas) que el candidato debe integrar y contrastar en un texto con un propósito claro.",
    'taskPoints: ["integrar y contrastar la información de las fuentes", "cumplir un propósito comunicativo preciso", "demostrar dominio del registro y un léxico rico"]',
    "REGLA mostrada: texto (150-220 palabras) que sintetiza varias fuentes con cohesión impecable y léxico preciso de nivel C2. Escriba solo el enunciado, en español de nivel C2.",
  ].join("\n"),
  DELE_C2_writing_part2: [
    "EJEMPLO de Tarea 2 (C2 — ensayo de opinión o valoración crítica):",
    "taskContext: un tema abstracto o polémico que exige una valoración crítica (p. ej. «¿Hasta qué punto la tecnología mejora realmente la calidad de vida?»).",
    'taskPoints: ["formular una tesis matizada", "argumentar con solidez, ironía o implicación cuando proceda", "concluir con dominio pleno"]',
    "REGLA mostrada: ensayo (250-300 palabras) con argumentación sólida, matices y dominio total del registro y la cohesión de nivel C2. Escriba solo el enunciado, en español de nivel C2.",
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
