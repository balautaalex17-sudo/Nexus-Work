// Teaching Mode ("Learn") — the acquisition track.
//
// ISOLATION RULE (one-way dependency): this namespace MAY import from the shared
// engine (the generator, the content/audio caches, the Azure speech clients),
// but the exam-prep engine (src/lib/exercises/) must NEVER import from
// src/lib/teaching/. The only data bridge to exam-prep is the shared
// `mistake_log`, written through the existing `history` column with
// mode='teaching'. Keeping this one-way keeps the Personal Language Graph out of
// the exam-grading paths.
//
// SEAM NOTE (for Phase E / the first teaching write): once a conversation attempt
// is persisted to `history` with mode='teaching', every exam-prep history read
// must filter `mode='exam'` so teaching attempts don't pollute exam analytics.
// That filter must land in the SAME change that introduces the teaching write —
// there must never be a window where teaching rows exist but exam reads are
// unfiltered.

export const EXAM_MODE = "exam" as const;
export const TEACHING_MODE = "teaching" as const;
export type HistoryMode = typeof EXAM_MODE | typeof TEACHING_MODE;

export type SessionStatus = "active" | "completed";
