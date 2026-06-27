// Shown while a freshly-opened article is being leveled by the model.
export default function Loading() {
  return (
    <div>
      <div className="h-56 w-full animate-pulse bg-[#E6DCCD]/60 sm:h-72" />
      <div className="mx-auto -mt-12 w-full max-w-2xl px-4 sm:px-6">
        <div className="rounded-[1.5rem] border border-[#DED8CF]/60 bg-[#FEFEFA] p-5 shadow-soft sm:p-7">
          <div className="h-4 w-40 animate-pulse rounded bg-[#E6DCCD]/70" />
          <div className="mt-4 h-8 w-3/4 animate-pulse rounded bg-[#E6DCCD]/70" />
          <div className="mt-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-4 w-full animate-pulse rounded bg-[#E6DCCD]/50" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
