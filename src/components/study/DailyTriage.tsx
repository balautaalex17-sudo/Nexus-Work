import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { DailyTriage as DailyTriageData } from "@/actions/study";

// The daily triage checklist. Each item shows a clear done vs pending state:
// done items get a green check and a muted row; pending items show their CTA.
// "Done" is inferred (review cleared, paper completed today) — see getDailyTriage.

function CheckIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#5D7052"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function PendingDot() {
  return <span className="h-2.5 w-2.5 rounded-full border-2 border-[#C18C5D]" aria-hidden="true" />;
}

export async function DailyTriage({ data }: { data: DailyTriageData }) {
  const t = await getTranslations("dashboard.dailyTriage");
  return (
    <div className="space-y-3">
      {data.items.map((item) => (
        <Card
          key={item.kind}
          shapeIndex={0}
          className={`flex flex-wrap items-center gap-4 p-5 ${item.done ? "opacity-70" : ""}`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FFFCF4]">
            {item.done ? <CheckIcon /> : <PendingDot />}
          </span>
          <div className="min-w-0 flex-1">
            <p className={`font-bold text-[#2C2C24] ${item.done ? "line-through decoration-[#5D7052]/40" : ""}`}>
              {item.title}
            </p>
            <p className="text-sm text-[#78786C]">{item.detail}</p>
          </div>
          <div className="shrink-0">
            {item.done ? (
              <span className="text-sm font-bold text-[#5D7052]">{t("done")}</span>
            ) : (
              <Link href={item.href}>
                <Button variant="outline" size="sm">
                  {item.cta}
                </Button>
              </Link>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
