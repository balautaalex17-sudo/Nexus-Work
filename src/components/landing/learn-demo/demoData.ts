// Preset content for the landing "Learn Showcase" — a self-contained demo of
// the real Learn news-feed acquisition loop. Import-free (no server modules,
// no src/lib/teaching/*) so this file is safe to bundle into the public
// landing page. Everything here is fixed data + tiny pure helpers.

export type LocaleCode = "en" | "ro" | "es" | "fr";
export const LOCALE_CODES: readonly LocaleCode[] = ["en", "ro", "es", "fr"];

/** Falls back to "en" for any locale the demo doesn't carry a translation for. */
export function resolveLocale(raw: string): LocaleCode {
  return (LOCALE_CODES as readonly string[]).includes(raw) ? (raw as LocaleCode) : "en";
}

export type TopicKey = "space" | "science" | "earth";

/** EN = a simple learner definition (mirrors real L1=English behavior).
 *  RO/ES/FR = a genuine contextual translation — never a bare grammar-role
 *  label, even for function words (e.g. "a" -> "un/o", not "indefinite article"). */
export interface GlossEntry {
  en: string;
  ro: string;
  es: string;
  fr: string;
}

export interface DemoSaidSpan {
  text: string;
  /** Marks the wrong span for the strikethrough treatment. */
  type?: "wrong";
}

export interface DemoTalkExchange {
  /** The conversation partner's opening line (English). */
  question: string;
  /** The learner's reply, containing one small natural mistake. */
  reply: string;
  recast: {
    said: DemoSaidSpan[];
    natural: string;
    note: string;
  };
}

export interface DemoArticle {
  id: TopicKey;
  topicKey: TopicKey;
  image: string;
  headline: string;
  body: string;
  /** Three plain-text bullets for the reader's "In brief" card (mirrors the
   *  real InBriefCard). Article content, so it stays English — not glossed. */
  keyPoints: string[];
  talk: DemoTalkExchange;
}

// --- Live-bank shapes (the demo preloads REAL articles from the shared
// leveled_articles bank and searches real news; these are the wire shapes the
// server page/actions hand the client — kept here so this module stays the one
// client-safe type source for the whole demo). ---

/** One real banked story for the demo feed (light: no body, no glosses). */
export interface LiveDemoArticle {
  id: string;
  /** Display topic (the bank's topic, capitalized, or the search query). */
  topicLabel: string;
  image: string | null;
  headline: string;
  source: string;
  minutes: number;
  /** CEFR level of the bank partition this story lives in. */
  level: string;
}

/** A live article's reader content, resolved for one UI locale. */
export interface LiveArticleContent {
  headline: string;
  paragraphs: string[];
  keyPoints: string[];
  /** word -> gloss in the visitor's language (the bank's shared gloss cache). */
  glosses: Record<string, string>;
  image: string | null;
  source: string;
  minutes: number;
  level: string;
}

/** The unified story card shape the demo components render — preset or live. */
export interface ShowcaseStory {
  id: string;
  live: boolean;
  topicKey?: TopicKey;
  topicLabel?: string;
  image: string | null;
  headline: string;
  source: string;
  minutes: number;
  level: string;
}

/** The level the preset stories are written at (and the search default when
 *  the bank preload is empty). */
export const PRESET_LEVEL = "B1";

/** The Talk exchange used for LIVE articles (preset stories carry their own):
 *  a story-agnostic reply with one classic recastable mistake. English —
 *  it's learning content, like the preset exchanges. */
export const GENERIC_TALK: DemoTalkExchange = {
  question: "So, what did you think of this story?",
  reply: "It was really interesting, I didn't knew about this before.",
  recast: {
    said: [
      { text: "It was really interesting, I " },
      { text: "didn't knew", type: "wrong" },
      { text: " about this before." },
    ],
    natural: "It was really interesting, I didn't know about this before.",
    note: "After 'didn't', use the base form of the verb — 'know', not 'knew'.",
  },
};

