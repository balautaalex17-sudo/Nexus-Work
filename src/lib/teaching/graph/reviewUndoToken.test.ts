import { describe, expect, it } from "vitest";
import { openReviewUndoToken, sealReviewUndoToken, type ReviewUndoPayload } from "./reviewUndoToken";

const NOW = Date.parse("2026-07-21T12:00:00.000Z");
const USER_ID = "11111111-1111-4111-8111-111111111111";
const WORD_ID = "22222222-2222-4222-8222-222222222222";
const SECRET = "test-secret-that-is-long-enough";

const payload: ReviewUndoPayload = {
  version: 1,
  userId: USER_ID,
  wordId: WORD_ID,
  issuedAt: NOW,
  before: {
    srs: { reps: 1, ease: 2.5, intervalDays: 1, due: "2026-07-21T12:00:00.000Z", lapses: 0 },
    status: "learning",
    lastSeen: "2026-07-20T12:00:00+00:00",
  },
  after: {
    srs: { reps: 2, ease: 2.5, intervalDays: 6, due: "2026-07-27T12:00:00.000Z", lapses: 0 },
    status: "learning",
    lastSeen: "2026-07-21T12:00:00.000Z",
  },
};

describe("review undo tokens", () => {
  it("round-trips an authentic recent snapshot", () => {
    const token = sealReviewUndoToken(payload, SECRET);
    expect(openReviewUndoToken(token, SECRET, USER_ID, NOW + 1_000)).toEqual(payload);
  });

  it("rejects tampering, another user, and expired tokens", () => {
    const token = sealReviewUndoToken(payload, SECRET);
    const tampered = `${token.slice(0, -2)}aa`;
    expect(openReviewUndoToken(tampered, SECRET, USER_ID, NOW)).toBeNull();
    expect(openReviewUndoToken(token, SECRET, "33333333-3333-4333-8333-333333333333", NOW)).toBeNull();
    expect(openReviewUndoToken(token, SECRET, USER_ID, NOW + 16 * 60 * 1_000)).toBeNull();
  });
});
