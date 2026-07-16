// Client-safe Zod schemas + types for the timed-mock sessions feature (Phase 5).
// No "use server", no DB or Node imports — imported by BOTH the server actions
// and the client runner, mirroring the client-safe contract module pattern in
// src/lib/listening/audioKeys.ts.

import { z } from "zod";
import { examSchema, exerciseSchema, partSchema } from "@/lib/exercises/types";
import { writingGenreSchema } from "@/lib/exercises/writing";
import { examDraftMetaSchema } from "@/lib/mock/examDrafts";

// Which preset a session runs. "custom" sittings come from a saved custom_tests
// definition; the others are official paper assemblies (see lib/mock/papers.ts).
export const mockTemplateSchema = z.enum(["reading_uoe", "listening", "writing", "full", "custom"]);
export type MockTemplate = z.infer<typeof mockTemplateSchema>;

// A paper's grading/runtime shape. "auto" = exact-match reading/UoE/listening
// scored server-side; "writing" = AI-graded essays; "speaking" = live simulator.
export const mockPaperKindSchema = z.enum(["auto", "writing", "listening", "speaking"]);
export type MockPaperKind = z.infer<typeof mockPaperKindSchema>;

export const mockPaperPartSchema = z.object({
  part: partSchema,
  genre: writingGenreSchema.optional(),
});
export type MockPaperPart = z.infer<typeof mockPaperPartSchema>;

// A single paper inside a sitting: an ordered set of parts under ONE paper-level
// countdown (timing is per-paper, not per-part — see KTD2 in the plan).
export const mockPaperDefinitionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  kind: mockPaperKindSchema,
  parts: z.array(mockPaperPartSchema).min(1),
  timeLimitSec: z.number().int().positive(),
});
export type MockPaperDefinition = z.infer<typeof mockPaperDefinitionSchema>;

export const mockSessionDefinitionSchema = z.object({
  exam: examSchema,
  template: mockTemplateSchema,
  papers: z.array(mockPaperDefinitionSchema).min(1),
});
export type MockSessionDefinition = z.infer<typeof mockSessionDefinitionSchema>;

export const mockPaperStatusSchema = z.enum(["pending", "running", "done"]);
export type MockPaperStatus = z.infer<typeof mockPaperStatusSchema>;

// Per-paper live state. `exercises` are generated up front and stored so a
// refresh resumes the same content; `deadlineAt` is the server-stamped clock
// the client computes remaining time from (KTD4).
export const mockPaperProgressSchema = z.object({
  exercises: z.array(exerciseSchema).default([]),
  deadlineAt: z.string().optional(),
  attemptIds: z.array(z.string()).default([]),
  status: mockPaperStatusSchema.default("pending"),
});
export type MockPaperProgress = z.infer<typeof mockPaperProgressSchema>;

export const mockSessionProgressSchema = z.object({
  stepIndex: z.number().int().min(0).default(0),
  papers: z.array(mockPaperProgressSchema).default([]),
});
export type MockSessionProgress = z.infer<typeof mockSessionProgressSchema>;

export const mockSessionStatusSchema = z.enum(["in_progress", "submitted", "abandoned"]);
export type MockSessionStatus = z.infer<typeof mockSessionStatusSchema>;

// A saved custom-test definition (custom_tests.definition). Legacy tests store
// only the spec; teacher-approved AI drafts freeze validated exercises in-place.
export const customTestDefinitionSchema = z.object({
  exam: examSchema,
  parts: z.array(mockPaperPartSchema).min(1).max(13),
  topic: z.string().trim().max(120).optional(),
  // Present on AI-generated teacher drafts. Legacy custom tests intentionally
  // keep this optional and continue to generate fresh content on every launch.
  draft: examDraftMetaSchema.optional(),
});
export type CustomTestDefinition = z.infer<typeof customTestDefinitionSchema>;

// The shape the runner receives from getMockSessionAction.
export interface MockSessionView {
  id: string;
  exam: string;
  template: MockTemplate;
  status: MockSessionStatus;
  definition: MockSessionDefinition;
  progress: MockSessionProgress;
}
