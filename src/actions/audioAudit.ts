"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { runWithConcurrency } from "@/lib/concurrency";
import { getOrCreateExaminerAudioUrl } from "@/lib/speaking/mediaCache";
import {
  listeningVoicePool,
  resolveSpeechPlan,
  voiceForContent,
  type SpeechContentType,
  type SpeechGender,
  type SpeechLocale,
} from "@/lib/speech/profiles";

const auditSuiteSchema = z.object({ suite: z.enum(["voices", "content"]) });
type AuditKind = "voice" | "word" | "verb" | "sentence" | "dialogue" | "short_article" | "long_article";

interface AuditSample {
  id: string;
  locale: SpeechLocale;
  kind: AuditKind;
  text: string;
  voiceId: string;
  gender: SpeechGender;
  rank: "primary" | "fallback";
  contentType: SpeechContentType;
}

export interface AudioAuditRow extends AuditSample {
  ok: boolean;
  url: string;
  latencyMs: number;
  chars: number;
  model: string;
  provider: string;
  error?: string;
}

export type AudioAuditResult =
  | { ok: true; rows: AudioAuditRow[]; generatedAt: string }
  | { ok: false; reason: string };

const LOCALES: SpeechLocale[] = ["en-GB", "en-US", "es-ES", "fr-FR", "de-DE"];
const DIAGNOSTIC_TEXT: Record<SpeechLocale, string> = {
  "en-GB": "Dr Álvarez reviewed the BBC report on 22 July 2026. The total was £1,250.50, and the café reopened at 8:05 a.m.",
  "en-US": "Dr. Álvarez reviewed the NASA report on July 22, 2026. The total was $1,250.50, and the café reopened at 8:05 a.m.",
  "es-ES": "La doctora Álvarez revisó el informe de la UE el 22 de julio de 2026. Costó 1.250,50 euros y el pingüino llegó al café a las 8:05.",
  "fr-FR": "La docteure Álvarez a relu le rapport de l'ONU le 22 juillet 2026. Il coûtait 1 250,50 euros et l'écureuil est arrivé au café à 8 h 05.",
  "de-DE": "Dr. Álvarez prüfte den EU-Bericht am 22. Juli 2026. Er kostete 1.250,50 Euro, und das Eichhörnchen kam um 8:05 Uhr ins Café.",
};

