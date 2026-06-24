// "Built for real exams" — the breadth band. Shows the actual exams the
// platform supports (from the exam registry: Cambridge KET–CPE, IELTS, TOEFL,
// Spanish DELE, French DELF/DALF). No unbuilt exams (honesty), no fabricated
// counts. Static / server-rendered; nodes sit on a faint dotted line on wide
// screens, wrap on phones.

const EXAMS: { code: string; sub: string; color: string }[] = [
  { code: "KET", sub: "A2 Key", color: "#5D7052" },
  { code: "PET", sub: "B1 Preliminary", color: "#5D7052" },
  { code: "FCE", sub: "B2 First", color: "#2C2C24" },
  { code: "CAE", sub: "C1 Advanced", color: "#183F73" },
  { code: "CPE", sub: "C2 Proficiency", color: "#183F73" },
  { code: "IELTS", sub: "Academic & General", color: "#C18C5D" },
  { code: "TOEFL", sub: "iBT", color: "#2C2C24" },
  { code: "DELE", sub: "Español A1–C2", color: "#C18C5D" },
  { code: "DELF", sub: "Français A1–C2", color: "#183F73" },
];

export function ExamConstellation() {
  return (
    <div className="relative">
      {/* The connecting line, only where the nodes sit in a single row. */}
      <div
        aria-hidden
        className="absolute left-0 right-0 top-1/2 hidden -translate-y-1/2 border-t border-dashed border-[#DED8CF] xl:block"
      />
      <ul className="relative flex flex-wrap items-start justify-center gap-x-6 gap-y-6 sm:gap-x-8 xl:flex-nowrap xl:justify-between">
        {EXAMS.map((exam) => (
          <li key={exam.code} className="flex flex-col items-center text-center">
            <span className="mb-1.5 block h-2 w-2 rounded-full" style={{ background: exam.color }} aria-hidden />
            <span className="font-display text-xl font-bold leading-none" style={{ color: exam.color }}>
              {exam.code}
            </span>
            <span className="mt-1 text-[11px] font-medium uppercase tracking-wide text-[#A6A192]">
              {exam.sub}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
