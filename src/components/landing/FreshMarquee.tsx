// Fresh-content marquee — makes the core differentiator visceral: every paper is
// generated fresh, so there's nothing to memorize. A slow horizontal band of
// illustrative passage TOPICS (true to what the generator produces — not fake
// quotes or stats). The track is the list duplicated and shifted -50% in a
// seamless linear loop (CSS), paused on hover; reduced-motion freezes it to a
// static row. Server-rendered; no client JS.

const TITLES = [
  "The renewed interest in fermentation",
  "A short history of cartography",
  "Why cities are getting quieter",
  "The economics of second-hand fashion",
  "How coral reefs rebuild themselves",
  "The lost art of letter writing",
  "Mapping the deep ocean floor",
  "The science of perfect sourdough",
  "When did we start measuring time?",
  "The comeback of the night train",
];

function Row() {
  return (
    <>
      {TITLES.map((t, i) => (
        <span
          key={i}
          className="mx-3 inline-flex items-center gap-3 whitespace-nowrap rounded-full border border-[#E6DCCD] bg-[#FFFDF8] px-5 py-2.5 text-[14px] font-medium text-[#5C5C50]"
        >
          <span className="h-1.5 w-1.5 flex-none rounded-full bg-[#C18C5D]" aria-hidden />
          {t}
        </span>
      ))}
    </>
  );
}

export function FreshMarquee() {
  return (
    <div
      className="marquee-mask relative overflow-hidden py-1"
      style={{
        maskImage: "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)",
        WebkitMaskImage: "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)",
      }}
    >
      <div className="marquee-track" aria-hidden>
        {/* Two identical copies so the -50% shift loops seamlessly. */}
        <Row />
        <Row />
      </div>
    </div>
  );
}