const CONTENT_TEXT: Record<SpeechLocale, Record<Exclude<AuditKind, "voice">, string>> = {
  "en-GB": {
    word: "thorough",
    verb: "had absorbed",
    sentence: "Although the result was unexpected, she explained it calmly and clearly.",
    dialogue: "Could you send the revised figures by Friday? Yes, I'll check them this afternoon.",
    short_article: "A coastal town has reopened its historic library after a careful two-year restoration. Local students catalogued the oldest books before the doors opened.",
    long_article: "For decades, city planners treated shade as a pleasant extra rather than essential infrastructure. That view is changing as hotter summers make ordinary streets difficult to use. Researchers now map temperatures block by block and compare them with tree cover, bus stops, and walking routes. Planting mature trees is not a quick fix, so councils also use lighter paving, covered seating, and drinking-water points. The aim is restrained and practical: make daily journeys safer without turning every street into a costly showcase.",
  },
  "en-US": {
    word: "route",
    verb: "had learned",
    sentence: "Although the result was unexpected, she explained it calmly and clearly.",
    dialogue: "Could you send the revised numbers by Friday? Sure, I'll check them this afternoon.",
    short_article: "A coastal town has reopened its historic library after a careful two-year restoration. Local students cataloged the oldest books before the doors opened.",
    long_article: "For decades, city planners treated shade as a pleasant extra rather than essential infrastructure. That view is changing as hotter summers make ordinary streets difficult to use. Researchers now map temperatures block by block and compare them with tree cover, bus stops, and walking routes. Planting mature trees is not a quick fix, so cities also use lighter pavement, covered seating, and drinking-water stations. The aim is practical: make daily trips safer without turning every street into a costly showcase.",
  },
  "es-ES": {
    word: "vergüenza",
    verb: "habríamos llegado",
    sentence: "Aunque el resultado fue inesperado, ella lo explicó con calma y claridad.",
    dialogue: "¿Podrías enviarme las cifras revisadas antes del viernes? Sí, las comprobaré esta tarde.",
    short_article: "Una ciudad costera ha reabierto su biblioteca histórica tras dos años de restauración. Estudiantes locales catalogaron los libros más antiguos.",
    long_article: "Durante décadas, los urbanistas consideraron la sombra un detalle agradable y no una infraestructura esencial. Esa idea está cambiando porque los veranos más calurosos dificultan el uso de las calles. Ahora se comparan las temperaturas con los árboles, las paradas de autobús y las rutas peatonales. Plantar árboles adultos no es una solución rápida, por lo que algunas ciudades añaden pavimentos claros, asientos cubiertos y fuentes de agua.",
  },
  "fr-FR": {
    word: "écureuil",
    verb: "nous nous serions aperçus",
    sentence: "Bien que le résultat soit inattendu, elle l'a expliqué avec calme et clarté.",
    dialogue: "Pourriez-vous envoyer les chiffres corrigés avant vendredi ? Oui, je les vérifierai cet après-midi.",
    short_article: "Une ville côtière a rouvert sa bibliothèque historique après deux ans de restauration. Des élèves ont catalogué les livres les plus anciens.",
    long_article: "Pendant des décennies, les urbanistes ont considéré l'ombre comme un agrément plutôt que comme une infrastructure essentielle. Cette vision change, car les étés plus chauds rendent les rues difficiles à utiliser. Les chercheurs comparent les températures avec les arbres, les arrêts de bus et les itinéraires piétons. Planter de grands arbres n'est pas une solution rapide, alors certaines villes ajoutent des revêtements clairs, des bancs couverts et des points d'eau.",
  },
  "de-DE": {
    word: "Eichhörnchen",
    verb: "wir wären angekommen",
    sentence: "Obwohl das Ergebnis unerwartet war, erklärte sie es ruhig und deutlich.",
    dialogue: "Könnten Sie die korrigierten Zahlen bis Freitag schicken? Ja, ich prüfe sie heute Nachmittag.",
    short_article: "Eine Küstenstadt hat ihre historische Bibliothek nach zwei Jahren Restaurierung wiedereröffnet. Jugendliche katalogisierten die ältesten Bücher.",
    long_article: "Jahrzehntelang betrachteten Stadtplaner Schatten als angenehme Zugabe und nicht als wichtige Infrastruktur. Diese Sicht ändert sich, weil heißere Sommer gewöhnliche Straßen schwer nutzbar machen. Forschende vergleichen Temperaturen mit Bäumen, Bushaltestellen und Fußwegen. Große Bäume sind keine schnelle Lösung, deshalb ergänzen manche Städte sie durch helle Beläge, überdachte Sitzplätze und Trinkwasserstellen.",
  },
};

const PROFILE_BY_KIND: Record<Exclude<AuditKind, "voice">, SpeechContentType> = {
  word: "vocabulary",
  verb: "vocabulary",
  sentence: "sentence",
  dialogue: "listening",
  short_article: "article",
  long_article: "article",
};

function voiceSamples(): AuditSample[] {
  return LOCALES.flatMap((locale) =>
    (["female", "male"] as const).flatMap((gender) =>
      listeningVoicePool(locale, gender).map((voiceId, index) => ({
        id: `voice-${locale}-${gender}-${index}`,
        locale,
        kind: "voice" as const,
        text: DIAGNOSTIC_TEXT[locale],
        voiceId,
        gender,
        rank: index === 0 ? ("primary" as const) : ("fallback" as const),
        contentType: "listening" as const,
      })),
    ),
  );
}

function contentSamples(): AuditSample[] {
  return LOCALES.flatMap((locale) =>
    (Object.entries(CONTENT_TEXT[locale]) as Array<[Exclude<AuditKind, "voice">, string]>).map(
      ([kind, text]) => ({
        id: `${locale}-${kind}`,
        locale,
        kind,
        text,
        voiceId:
          kind === "dialogue"
            ? listeningVoicePool(locale, "male")[0]
            : voiceForContent(locale, PROFILE_BY_KIND[kind], "female"),
        gender: kind === "dialogue" ? ("male" as const) : ("female" as const),
        rank: "primary" as const,
        contentType: PROFILE_BY_KIND[kind],
      }),
    ),
  );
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
    const plan = resolveSpeechPlan(sample);
    try {
      const url = await getOrCreateExaminerAudioUrl(sample);
      return {
        ...sample,
        ok: true,
        url,
        latencyMs: Date.now() - startedAt,
        chars: sample.text.length,
        model: plan.model,
        provider: plan.provider,
      };
    } catch (error) {
      return {
        ...sample,
        ok: false,
        url: "",
        latencyMs: Date.now() - startedAt,
        chars: sample.text.length,
        model: plan.model,
        provider: plan.provider,
        error: error instanceof Error ? error.message.slice(0, 180) : "Unknown synthesis error",
      };
    }
  });

  return { ok: true, rows, generatedAt: new Date().toISOString() };
}
