// Honest static time estimate for the "Do this next" sublabel ("About ~N min").
// Coarse per-skill buckets (not per-part), so it stays simple and needs no
// per-part copy. Labeled "~N min" in the UI so it reads as an estimate.

type SkillBucket = "reading" | "listening" | "writing" | "speaking" | "use-of-english";

const MINUTES: Record<SkillBucket, number> = {
  reading: 8,
  listening: 10,
  writing: 20,
  speaking: 12,
  "use-of-english": 6,
};

function skillBucket(part: string): SkillBucket {
  if (part.includes("listening")) return "listening";
  if (part.includes("writing")) return "writing";
  if (part.includes("speaking")) return "speaking";
  if (
    part.includes("use_of_english") ||
    part.includes("cloze") ||
    part === "part1" ||
    part === "part2" ||
    part === "part3" ||
    part === "part4"
  ) {
    return "use-of-english";
  }
  return "reading";
}

/** Rough minutes for a single attempt of this part — an honest estimate, not a cap. */
export function estimateSessionMinutes(part: string): number {
  return MINUTES[skillBucket(part)];
}
