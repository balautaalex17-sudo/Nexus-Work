"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { runWithConcurrency } from "@/lib/concurrency";
import { getOrCreateExaminerAudioUrl } from "@/lib/speaking/mediaCache";

const auditSuiteSchema = z.object({
  suite: z.enum(["voices", "content"]),
});

type AuditLocale = "en-GB" | "en-US" | "es-ES" | "fr-FR" | "de-DE";
type AuditGender = "female" | "male";

interface AuditVoice {
  locale: AuditLocale;
  gender: AuditGender;
  tier: "multilingual" | "standard";
  voiceId: string;
}

interface AuditSample {
  id: string;
  locale: AuditLocale;
  kind: "voice" | "word" | "verb" | "sentence" | "dialogue" | "short_article" | "long_article";
  text: string;
  voiceId: string;
  gender: AuditGender;
  tier: "multilingual" | "standard";
}

export interface AudioAuditRow extends AuditSample {
  ok: boolean;
  url: string;
  latencyMs: number;
  chars: number;
  error?: string;
}

export type AudioAuditResult =
  | { ok: true; rows: AudioAuditRow[]; generatedAt: string }
  | { ok: false; reason: string };

const VOICES: AuditVoice[] = [
  { locale: "en-GB", gender: "female", tier: "multilingual", voiceId: "en-GB-AdaMultilingualNeural" },
  { locale: "en-GB", gender: "male", tier: "multilingual", voiceId: "en-GB-OllieMultilingualNeural" },
  { locale: "en-GB", gender: "female", tier: "standard", voiceId: "en-GB-SoniaNeural" },
  { locale: "en-GB", gender: "male", tier: "standard", voiceId: "en-GB-RyanNeural" },
  { locale: "en-US", gender: "female", tier: "multilingual", voiceId: "en-US-AvaMultilingualNeural" },
  { locale: "en-US", gender: "male", tier: "multilingual", voiceId: "en-US-AndrewMultilingualNeural" },
  { locale: "en-US", gender: "female", tier: "standard", voiceId: "en-US-JennyNeural" },
  { locale: "en-US", gender: "male", tier: "standard", voiceId: "en-US-GuyNeural" },
  { locale: "es-ES", gender: "female", tier: "multilingual", voiceId: "es-ES-XimenaMultilingualNeural" },
  { locale: "es-ES", gender: "male", tier: "standard", voiceId: "es-ES-AlvaroNeural" },
  { locale: "es-ES", gender: "female", tier: "standard", voiceId: "es-ES-ElviraNeural" },
  { locale: "es-ES", gender: "male", tier: "standard", voiceId: "es-ES-ArnauNeural" },
  { locale: "fr-FR", gender: "female", tier: "multilingual", voiceId: "fr-FR-VivienneMultilingualNeural" },
  { locale: "fr-FR", gender: "male", tier: "multilingual", voiceId: "fr-FR-RemyMultilingualNeural" },
  { locale: "fr-FR", gender: "female", tier: "standard", voiceId: "fr-FR-DeniseNeural" },
  { locale: "fr-FR", gender: "male", tier: "standard", voiceId: "fr-FR-HenriNeural" },
  { locale: "de-DE", gender: "female", tier: "multilingual", voiceId: "de-DE-SeraphinaMultilingualNeural" },
  { locale: "de-DE", gender: "male", tier: "multilingual", voiceId: "de-DE-FlorianMultilingualNeural" },
  { locale: "de-DE", gender: "female", tier: "standard", voiceId: "de-DE-KatjaNeural" },
  { locale: "de-DE", gender: "male", tier: "standard", voiceId: "de-DE-ConradNeural" },
];

const DIAGNOSTIC_TEXT: Record<AuditLocale, string> = {
  "en-GB": "Dr Álvarez thoroughly reviewed the BBC report on 22 July 2026. The total was £1,250.50, and the café reopened at 8:05 a.m.",
  "en-US": "Dr. Álvarez carefully reviewed the NASA report on July 22, 2026. The total was $1,250.50, and the café reopened at 8:05 a.m.",
  "es-ES": "La doctora Álvarez revisó el informe de la UE el 22 de julio de 2026. Costó 1.250,50 euros y el pingüino llegó al café a las 8:05.",
  "fr-FR": "La docteure Álvarez a relu le rapport de l'ONU le 22 juillet 2026. Il coûtait 1 250,50 euros et l'écureuil est arrivé au café à 8 h 05.",
  "de-DE": "Dr. Álvarez prüfte den EU-Bericht am 22. Juli 2026. Er kostete 1.250,50 Euro, und das Eichhörnchen kam um 8:05 Uhr ins Café.",
};