export const DEMO_ARTICLES: DemoArticle[] = [
  {
    id: "space",
    topicKey: "space",
    image: "/learn/news/mars.webp",
    headline: "Scientists Find Signs of Ancient Water on Mars",
    body: "A robotic rover has found clear signs that Mars once had rivers and lakes. Scientists believe water flowed across the red planet millions of years ago. The discovery could change how we search for life beyond Earth.",
    keyPoints: [
      "A rover found signs of ancient rivers and lakes on Mars.",
      "Water flowed across the planet millions of years ago.",
      "The find changes how we search for life beyond Earth.",
    ],
    talk: {
      question: "So Mars might have had water — do you think there was life there?",
      reply: "I think maybe, but the water is disappear a long time ago.",
      recast: {
        said: [
          { text: "I think maybe, but the water " },
          { text: "is disappear", type: "wrong" },
          { text: " a long time ago." },
        ],
        natural: "I think maybe, but the water disappeared a long time ago.",
        note: "Use the simple past ('disappeared') for a finished action, not 'is disappear'.",
      },
    },
  },
  {
    id: "science",
    topicKey: "science",
    image: "/learn/news/aurora.webp",
    headline: "A Solar Storm Paints the Sky in Rare Colors",
    body: "A powerful solar storm hit Earth this week, sending waves of energy through the atmosphere. The storm created bright auroras far south of their usual home near the poles. Many people saw the lights for the very first time.",
    keyPoints: [
      "A strong solar storm reached Earth this week.",
      "Auroras appeared far south of their usual home.",
      "Many people saw the lights for the first time.",
    ],
    talk: {
      question: "Have you ever seen an aurora yourself?",
      reply: "No, but I very want to see one someday.",
      recast: {
        said: [{ text: "No, but I " }, { text: "very want", type: "wrong" }, { text: " to see one someday." }],
        natural: "No, but I really want to see one someday.",
        note: "'Very' can't modify a verb like 'want' — use 'really' instead.",
      },
    },
  },
  {
    id: "earth",
    topicKey: "earth",
    image: "/learn/news/earth.webp",
    headline: "Deep-Sea Cameras Capture a Creature Never Seen Alive",
    body: "Researchers lowered a camera far below the ocean surface, into complete darkness. There, they filmed a rare deep-sea creature that had never been recorded alive before. The footage offers a new window into one of Earth's least explored places.",
    keyPoints: [
      "A camera filmed a rare creature deep below the ocean.",
      "It had never been recorded alive before.",
      "The deep sea is one of Earth's least explored places.",
    ],
    talk: {
      question: "Isn't it a little scary that creatures like that exist down there?",
      reply: "Yes, is very strange for me to imagine.",
      recast: {
        said: [{ text: "Yes, " }, { text: "is very strange", type: "wrong" }, { text: " for me to imagine." }],
        natural: "Yes, it's very strange for me to imagine.",
        note: "English sentences need a subject — add 'it's' before the adjective.",
      },
    },
  },
];

