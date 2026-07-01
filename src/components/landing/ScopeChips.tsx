// Honest hero trust/scope chips — the breadth + value read in one glance,
// replacing the fabricated "exam readiness %" the logged-out hero used to show.
// Facts only, no invented personal metric. Localized: the WORDS translate; the
// facts/numbers ("9", "A1–C2") stay.

import { getTranslations } from "next-intl/server";

export async function ScopeChips() {
  const t = await getTranslations("landing");
  const chips = [t("scope.exams"), t("scope.levels"), t("scope.markedInstantly"), t("scope.freeToStart")];
  return (
    <ul className="flex flex-wrap gap-2">
      {chips.map((chip) => (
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
