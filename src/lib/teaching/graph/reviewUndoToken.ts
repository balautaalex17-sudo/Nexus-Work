import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const srsStateSchema = z.object({
  reps: z.number().int().nonnegative(),
  ease: z.number().min(1.3).max(10),
  intervalDays: z.number().int().nonnegative(),
  due: z.string().datetime({ offset: true }),
  lapses: z.number().int().nonnegative(),
});

const reviewStateSchema = z.object({
  srs: srsStateSchema,
  status: z.enum(["new", "learning", "known"]),
  lastSeen: z.string().datetime({ offset: true }),
});

export const reviewUndoPayloadSchema = z.object({
  version: z.literal(1),
  userId: z.string().uuid(),
  wordId: z.string().uuid(),
  issuedAt: z.number().int().positive(),
  before: reviewStateSchema,
  after: reviewStateSchema,
});

export type ReviewUndoPayload = z.infer<typeof reviewUndoPayloadSchema>;

function signature(payload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

/** Seal the rollback snapshot so a client cannot forge its own SRS state. */
export function sealReviewUndoToken(payload: ReviewUndoPayload, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${encoded}.${signature(encoded, secret).toString("base64url")}`;
}

/** Verify signature, shape, owner, and the short undo window. */
export function openReviewUndoToken(
  token: string,
  secret: string,
  userId: string,
  now = Date.now(),
): ReviewUndoPayload | null {
  const [encoded, suppliedSignature, extra] = token.split(".");
  if (!encoded || !suppliedSignature || extra) return null;

  const expected = signature(encoded, secret);
  const supplied = Buffer.from(suppliedSignature, "base64url");
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;

  try {
    const parsed = reviewUndoPayloadSchema.safeParse(
      JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")),
    );
    if (!parsed.success || parsed.data.userId !== userId) return null;
    if (now - parsed.data.issuedAt > 15 * 60 * 1000 || parsed.data.issuedAt > now + 30_000) return null;
    return parsed.data;
  } catch {
    return null;
  }
}