// Every distinct word across all three headlines+bodies gets one shared
// contextual gloss (lowercase key, apostrophes/hyphens kept, e.g. "earth's",
// "deep-sea"). Coverage is asserted at the bottom of this module in dev.
export const GLOSSES: Record<string, GlossEntry> = {
  a: { en: "one (not a specific one)", ro: "un/o", es: "un/una", fr: "un/une" },
  across: { en: "from one side to the other", ro: "peste / de-a curmezișul", es: "a través de", fr: "à travers" },
  ago: { en: "in the past, before now", ro: "în urmă", es: "hace (tiempo)", fr: "il y a" },
  alive: { en: "living, not dead", ro: "viu", es: "vivo", fr: "vivant" },
  ancient: { en: "very old, from long ago", ro: "antic", es: "antiguo", fr: "ancien" },
  and: { en: "joins two ideas together", ro: "și", es: "y", fr: "et" },
  atmosphere: { en: "the layer of air around a planet", ro: "atmosferă", es: "atmósfera", fr: "atmosphère" },
  auroras: { en: "colorful lights in the night sky", ro: "aurore boreale", es: "auroras", fr: "aurores" },
  before: { en: "earlier than a time or event", ro: "înainte", es: "antes", fr: "avant" },
  believe: { en: "to think something is true", ro: "cred", es: "creen", fr: "croient" },
  below: { en: "in a lower place", ro: "sub", es: "debajo", fr: "sous" },
  been: { en: "existed or happened (auxiliary form)", ro: "fost", es: "sido", fr: "été" },
  beyond: { en: "further than, past a point", ro: "dincolo de", es: "más allá de", fr: "au-delà de" },
  bright: { en: "full of light, shining", ro: "strălucitor", es: "brillante", fr: "brillant" },
  camera: { en: "a device that takes pictures", ro: "cameră", es: "cámara", fr: "caméra" },
  cameras: { en: "devices that take pictures", ro: "camere", es: "cámaras", fr: "caméras" },
  capture: { en: "to record or catch on film", ro: "surprinde", es: "captura", fr: "capture" },
  change: { en: "to become different", ro: "schimba", es: "cambiar", fr: "changer" },
  clear: { en: "easy to see or understand", ro: "clar", es: "claro", fr: "clair" },
  colors: { en: "shades like red, blue, green", ro: "culori", es: "colores", fr: "couleurs" },
  complete: { en: "total, with nothing missing", ro: "completă", es: "completa", fr: "complète" },
  could: { en: "was able to (past ability)", ro: "ar putea", es: "podría", fr: "pourrait" },
  created: { en: "made something new", ro: "a creat", es: "creó", fr: "a créé" },
  creature: { en: "a living animal or being", ro: "creatură", es: "criatura", fr: "créature" },
  darkness: { en: "the absence of light", ro: "întuneric", es: "oscuridad", fr: "obscurité" },
  "deep-sea": { en: "found far down in the ocean", ro: "din adâncul mării", es: "de aguas profundas", fr: "des grands fonds" },
  discovery: { en: "something newly found", ro: "descoperire", es: "descubrimiento", fr: "découverte" },
  earth: { en: "our planet", ro: "Pământ", es: "Tierra", fr: "Terre" },
  "earth's": { en: "belonging to Earth", ro: "al Pământului", es: "de la Tierra", fr: "de la Terre" },
  energy: { en: "power that makes things happen", ro: "energie", es: "energía", fr: "énergie" },
  explored: { en: "traveled to and studied", ro: "explorat", es: "explorado", fr: "exploré" },
  far: { en: "a long distance away", ro: "departe", es: "lejos", fr: "loin" },
  filmed: { en: "recorded on video", ro: "a filmat", es: "filmó", fr: "a filmé" },
  find: { en: "to discover something", ro: "a găsi", es: "encontrar", fr: "trouver" },
  first: { en: "before all others", ro: "prima", es: "primera", fr: "première" },
  flowed: { en: "moved smoothly like liquid", ro: "a curs", es: "fluyó", fr: "a coulé" },
  footage: { en: "recorded video material", ro: "imagini filmate", es: "grabación", fr: "images filmées" },
  for: { en: "shows a purpose or reason", ro: "pentru", es: "para", fr: "pour" },
  found: { en: "discovered (past tense of find)", ro: "a găsit", es: "encontró", fr: "a trouvé" },
  had: { en: "possessed, in the past", ro: "avea", es: "tenía", fr: "avait" },
  has: { en: "possesses, right now", ro: "are", es: "tiene", fr: "a" },
  hit: { en: "struck or reached suddenly", ro: "a lovit", es: "golpeó", fr: "a frappé" },
  home: { en: "the place something belongs", ro: "casă", es: "hogar", fr: "domicile" },
  how: { en: "in what way", ro: "cum", es: "cómo", fr: "comment" },
  in: { en: "inside a place", ro: "în", es: "en", fr: "dans" },
  into: { en: "moving toward the inside", ro: "în", es: "hacia adentro de", fr: "dans" },
  lakes: { en: "large areas of still water", ro: "lacuri", es: "lagos", fr: "lacs" },
  least: { en: "the smallest amount", ro: "cel mai puțin", es: "menos", fr: "le moins" },
  life: { en: "living things", ro: "viață", es: "vida", fr: "vie" },
  lights: { en: "sources of light", ro: "lumini", es: "luces", fr: "lumières" },
  lowered: { en: "moved something down", ro: "a coborât", es: "bajó", fr: "a abaissé" },
  mars: { en: "the red planet", ro: "Marte", es: "Marte", fr: "Mars" },
  many: { en: "a large number of", ro: "mulți", es: "muchos", fr: "beaucoup de" },
  millions: { en: "a very large number", ro: "milioane", es: "millones", fr: "millions" },
  near: { en: "close to", ro: "aproape de", es: "cerca de", fr: "près de" },
  never: { en: "not at any time", ro: "niciodată", es: "nunca", fr: "jamais" },
  new: { en: "recently made or found", ro: "nou", es: "nueva", fr: "nouvelle" },
  ocean: { en: "a huge body of sea water", ro: "ocean", es: "océano", fr: "océan" },
  of: { en: "shows belonging or a part", ro: "de", es: "de", fr: "de" },
  offers: { en: "gives or provides", ro: "oferă", es: "ofrece", fr: "offre" },
  on: { en: "touching the top or surface of", ro: "pe", es: "en", fr: "sur" },
  once: { en: "one time, in the past", ro: "odată", es: "una vez", fr: "autrefois" },
  one: { en: "a single thing", ro: "unul", es: "uno", fr: "un" },
  paints: { en: "colors or covers with color", ro: "pictează", es: "pinta", fr: "peint" },
  people: { en: "human beings", ro: "oameni", es: "personas", fr: "gens" },
  places: { en: "locations", ro: "locuri", es: "lugares", fr: "endroits" },
  planet: { en: "a large body orbiting a star", ro: "planetă", es: "planeta", fr: "planète" },
  poles: { en: "the far north and south points of Earth", ro: "poli", es: "polos", fr: "pôles" },
  powerful: { en: "very strong", ro: "puternică", es: "poderosa", fr: "puissante" },
  rare: { en: "not common, unusual", ro: "rar", es: "raro", fr: "rare" },
  recorded: { en: "saved on video or audio", ro: "înregistrată", es: "grabada", fr: "enregistrée" },
  red: { en: "the color of blood or fire", ro: "roșu", es: "rojo", fr: "rouge" },
  researchers: { en: "people who study a topic closely", ro: "cercetători", es: "investigadores", fr: "chercheurs" },
  rivers: { en: "long flowing bodies of water", ro: "râuri", es: "ríos", fr: "rivières" },
  robotic: { en: "operated by a robot", ro: "robotizat", es: "robótico", fr: "robotisé" },
  rover: { en: "a vehicle that explores a planet's surface", ro: "vehicul explorator", es: "vehículo explorador", fr: "véhicule d'exploration" },
  saw: { en: "noticed with the eyes (past tense)", ro: "au văzut", es: "vieron", fr: "ont vu" },
  scientists: { en: "people who study science", ro: "oamenii de știință", es: "científicos", fr: "scientifiques" },
  search: { en: "to look for something", ro: "a căuta", es: "buscar", fr: "chercher" },
  seen: { en: "observed with the eyes (past participle)", ro: "văzută", es: "vista", fr: "vue" },
  sending: { en: "making something travel somewhere", ro: "trimițând", es: "enviando", fr: "envoyant" },
  signs: { en: "clues that show something is true", ro: "semne", es: "señales", fr: "signes" },
  sky: { en: "the space above the Earth", ro: "cer", es: "cielo", fr: "ciel" },
  solar: { en: "relating to the sun", ro: "solar", es: "solar", fr: "solaire" },
  south: { en: "the direction opposite north", ro: "sud", es: "sur", fr: "sud" },
  storm: { en: "violent weather with strong wind", ro: "furtună", es: "tormenta", fr: "tempête" },
  surface: { en: "the outer or top layer", ro: "suprafață", es: "superficie", fr: "surface" },
  that: { en: "points to a specific thing", ro: "că / acea", es: "que / esa", fr: "que / cette" },
  the: { en: "points to a specific, already-known thing", ro: "acel/acea", es: "el/la", fr: "le/la" },
  their: { en: "belonging to them", ro: "lor", es: "su (de ellos)", fr: "leur" },
  there: { en: "in that place", ro: "acolo", es: "allí", fr: "là" },
  they: { en: "those people or things", ro: "ei/ele", es: "ellos", fr: "ils/elles" },
  this: { en: "the one right here", ro: "această", es: "esta", fr: "cette" },
  through: { en: "from one side to the other", ro: "prin", es: "a través de", fr: "à travers" },
  time: { en: "a period or moment", ro: "timp", es: "tiempo", fr: "temps" },
  usual: { en: "normal, as always", ro: "obișnuit", es: "habitual", fr: "habituel" },
  very: { en: "to a high degree", ro: "foarte", es: "muy", fr: "très" },
  water: { en: "the clear liquid we drink", ro: "apă", es: "agua", fr: "eau" },
  waves: { en: "moving ripples of energy", ro: "unde", es: "ondas", fr: "ondes" },
  we: { en: "the speaker and others", ro: "noi", es: "nosotros", fr: "nous" },
  week: { en: "a period of seven days", ro: "săptămână", es: "semana", fr: "semaine" },
  window: { en: "a view or opening into something", ro: "fereastră", es: "ventana", fr: "fenêtre" },
  years: { en: "periods of twelve months", ro: "ani", es: "años", fr: "ans" },
};

