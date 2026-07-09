import { Section } from "@/components/ui/Section";

// Mirrors DashboardMistakesHub's outer Section (maxWidth="2xl" spacing="sm").

export default function MistakesLoading() {
  return (
    <>
      <Section maxWidth="2xl" spacing="sm">
        <span className="sr-only" role="status">
          Loading Mistakes…
        </span>
        <div className="h-3 w-24 animate-pulse rounded-full bg-[#5D7052]/15" />
        <div className="mt-3 h-9 w-1/2 animate-pulse rounded bg-[#E6DCCD]/70 sm:h-11" />
      </Section>

      <Section maxWidth="2xl" spacing="sm">
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-9 w-28 animate-pulse rounded-full bg-[#E6DCCD]/55"
              style={{ animationDelay: `${i * 60}ms` }}
            />
          ))}
        </div>
        <div className="mt-6 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA]"
              style={{ animationDelay: `${i * 60}ms` }}
            />
          ))}
        </div>
      </Section>
    </>
  );
}
