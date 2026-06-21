import { z } from "zod";
import { examSchema } from "@/lib/exercises/types";

// CEFR levels used for the optional self-reported level (until a placement test
// sets it automatically in a later phase).
export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const cefrSchema = z.enum(CEFR_LEVELS);
export type CefrLevel = (typeof CEFR_LEVELS)[number];

// UI languages the app interface is available in. Only English today; the field
// exists so the settings hub has a home for it when more land.
export const UI_LANGUAGES = [{ code: "en", label: "English" }] as const;
export const uiLanguageSchema = z.enum(["en"]);

// Common native languages offered for the L1 explanation layer (Phase 1).
export const NATIVE_LANGUAGES = [
  { code: "ro", label: "Romanian" },
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "pt", label: "Portuguese" },
  { code: "pl", label: "Polish" },
  { code: "uk", label: "Ukrainian" },
  { code: "tr", label: "Turkish" },
  { code: "ar", label: "Arabic" },
  { code: "zh", label: "Chinese" },
] as const;

// Preference bag stored as JSONB so new phases add keys without a migration.
export const preferencesSchema = z
  .object({
    audio: z.object({ defaultPlaybackRate: z.number().min(0.5).max(2) }).partial().optional(),
    language: z.object({ explanationsInNativeLanguage: z.boolean() }).partial().optional(),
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