const WORD_RE = /[A-Za-z][A-Za-z'-]*/g;

export interface DemoToken {
  text: string;
  /** Lowercased lookup key into GLOSSES; absent for punctuation/whitespace tokens. */
  word?: string;
}

/** Splits text into alternating word/non-word tokens, preserving punctuation
 *  and whitespace exactly so the original text re-renders unchanged. */
export function tokenize(text: string): DemoToken[] {
  const tokens: DemoToken[] = [];
  let last = 0;
  const re = new RegExp(WORD_RE);
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) tokens.push({ text: text.slice(last, m.index) });
    tokens.push({ text: m[0], word: m[0].toLowerCase() });
    last = m.index + m[0].length;
  }
  if (last < text.length) tokens.push({ text: text.slice(last) });
  return tokens;
}

// Dev-only coverage guarantee: every word token across every headline+body
// must resolve to a gloss, or a component render would silently show "—".
if (process.env.NODE_ENV !== "production") {
  const missing = new Set<string>();
  for (const article of DEMO_ARTICLES) {
    for (const source of [article.headline, article.body]) {
      for (const tok of tokenize(source)) {
        if (tok.word && !GLOSSES[tok.word]) missing.add(tok.word);
      }
    }
  }
  if (missing.size > 0) {
    // eslint-disable-next-line no-console
    console.warn("[LearnShowcase] demoData.ts is missing glosses for:", Array.from(missing));
  }
}
