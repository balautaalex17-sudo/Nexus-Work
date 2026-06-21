import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { HistoryRow } from "@/actions/history";
import { attemptHref, partLabel } from "@/lib/dashboard/format";

// Completed-papers table with one-click review links. Moved here from the
// Dashboard. Pure presentational server component.

export function CompletedPapersTable({ history }: { history: HistoryRow[] }) {
  if (history.length === 0) {
    return (
      <Card shapeIndex={0} className="grid gap-6 p-8 md:grid-cols-[auto_1fr] md:items-center md:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FFFCF4] text-[#5D7052] md:mx-0">
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <line x1="8" y1="9" x2="16" y2="9" />
            <line x1="8" y1="13" x2="16" y2="13" />
          </svg>
        </div>
        <div className="text-center md:text-left">
          <p className="mb-2 font-display text-2xl font-bold text-[#2C2C24]">
            No completed papers yet.
          </p>
          <p className="mb-5 max-w-xl text-[#78786C]">
            Finish your first paper and this space becomes your review timeline with scores,
            mistakes, and direct feedback links.
          </p>
          <div className="flex flex-wrap justify-center gap-3 md:justify-start">
            <Link href="/practice">
              <Button size="sm">Start a paper</Button>
            </Link>
            <Link href="/dashboard/mistakes">
              <Button variant="outline" size="sm">
                Open mistakes hub
              </Button>
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card shapeIndex={0} className="overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="paper-table">
          <thead>
            <tr>
              <th className="pl-8">Date</th>
              <th>Exam</th>
              <th>Part</th>
              <th>Title</th>
              <th>Score</th>
              <th className="pr-8 text-right">Review</th>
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
                <td className="text-[#78786C]">{row.title}</td>
                <td className="font-display font-bold">
                  {row.score}
                  <span className="text-[#DED8CF]"> / {row.max_score}</span>
                </td>
                <td className="pr-8 text-right">
                  <Link href={attemptHref(row)} className="font-bold text-[#183F73]">
                    Open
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
