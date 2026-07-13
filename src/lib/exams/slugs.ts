// Client-safe slug classification (KTD8 of the IELTS R/L/S plan).
//
// Many decisions in the codebase route off `part.startsWith("listening_"/
// "speaking_")` string gates. Those gates are NOT enforced by `tsc` — they
// compile green while silently misrouting the IELTS slugs (`ielts_listening_*`,
// `ielts_speaking_*`, `ielts_reading_*`), which do not share the Cambridge
// prefixes. These helpers are the single place every such gate reads, so a new
// exam family (IELTS now; DELE/DELF/TOEFL later) extends classification once
// here instead of in a dozen scattered prefix checks.
//
// Behaviour for the existing Cambridge slugs is identical to the prefix checks
// they replace (`listening_part*` ⊂ `listening_*`, `speaking_part*` ⊂
// `speaking_*`), so swapping the call sites is behaviour-preserving.

/** Reading parts: Cambridge reading_part5-7, IELTS reading, and DELE reading. */
export function isReadingSlug(slug: string): boolean {
  return (
    slug === "part5" ||
    slug === "part6" ||
    slug === "part7" ||
    slug.startsWith("ielts_reading_") ||
    slug.startsWith("dele_reading_") ||
    slug.startsWith("delf_reading_") ||
    slug.startsWith("goethe_reading_") ||
    slug.startsWith("toefl_reading_")
  );
}

/** Listening parts: Cambridge listening_part1-4, IELTS listening, and DELE listening. */
export function isListeningSlug(slug: string): boolean {
  return (
    slug.startsWith("listening_") ||
    slug.startsWith("ielts_listening_") ||
    slug.startsWith("dele_listening_") ||
    slug.startsWith("delf_listening_") ||
    slug.startsWith("goethe_listening_") ||
    slug.startsWith("toefl_listening_")
  );
}

/** Speaking parts: Cambridge speaking_part1-4, IELTS speaking, and DELE speaking. */
export function isSpeakingSlug(slug: string): boolean {
  return (
    slug.startsWith("speaking_") ||
    slug.startsWith("ielts_speaking_") ||
    slug.startsWith("dele_speaking_") ||
    slug.startsWith("delf_speaking_") ||
    slug.startsWith("goethe_speaking_") ||
    slug.startsWith("toefl_speaking_")
  );
}
