// "Speaking that speaks back" — the live AI examiner + pronunciation heatmap,
// the hardest-to-fake feature, shown as a static vignette. The waveform uses a
// fixed height array (deterministic, so SSR and client match — no hydration
// drift, no Math.random). Server-rendered; the page wraps it in <Reveal>.

const BARS = [
  8, 14, 22, 31, 18, 12, 26, 38, 44, 30, 16, 10, 20, 34, 41, 27, 15, 23, 36, 30, 19, 11, 17, 29, 42,
  33, 21, 13, 25, 39, 45, 28, 16, 9, 19, 32, 40, 24, 14, 20, 30, 22, 12, 8,
];

const WORDS = "I think technology has made our lives better because it saves time and helps us connect easily".split(
  " ",
);

export function SpeakingShowcase() {
  return (
    <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12 lg:items-center">
      {/* Waveform + examiner */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#ECE6DC] bg-[#FFFDF8] px-5 py-6 shadow-[0_20px_40px_-28px_rgba(44,44,36,0.3)]">
          <div className="flex h-16 items-center justify-center gap-[3px]" aria-hidden>
            {BARS.map((h, i) => (
              <span
                key={i}
                className="w-[3px] rounded-full bg-[#5D7052]"
                style={{ height: `${h}px`, opacity: 0.55 + (h / 45) * 0.45 }}
              />
            ))}
          </div>
          <p className="mt-2 text-right text-[11px] font-semibold tabular-nums text-[#A6A192]">0:12</p>
        </div>
        <div className="rounded-2xl border border-[#ECE6DC] bg-white/70 p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#183F73]/10 text-[11px]">
              🎓
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#A6A192]">Examiner</span>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#5C5C50]">
            Do you think technology has made our lives better or more complicated?
          </p>
        </div>
      </div>

      {/* Transcript + pronunciation heatmap */}
      <div>
        <p className="flex flex-wrap gap-x-2 gap-y-1.5 text-[15px] leading-relaxed text-[#2C2C24]">
          {WORDS.map((w, i) => (
            <span
              key={i}
              className={
                w === "technology"
                  ? "rounded-md bg-[#C18C5D]/20 px-1.5 font-semibold text-[#9A6A3A]"
                  : "text-[#5C5C50]"
              }
            >
              {w}
            </span>
          ))}
        </p>

        <div className="mt-6">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#A6A192]">
            <span>Pronunciation</span>
            <span className="text-[#5D7052]">Good 78%</span>
          </div>
          <div className="relative mt-2 h-2.5 rounded-full bg-gradient-to-r from-[#A85448] via-[#C18C5D] to-[#5D7052]">
            <span
              className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#5D7052] bg-white shadow"
              style={{ left: "78%" }}
              aria-hidden
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12px] text-[#78786C]">
              Focus sound: <span className="font-mono font-semibold text-[#2C2C24]">/tek/</span> in technology
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#DED8CF] bg-white px-4 py-1.5 text-[12px] font-semibold text-[#5C5C50]">
              <span className="text-[#5D7052]">▶</span> Play my answer
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
