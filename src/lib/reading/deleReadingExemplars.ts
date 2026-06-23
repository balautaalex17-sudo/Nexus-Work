import type { Exam, PartId } from "@/lib/exercises/types";

// One representative DELE example per Spanish reading task type, in the authentic
// DELE format. Injected into the generation prompt so generated tasks match the
// real format and the rules that make them valid — above all that exactly one
// answer is defensible per item. The model is told to copy the FORMAT and write a
// brand-new item on a DIFFERENT topic, never to copy this content. Authored in-app
// (format-only, copyright-clean), mirroring the IELTS exemplars.

// Keyed by `part` (the level-invariant default, used by B1/B2) OR by
// `${exam}_${part}` (a level-specific override, added per level in U3).
export const DELE_READING_EXEMPLARS: Record<string, string> = {
  dele_reading_matching: [
    "TEXTOS (3-6 textos cortos completos, cada uno con id de letra A, B, C…; aquí abreviado):",
    'A — Marta: "Busco un piso céntrico; no me importa que sea pequeño, pero necesito buena luz y que admitan animales."',
    'B — Luis: "Prefiero las afueras, tranquilas y con zonas verdes, aunque tenga que coger el coche para todo."',
    'C — Elena: "Lo más importante para mí es el precio; comparto piso para ahorrar y que esté cerca del metro."',
    "ENUNCIADOS (6 frases; cada una corresponde a EXACTAMENTE un texto):",
    '- id 1, statement: "Esta persona da prioridad a vivir en el centro.", correctTextId: "A"',
    '- id 2, statement: "Para esta persona lo decisivo es gastar poco.", correctTextId: "C"',
    "REGLA mostrada: cada enunciado se apoya claramente en UN solo texto (parafraseado, no copiado). Un texto puede valer para más de un enunciado, pero cada enunciado corresponde a uno solo. Escriba 6 enunciados para la tarea completa.",
  ].join("\n"),

  dele_reading_gapped: [
    "TEXTO con seis fragmentos extraídos, marcados con [gap1]…[gap6] (aquí abreviado):",
    "«La cocina tradicional de la región ha cambiado poco en un siglo. [gap1] Por eso muchos jóvenes han empezado a recuperar antiguas recetas familiares. [gap2]»",
    "FRAGMENTOS candidatos (7 párrafos A-G; seis encajan, uno sobra):",
    '- A: "Sin embargo, los ingredientes de temporada siguen marcando cada plato."',
    '- B: "Este interés ha llevado a abrir pequeños restaurantes de producto local."',
    "correctOrder: [\"A\", \"B\", …] (la letra que rellena [gap1], [gap2]… en orden).",
    "distractor: la letra del fragmento que NO se usa.",
    "REGLA mostrada: cada hueco tiene UN solo fragmento que encaja por cohesión (referencias, conectores, continuidad de ideas); el distractor no encaja en ningún hueco. Escriba 6 huecos para la tarea completa.",
  ].join("\n"),

  dele_reading_cloze: [
    "TEXTO con 8 huecos [gap1]…[gap8] (aquí abreviado):",
    "«El pueblo se encuentra [gap1] de la costa, [gap2] una hora en autobús. A pesar [gap3] su tamaño, recibe muchos visitantes en verano.»",
    "OPCIONES y CLAVE (4 opciones por hueco; solo una encaja gramatical y semánticamente):",
    '- gap1 options: ["cerca", "cercano", "junto", "próximo"], correctAnswer: "cerca"   (cerca DE)',
    '- gap3 options: ["de", "por", "con", "en"], correctAnswer: "de"   (a pesar DE)',
    "REGLA mostrada: solo una opción por hueco es correcta por colocación/gramática; las otras tres son verosímiles pero erróneas en ESE contexto. La respuesta correcta aparece literalmente entre las 4 opciones del hueco. Escriba 8 huecos para la tarea completa.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a DELE reading generation prompt. Returns "" for
 * parts without an exemplar so callers can append unconditionally.
 */
export function deleReadingExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELE_READING_EXEMPLARS[`${exam}_${part}`] ?? DELE_READING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Aquí tiene UN ejemplo real de este tipo de tarea del DELE. Copie su FORMATO, registro, reglas y número de elementos, pero escriba una tarea COMPLETAMENTE NUEVA sobre un tema DIFERENTE. No reutilice su tema, redacción ni contenido.",
    "--- INICIO DEL EJEMPLO ---",
    exemplar,
    "--- FIN DEL EJEMPLO ---",
  ].join("\n");
}
