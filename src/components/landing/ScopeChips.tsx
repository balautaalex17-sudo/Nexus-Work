// Honest hero trust/scope chips — the breadth + value read in one glance,
// replacing the fabricated "exam readiness %" the logged-out hero used to show.
// Facts only, no invented personal metric.

const CHIPS = ["9 exams", "A1–C2", "Marked instantly", "Free to start"];

export function ScopeChips() {
  return (
    <ul className="flex flex-wrap gap-2">
      {CHIPS.map((chip) => (
        <li
          key={chip}
          className="rounded-full border border-[#DED8CF] bg-[#FFFDF8] px-3.5 py-1.5 text-[12px] font-semibold text-[#5C5C50]"
        >
          {chip}
        </li>
      ))}
    </ul>
  );
}
