import { z } from "zod";
import { examSchema } from "@/lib/exercises/types";
import { articleTuningSchema } from "@/lib/teaching/articleProfiles";

// CEFR levels used for the optional self-reported level (until a placement test
// sets it automatically in a later phase).
export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const cefrSchema = z.enum(CEFR_LEVELS);
export type CefrLevel = (typeof CEFR_LEVELS)[number];

// Full language list, used for BOTH the interface language and the native
// language (L1 explanation layer, Phase 1). English first (default), then
// alphabetical by label. Interface translation lands in a later phase; the
// option is selectable now so the choice is stored.
export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "af", label: "Afrikaans" },
  { code: "sq", label: "Albanian" },
  { code: "am", label: "Amharic" },
  { code: "ar", label: "Arabic" },
  { code: "hy", label: "Armenian" },
  { code: "az", label: "Azerbaijani" },
  { code: "eu", label: "Basque" },
  { code: "bn", label: "Bengali" },
  { code: "bg", label: "Bulgarian" },
  { code: "ca", label: "Catalan" },
  { code: "zh", label: "Chinese" },
  { code: "hr", label: "Croatian" },
  { code: "cs", label: "Czech" },
  { code: "da", label: "Danish" },
  { code: "nl", label: "Dutch" },
  { code: "et", label: "Estonian" },
  { code: "tl", label: "Filipino" },
  { code: "fi", label: "Finnish" },
  { code: "fr", label: "French" },
  { code: "gl", label: "Galician" },
  { code: "ka", label: "Georgian" },
  { code: "de", label: "German" },
  { code: "el", label: "Greek" },
  { code: "gu", label: "Gujarati" },
  { code: "ha", label: "Hausa" },
  { code: "he", label: "Hebrew" },
  { code: "hi", label: "Hindi" },
  { code: "hu", label: "Hungarian" },
  { code: "is", label: "Icelandic" },
  { code: "ig", label: "Igbo" },
  { code: "id", label: "Indonesian" },
  { code: "ga", label: "Irish" },
  { code: "it", label: "Italian" },
  { code: "ja", label: "Japanese" },
  { code: "kn", label: "Kannada" },
  { code: "kk", label: "Kazakh" },
  { code: "ko", label: "Korean" },
  { code: "lv", label: "Latvian" },
  { code: "lt", label: "Lithuanian" },
  { code: "mk", label: "Macedonian" },
  { code: "ms", label: "Malay" },
  { code: "ml", label: "Malayalam" },
  { code: "mr", label: "Marathi" },
  { code: "mn", label: "Mongolian" },
  { code: "ne", label: "Nepali" },
  { code: "no", label: "Norwegian" },
  { code: "fa", label: "Persian" },
  { code: "pl", label: "Polish" },
  { code: "pt", label: "Portuguese" },
  { code: "pa", label: "Punjabi" },
  { code: "ro", label: "Romanian" },
  { code: "ru", label: "Russian" },
  { code: "sr", label: "Serbian" },
  { code: "si", label: "Sinhala" },
  { code: "sk", label: "Slovak" },
  { code: "sl", label: "Slovenian" },
  { code: "es", label: "Spanish" },
  { code: "sw", label: "Swahili" },
  { code: "sv", label: "Swedish" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "th", label: "Thai" },
  { code: "tr", label: "Turkish" },
  { code: "uk", label: "Ukrainian" },
  { code: "ur", label: "Urdu" },
  { code: "uz", label: "Uzbek" },
  { code: "vi", label: "Vietnamese" },
  { code: "cy", label: "Welsh" },
  { code: "yo", label: "Yoruba" },
  { code: "zu", label: "Zulu" },
] as const;

// Accept any language code from the list (validated app-side via the selects;
// the DB column has no check constraint).
export const uiLanguageSchema = z.string().trim().min(2).max(20);

// Preference bag stored as JSONB so new phases add keys without a migration.
export const preferencesSchema = z
  .object({
    audio: z.object({ defaultPlaybackRate: z.number().min(0.5).max(2) }).partial().optional(),
    language: z.object({ explanationsInNativeLanguage: z.boolean() }).partial().optional(),
    // Teaching Mode ("Learn") onboarding state: whether placement is done + the
    // chosen interest topic that seeds the first feed + the chosen CONTENT language
    // (the language the news/lessons are in — en/es/fr; defaults from the exam).
    // savedArticles = bookmarked-article snapshots (Learn portal). MUST be declared
    // here: updateProfileAction parses the whole preferences bag through this
    // schema on every Settings save, and zod strips undeclared keys — an
    // undeclared field would silently vanish on the next Settings save.
    learn: z
      .object({
        onboarded: z.boolean(),
        topic: z.string().max(60),
        contentLanguage: z.string().max(8),
        // Learn proficiency is authoritative per TARGET language. cefr_level
        // remains as a compatibility fallback for existing users and exam mode.
        levelByLanguage: z.record(z.string().max(8), cefrSchema),
        // Independent bounded adjustments: length votes never change difficulty,
        // and difficulty votes never change the requested word range.
        articleTuningByLanguage: z.record(z.string().max(8), articleTuningSchema),
        // User-configurable cap on new words promoted to active learning per day
        // (vocab pipeline tier-1). Undefined => DEFAULT_DAILY_SAVE_LIMIT applies.
        dailySaveLimit: z.number().int().min(1).max(50),
        savedArticles: z
          .array(
            z.object({
              id: z.string().max(80),
              title: z.string().max(300),
              source: z.string().max(120),
              image: z.string().max(600).nullable(),
              topic: z.string().max(60),
              savedAt: z.string().max(40),
            }),
          )
          .max(50),
      })
      .partial()
      .optional(),
    // Walkthrough-tour completion: tour key -> ISO date completed. MUST be
    // declared here (zod strips undeclared keys on every Settings save) AND
    // threaded through settings/page.tsx + SettingsForm's payload, or any
    // Settings save wipes it (the preferences three-wiring rule).
    tours: z.record(z.string(), z.string()).optional(),
  })
  .default({});
export type ProfilePreferences = z.infer<typeof preferencesSchema>;

export const DEFAULT_PREFERENCES: ProfilePreferences = {
  audio: { defaultPlaybackRate: 1 },
  language: { explanationsInNativeLanguage: false },
};

// The profile shape the app reads (subset of the profiles row we use).
export interface Profile {
  id: string;
  email: string;
  displayName: string | null;
  nativeLanguage: string | null;
  uiLanguage: string;
  targetExam: string | null;
  examDate: string | null; // ISO yyyy-mm-dd
  cefrLevel: string | null;
  preferences: ProfilePreferences;
}

// Input accepted by updateProfileAction. Every field is optional so the form can
// send a partial patch; absent fields are left untouched.
export const profileUpdateSchema = z.object({
  displayName: z.string().trim().max(80).nullable().optional(),
  nativeLanguage: z.string().trim().max(40).nullable().optional(),
  uiLanguage: uiLanguageSchema.optional(),
  targetExam: examSchema.nullable().optional(),
  examDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date")
    .nullable()
    .optional(),
  cefrLevel: cefrSchema.nullable().optional(),
  preferences: preferencesSchema.optional(),
});
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
