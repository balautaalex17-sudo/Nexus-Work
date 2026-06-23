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

  // ── Niveau A1 : textes très simples (goûts, routine), présent, phrases courtes ──
  DELF_A1_delf_reading_matching: [
    "TEXTES (plusieurs textes TRÈS courts et simples, présent et vocabulaire de base ; ici abrégé) :",
    'A — Anne : « J\'aime le chocolat. Je mange des fruits tous les jours. »',
    'B — Paul : « Je bois beaucoup d\'eau. Je n\'aime pas les sodas. »',
    'C — Sara : « Le matin, je prends un café au lait et du pain. »',
    "ÉNONCÉS (6 phrases très simples ; chacune correspond à EXACTEMENT un texte) :",
    '- id 1, statement: "Cette personne aime les choses sucrées.", correctTextId: "A"',
    "RÈGLE montrée : textes et énoncés très courts, au présent, sur des thèmes concrets (nourriture, maison, famille). Chaque énoncé s'appuie sur UN seul texte. Écrivez 6 énoncés. Tout en français très basique (A1).",
  ].join("\n"),

  // ── Niveau A2 : textes personnels simples, passé composé ──
  DELF_A2_delf_reading_matching: [
    "TEXTES (plusieurs textes courts et simples sur des expériences ou des projets ; ici abrégé) :",
    'A — Marie : « L\'été dernier, je suis allée à la plage avec ma famille. On s\'est baignés tous les jours. »',
    'B — Luc : « Ce week-end, je vais rendre visite à mes grands-parents au village. »',
    'C — Léa : « D\'habitude, je vais à la salle de sport après le travail. »',
    "ÉNONCÉS (6 phrases simples ; chacune correspond à EXACTEMENT un texte) :",
    '- id 1, statement: "Cette personne parle de vacances passées.", correctTextId: "A"',
    "RÈGLE montrée : textes courts avec passé composé et futur proche ; énoncés reformulés. Chaque énoncé correspond à un seul texte. Écrivez 6 énoncés. Tout en français de niveau A2.",
  ].join("\n"),

  // ── Niveau C1 : textes sur des thèmes abstraits/spécialisés, reformulation fine ──
  DALF_C1_delf_reading_matching: [
    "TEXTES (plusieurs textes denses sur un sujet de société ou spécialisé ; ici abrégé) :",
    'A — « L\'auteur soutient que l\'intelligence artificielle décharge l\'esprit des tâches répétitives, mais au prix d\'un appauvrissement de notre attention. »',
    'B — « Cette voix défend que les outils d\'IA démocratisent l\'accès au savoir malgré les craintes initiales. »',
    'C — « On y met en garde : déléguer les décisions aux algorithmes dilue la responsabilité humaine. »',
    "ÉNONCÉS (6 phrases qui exigent inférence et reformulation ; chacune correspond à EXACTEMENT un texte) :",
    '- id 1, statement: "Cette personne signale un coût cognitif caché de l\'automatisation.", correctTextId: "A"',
    "RÈGLE montrée : textes à l'argumentation nuancée ; les énoncés reformulent les idées, ne les copient pas. Chaque énoncé s'appuie sur UN seul texte. Écrivez 6 énoncés. Tout en français de niveau C1.",
  ].join("\n"),

  // ── Niveau C2 : textes complexes, nuances, ironie et implicite ──
  DALF_C2_delf_reading_matching: [
    "TEXTES (plusieurs textes complexes avec nuances, registre soutenu et implicite ; ici abrégé) :",
    'A — « Le chroniqueur, non sans malice, observe que l\'industrie du développement personnel vend l\'épanouissement comme un produit qu\'il faudrait sans cesse renouveler. »',
    'B — « Cette réflexion, plus conciliante, rappelle que l\'introspection a une valeur que nul atelier payant ne saurait garantir. »',
    'C — « On y glisse, sous une apparente neutralité, une critique de ceux qui monnayent l\'anxiété qu\'ils prétendent soigner. »',
    "ÉNONCÉS (6 phrases qui exigent de saisir l'implicite et le ton ; chacune correspond à EXACTEMENT un texte) :",
    '- id 1, statement: "Cette personne ironise sur la marchandisation de l\'épanouissement personnel.", correctTextId: "A"',
    "RÈGLE montrée : textes avec ironie, connotation et implicite ; les énoncés saisissent le sens implicite, non littéral. Chaque énoncé s'appuie sur UN seul texte. Écrivez 6 énoncés. Tout en français de niveau C2.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a DELF reading generation prompt. Returns "" for
 * parts without an exemplar so callers can append unconditionally.
 */
export function delfReadingExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = DELF_READING_EXEMPLARS[`${exam}_${part}`] ?? DELF_READING_EXEMPLARS[part];
  if (!exemplar) return "";
  const diploma = exam.startsWith("DALF_") ? "DALF" : "DELF";
  return [
    "",
    `Voici UN exemple réel de ce type de tâche du ${diploma}. Copiez son FORMAT, son registre, ses règles et son nombre d'éléments, mais rédigez une tâche COMPLÈTEMENT NOUVELLE sur un sujet DIFFÉRENT. Ne réutilisez ni son sujet, ni sa formulation, ni son contenu.`,
    "--- DÉBUT DE L'EXEMPLE ---",
    exemplar,
    "--- FIN DE L'EXEMPLE ---",
  ].join("\n");
}
