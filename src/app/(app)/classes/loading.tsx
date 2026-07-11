import { Section } from "@/components/ui/Section";

// Mirrors classes/page.tsx's opening geometry (Section maxWidth="xl" spacing="sm").

export default function ClassesLoading() {
  return (
    <>
      <Section maxWidth="xl" spacing="sm">
        <span className="sr-only" role="status">
          Loading Classes…
        </span>
        <div className="h-3 w-24 animate-pulse rounded-full bg-[#5D7052]/15" />
        <div className="mt-3 h-9 w-1/2 animate-pulse rounded bg-[#E6DCCD]/70 sm:h-11" />
        <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-[#E6DCCD]/55" />
      </Section>

      <Section maxWidth="xl" spacing="sm">
        <div className="h-6 w-40 animate-pulse rounded bg-[#E6DCCD]/60" />
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] p-5">
              <div className="h-4 w-2/3 animate-pulse rounded bg-[#E6DCCD]/60" style={{ animationDelay: `${i * 70}ms` }} />
              <div className="mt-3 h-3 w-1/3 animate-pulse rounded bg-[#E6DCCD]/50" style={{ animationDelay: `${i * 70 + 40}ms` }} />
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
