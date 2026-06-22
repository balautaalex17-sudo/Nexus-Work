export default function MockSessionLoading() {
  return (
    <div className="mx-auto mt-24 flex max-w-md flex-col items-center gap-4 px-6 text-center">
      <span className="h-3 w-3 animate-pulse rounded-full bg-[#5D7052]" />
      <p className="font-display text-xl text-[#2C2C24]">Preparing your paper…</p>
      <p className="text-sm text-[#78786C]">Generating fresh exam content. This takes a few seconds.</p>
    </div>
  );
}
