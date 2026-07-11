import { Section } from "@/components/ui/Section";

// Mirrors dashboard/page.tsx's opening geometry (greeting Section, then the
// do-this-next card row) so the real content cross-fades in with no reflow.
// Existing since navigating to a dynamic route with no loading.tsx boundary
// gives Next.js nothing to prefetch and nothing to show but the frozen
// previous page until the full RSC payload (5 parallel queries) resolves.

const BAR = "h-3 animate-pulse rounded bg-[#E6DCCD]/60";

export default function DashboardLoading() {
  return (
    <>
      <Section maxWidth="2xl" spacing="sm">
        <span className="sr-only" role="status">
          Loading dashboard…
        </span>
        <div className="h-3 w-24 animate-pulse rounded-full bg-[#5D7052]/15" />
        <div className="mt-3 h-9 w-2/3 animate-pulse rounded bg-[#E6DCCD]/70 sm:h-12" />
        <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-[#E6DCCD]/55" />
      </Section>

      <Section maxWidth="2xl" spacing="sm">
        <div className="grid gap-5 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] p-6"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className={`${BAR} w-20`} style={{ animationDelay: `${i * 80}ms` }} />
              <div className={`${BAR} mt-3 h-6 w-4/5`} style={{ animationDelay: `${i * 80 + 40}ms` }} />
              <div className={`${BAR} mt-4 w-1/3`} style={{ animationDelay: `${i * 80 + 80}ms` }} />
            </div>
          ))}
        </div>
      </Section>

      <Section maxWidth="2xl" spacing="sm">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] p-5"
            >
              <div className={`${BAR} w-16`} style={{ animationDelay: `${i * 60}ms` }} />
              <div className={`${BAR} mt-3 h-6 w-12`} style={{ animationDelay: `${i * 60 + 40}ms` }} />
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
