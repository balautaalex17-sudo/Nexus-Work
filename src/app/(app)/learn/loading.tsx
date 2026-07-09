import { Section } from "@/components/ui/Section";

// Mirrors learn/page.tsx's wrapper (Section maxWidth="xl" !pt-6) so the real
// portal cross-fades in with no reflow. This only covers the route-level RSC
// wait (one profile query) — ExploreFeed has its own PortalSkeleton for the
// heavier client-side feed fetch that follows once it mounts.

export default function LearnLoading() {
  return (
    <div className="relative overflow-x-clip">
      <Section maxWidth="xl" className="!pt-6">
        <span className="sr-only" role="status">
          Loading Learn…
        </span>

        <div className="flex flex-wrap items-center gap-3">
          <div className="h-10 flex-1 min-w-[200px] animate-pulse rounded-full bg-[#E6DCCD]/50" />
          <div className="h-10 w-24 animate-pulse rounded-full bg-[#E6DCCD]/50" />
        </div>

        <div className="mt-4 flex gap-2 overflow-hidden">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="h-8 w-20 shrink-0 animate-pulse rounded-full bg-[#E6DCCD]/50"
              style={{ animationDelay: `${i * 60}ms` }}
            />
          ))}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] p-3">
              <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-[#E6DCCD]/60" style={{ animationDelay: `${i * 50}ms` }} />
              <div className="mt-3 h-3.5 w-4/5 animate-pulse rounded bg-[#E6DCCD]/60" style={{ animationDelay: `${i * 50 + 30}ms` }} />
              <div className="mt-2 h-3.5 w-3/5 animate-pulse rounded bg-[#E6DCCD]/50" style={{ animationDelay: `${i * 50 + 60}ms` }} />
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
