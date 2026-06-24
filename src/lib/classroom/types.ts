import { z } from "zod";

// Zod input schemas + the row shapes the classroom actions return. Kept in a
// plain module (no "use server") so client components can import the types and
// schemas without pulling in server actions.

export const classNameSchema = z
  .string()
  .trim()
  .min(1, "Give the class a name.")
  .max(80, "Keep the class name under 80 characters.");

export const createClassSchema = z.object({ name: classNameSchema });
export type CreateClassInput = z.infer<typeof createClassSchema>;

// Join codes are normalized to upper-case; the DB helper also trims/uppercases.
export const joinCodeSchema = z
  .string()
  .trim()
  .min(1, "Enter a class code.")
  .max(16, "That code is too long.");

export const joinClassSchema = z.object({ code: joinCodeSchema });
export type JoinClassInput = z.infer<typeof joinClassSchema>;

/** A class the caller teaches. `memberCount` is filled by list/roster reads. */
export interface ClassRow {
  id: string;
  name: string;
  joinCode: string;
  archivedAt: string | null;
  createdAt: string;
  memberCount?: number;
}

/** A class the caller is a member of (student view). The teacher's name is not
 * shown because a student cannot read the teacher's profile under RLS. */
export interface MemberClassRow {
  id: string;
  name: string;
  joinedAt: string;
}

/** Outcome of a join-by-code attempt; the client maps it to a localized message. */
export type JoinStatus = "joined" | "not_found" | "rate_limited" | "error";

export const createAssignmentSchema = z.object({
  classId: z.string().uuid(),
  exam: z.string().min(1),
  part: z.string().min(1),
  deadline: z.string().min(1).optional(),
});
export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;

/** An assignment as the teacher sees it (with a submission count). */
export interface AssignmentRow {
  id: string;
  exam: string | null;
  part: string | null;
  customTestId: string | null;
  deadline: string | null;
  createdAt: string;
  submittedCount: number;
}

export type AssignmentStatus = "todo" | "submitted" | "locked";

/** An assignment as a student sees it, with their own status. */
export interface StudentAssignmentRow {
  id: string;
  classId: string;
  className: string;
  exam: string | null;
  part: string | null;
  customTestId: string | null;
  deadline: string | null;
  status: AssignmentStatus;
  historyId: string | null;
}

/** One row of a class roster (teacher view). Non-PII fields only. */
export interface RosterRow {
  studentId: string;
  displayName: string | null;
  cefrLevel: string | null;
  targetExam: string | null;
  joinedAt: string;
}