const CONTENT_TEXT: Record<AuditLocale, Record<Exclude<AuditSample["kind"], "voice">, string>> = {
  "en-GB": {
    word: "thorough",
    verb: "had absorbed",
    sentence: "Although the result was unexpected, she explained it calmly and clearly.",
    dialogue: "Could you send the revised figures by Friday? Yes, I'll check them this afternoon.",
    short_article: "A small coastal town has reopened its historic library after a careful two-year restoration. Local students helped catalogue the oldest books before the doors opened.",
    long_article: "For decades, city planners treated shade as a pleasant extra rather than essential infrastructure. That view is changing as hotter summers make ordinary streets difficult to use. Researchers now map surface temperatures block by block, then compare them with tree cover, bus stops and walking routes. The results often show that the hottest neighbourhoods also have the fewest public resources. Planting mature trees is not a quick fix, because roots need room and young trees need years of care. Some councils therefore combine planting with lighter paving, covered seating and drinking-water points. The aim is restrained and practical: make daily journeys safer without turning every street into a costly showcase.",
  },
  "en-US": {
    word: "route",
    verb: "had learned",
    sentence: "Although the result was unexpected, she explained it calmly and clearly.",
    dialogue: "Could you send the revised numbers by Friday? Sure, I'll check them this afternoon.",
    short_article: "A small coastal town has reopened its historic library after a careful two-year restoration. Local students helped catalog the oldest books before the doors opened.",
    long_article: "For decades, city planners treated shade as a pleasant extra rather than essential infrastructure. That view is changing as hotter summers make ordinary streets difficult to use. Researchers now map surface temperatures block by block, then compare them with tree cover, bus stops, and walking routes. The results often show that the hottest neighborhoods also have the fewest public resources. Planting mature trees is not a quick fix, because roots need room and young trees need years of care. Some cities therefore combine planting with lighter pavement, covered seating, and drinking-water stations. The aim is restrained and practical: make daily trips safer without turning every street into a costly showcase.",
  },
  "es-ES": {
    word: "vergüenza",
    verb: "habríamos llegado",
    sentence: "Aunque el resultado fue inesperado, ella lo explicó con calma y claridad.",
    dialogue: "¿Podrías enviarme las cifras revisadas antes del viernes? Sí, las comprobaré esta tarde.",
    short_article: "Una pequeña ciudad costera ha reabierto su biblioteca histórica tras dos años de restauración. Estudiantes locales ayudaron a catalogar los libros más antiguos antes de la apertura.",
    long_article: "Durante décadas, los urbanistas consideraron la sombra un detalle agradable y no una infraestructura esencial. Esa idea está cambiando porque los veranos más calurosos dificultan el uso de calles normales. Ahora los investigadores comparan la temperatura de cada manzana con los árboles, las paradas de autobús y las rutas peatonales. Los resultados suelen mostrar que los barrios más cálidos también tienen menos recursos públicos. Plantar árboles adultos no es una solución rápida: las raíces necesitan espacio y los ejemplares jóvenes requieren años de cuidado. Por eso, algunas ciudades combinan la plantación con pavimentos claros, asientos cubiertos y fuentes de agua. El objetivo es práctico: hacer más seguros los trayectos diarios sin convertir cada calle en un proyecto costoso.",
  },
  "fr-FR": {
    word: "écureuil",
    verb: "nous nous serions aperçus",
    sentence: "Bien que le résultat soit inattendu, elle l'a expliqué avec calme et clarté.",
    dialogue: "Pourriez-vous envoyer les chiffres corrigés avant vendredi ? Oui, je les vérifierai cet après-midi.",
    short_article: "Une petite ville côtière a rouvert sa bibliothèque historique après deux ans de restauration. Des élèves ont aidé à cataloguer les livres les plus anciens avant l'ouverture.",
    long_article: "Pendant des décennies, les urbanistes ont considéré l'ombre comme un agrément plutôt que comme une infrastructure essentielle. Cette vision change, car les étés plus chauds rendent les rues ordinaires difficiles à utiliser. Les chercheurs comparent désormais la température de chaque quartier avec les arbres, les arrêts de bus et les itinéraires piétons. Les résultats montrent souvent que les zones les plus chaudes disposent aussi de moins de services publics. Planter de grands arbres n'est pas une solution rapide : les racines ont besoin d'espace et les jeunes arbres exigent des années de soins. Certaines villes associent donc plantations, revêtements clairs, bancs couverts et points d'eau. L'objectif reste simple : rendre les trajets quotidiens plus sûrs sans transformer chaque rue en vitrine coûteuse.",
  },
  "de-DE": {
    word: "Eichhörnchen",
    verb: "wir wären angekommen",
    sentence: "Obwohl das Ergebnis unerwartet war, erklärte sie es ruhig und deutlich.",
    dialogue: "Könnten Sie die korrigierten Zahlen bis Freitag schicken? Ja, ich prüfe sie heute Nachmittag.",
    short_article: "Eine kleine Küstenstadt hat ihre historische Bibliothek nach zwei Jahren Restaurierung wiedereröffnet. Schülerinnen und Schüler halfen, die ältesten Bücher zu katalogisieren.",
    long_article: "Jahrzehntelang betrachteten Stadtplaner Schatten als angenehme Zugabe und nicht als wichtige Infrastruktur. Diese Sicht ändert sich, weil heißere Sommer selbst gewöhnliche Straßen schwer nutzbar machen. Forschende vergleichen heute die Temperatur einzelner Häuserblöcke mit Bäumen, Bushaltestellen und Fußwegen. Die Ergebnisse zeigen oft, dass die heißesten Viertel zugleich weniger öffentliche Angebote haben. Große Bäume zu pflanzen ist keine schnelle Lösung: Wurzeln brauchen Platz, und junge Bäume benötigen jahrelange Pflege. Manche Städte verbinden neue Bäume deshalb mit hellen Belägen, überdachten Sitzplätzen und Trinkwasserstellen. Das Ziel ist sachlich und praktisch: tägliche Wege sicherer machen, ohne jede Straße in ein teures Vorzeigeprojekt zu verwandeln.",
  },
};

