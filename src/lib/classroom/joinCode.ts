import { randomInt } from "node:crypto";

// Join codes are 8 chars from an UNAMBIGUOUS base32-ish alphabet: A-Z minus the
// look-alikes I/O/L, plus digits 2-9 (no 0/1). Every char is within the DB
// constraint `join_code ~ '^[A-Z2-9]{8}$'` (migration 0030), so a generated code
// always passes the check. 31 symbols ^ 8 ≈ 8.5e11 (~40 bits) — collisions are
// vanishingly rare and the unique constraint + insert retry handles them anyway.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const JOIN_CODE_LENGTH = 8;

/** A cryptographically-random, unambiguous, DB-regex-valid join code. */
export function generateJoinCode(): string {
  let code = "";
  for (let i = 0; i < JOIN_CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}
