import { HugeiconsIcon } from "@hugeicons/react";
import File02Icon from "@hugeicons/core-free-icons/File02Icon";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { HistoryRow } from "@/actions/history";
import { attemptHref, partLabel } from "@/lib/dashboard/format";

// Completed-papers table with one-click review links. Moved here from the
// Dashboard. Pure presentational server component.

export async function CompletedPapersTable({ history }: { history: HistoryRow[] }) {
  const t = await getTranslations("dashboard.completedPapers");
  if (history.length === 0) {
    return (
      <Card shapeIndex={0} className="grid gap-6 p-8 md:grid-cols-[auto_1fr] md:items-center md:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FFFCF4] text-[#5D7052] md:mx-0">
          <HugeiconsIcon icon={File02Icon} size={26} aria-hidden />
        </div>
        <div className="text-center md:text-left">
          <p className="mb-2 font-display text-2xl font-bold text-[#2C2C24]">
            {t("emptyTitle")}
          </p>
          <p className="mb-5 max-w-xl text-[#676256]">{t("emptyBody")}</p>
          <div className="flex flex-wrap justify-center gap-3 md:justify-start">
            <Link href="/practice">
              <Button size="sm">{t("startPaper")}</Button>
            </Link>
            <Link href="/dashboard/mistakes">
              <Button variant="outline" size="sm">
                {t("openMistakesHub")}
              </Button>
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card shapeIndex={0} className="overflow-hidden p-0">
      {/* Mobile: a tappable card per paper (the whole row opens the review) —
          native, no horizontal scroll. Desktop (>= md): the full table. */}
      <div className="space-y-2.5 p-4 md:hidden">
        {history.map((row) => (
          <Link
            key={row.id}
            href={attemptHref(row)}
            className="block rounded-2xl border border-[#E6DCCD] bg-[#FFFCF4] p-4 transition-transform active:scale-[0.99]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex rounded-full bg-[#E6DCCD] px-2.5 py-0.5 text-xs font-bold text-[#4A4A40]">
                {row.exam}
              </span>
              <span className="font-display font-bold text-[#2C2C24]">
                {row.score}
                <span className="text-[#6E6A5B]"> / {row.max_score}</span>
              </span>
            </div>
            <p className="mt-2 font-semibold text-[#2C2C24]">{partLabel(row)}</p>
            <p className="line-clamp-1 text-sm text-[#676256]">{row.title}</p>
            <p className="mt-1 text-xs text-[#6E6A5B]">
              {new Date(row.created_at).toLocaleDateString()}
            </p>
          </Link>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="paper-table min-w-[640px]">
          <thead>
            <tr>
              <th className="pl-8">{t("colDate")}</th>
              <th>{t("colExam")}</th>
              <th>{t("colPart")}</th>
              <th>{t("colTitle")}</th>
              <th>{t("colScore")}</th>
              <th className="pr-8 text-right">{t("colReview")}</th>
            </tr>
          </thead>
          <tbody>
            {history.map((row) => (
              <tr key={row.id} className="transition-colors hover:bg-[#183F73]/5">
                <td className="pl-8">{new Date(row.created_at).toLocaleDateString()}</td>
                <td>
                  <span className="inline-flex rounded-full bg-[#E6DCCD] px-2.5 py-0.5 text-xs font-bold text-[#4A4A40]">
                    {row.exam}
                  </span>
                </td>
                <td className="font-semibold">{partLabel(row)}</td>
                <td className="text-[#676256]">{row.title}</td>
                <td className="font-display font-bold">
                  {row.score}
                  <span className="text-[#6E6A5B]"> / {row.max_score}</span>
                </td>
                <td className="pr-8 text-right">
                  <Link href={attemptHref(row)} className="font-bold text-[#183F73]">
                    {t("open")}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