function selectedVoice(locale: AuditLocale, gender: AuditGender): AuditVoice {
  return VOICES.find((voice) => voice.locale === locale && voice.gender === gender && voice.tier === "multilingual")
    ?? VOICES.find((voice) => voice.locale === locale && voice.gender === gender)
    ?? VOICES[0];
}

function voiceSamples(): AuditSample[] {
  return VOICES.map((voice) => ({
    id: `voice-${voice.voiceId}`,
    locale: voice.locale,
    kind: "voice",
    text: DIAGNOSTIC_TEXT[voice.locale],
    voiceId: voice.voiceId,
    gender: voice.gender,
    tier: voice.tier,
  }));
}

function contentSamples(): AuditSample[] {
  const locales = Object.keys(CONTENT_TEXT) as AuditLocale[];
  return locales.flatMap((locale) => {
    const content = CONTENT_TEXT[locale];
    return (Object.entries(content) as Array<[Exclude<AuditSample["kind"], "voice">, string]>).map(
      ([kind, text], index) => {
        const gender: AuditGender = kind === "dialogue" && index % 2 === 0 ? "male" : "female";
        const voice = selectedVoice(locale, gender);
        return {
          id: `${locale}-${kind}`,
          locale,
          kind,
          text,
          voiceId: voice.voiceId,
          gender: voice.gender,
          tier: voice.tier,
        };
      },
    );
  });
}

export async function generateAudioAuditSuiteAction(input: unknown): Promise<AudioAuditResult> {
  if (process.env.VERCEL_ENV === "production") return { ok: false, reason: "preview_only" };

  const parsed = auditSuiteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid_input" };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.email !== "test@nexuswork.app") return { ok: false, reason: "unauthorized" };

  const samples = parsed.data.suite === "voices" ? voiceSamples() : contentSamples();
  const rows = await runWithConcurrency(samples, 3, async (sample): Promise<AudioAuditRow> => {
    const startedAt = Date.now();
    try {
      const url = await getOrCreateExaminerAudioUrl({
        text: sample.text,
        voiceId: sample.voiceId,
        modelId: "azure-neural-audit-baseline-v1",
      });
      return {
        ...sample,
        ok: true,
        url,
        latencyMs: Date.now() - startedAt,
        chars: sample.text.length,
      };
    } catch (error) {
      return {
        ...sample,
        ok: false,
        url: "",
        latencyMs: Date.now() - startedAt,
        chars: sample.text.length,
        error: error instanceof Error ? error.message.slice(0, 180) : "Unknown synthesis error",
      };
    }
  });

  return { ok: true, rows, generatedAt: new Date().toISOString() };
}
