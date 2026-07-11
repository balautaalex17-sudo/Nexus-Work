import { getTranslations } from "next-intl/server";
import { fluencyIsMeaningful, pacingRead, type FluencyMetrics } from "@/lib/speaking/fluency";

// Fluency & pacing readout (WPM, pause ratio, filler rate). Server component.

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-[#DED8CF] bg-white/70 px-4 py-3 text-center">
      <p className="text-[10px] font-bold uppercase tracking-widest text-[#676256]">{label}</p>
      <p className="font-display text-2xl font-bold text-[#183F73]">{value}</p>
      {sub ? <p className="text-[11px] text-[#676256]">{sub}</p> : null}
    </div>
  );
}

export async function FluencyPanel({ fluency }: { fluency: FluencyMetrics }) {
  const t = await getTranslations("practice.lab");
  // A too-short clip yields a valid-but-absurd WPM; show a calm message instead.
  // pacingRead() is lib-generated English coaching text (left untranslated).
  if (!fluencyIsMeaningful(fluency)) {
    return (
      <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6">
        <p className="eyebrow mb-1">{t("fluency.eyebrow")}</p>
        <h3 className="font-display text-xl text-[#2C2C24]">{t("fluency.title")}</h3>
        <p className="mt-3 text-sm text-[#676256]">{pacingRead(fluency)}</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6">
      <p className="eyebrow mb-1">{t("fluency.eyebrow")}</p>
      <h3 className="font-display text-xl text-[#2C2C24]">{t("fluency.title")}</h3>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <Stat label={t("fluency.speed")} value={`${fluency.wpm}`} sub={t("fluency.wordsPerMin")} />
        <Stat
          label={t("fluency.pauses")}
          value={`${Math.round(fluency.pauseRatio * 100)}%`}
          sub={t("fluency.ofTheTime")}
        />
        <Stat
          label={t("fluency.fillers")}
          value={`${fluency.fillerCount}`}
          sub={t("fluency.ofWords", { pct: Math.round(fluency.fillerRate * 100) })}
        />
      </div>
      <p className="mt-4 text-sm text-[#4A4A40]">{pacingRead(fluency)}</p>
    </div>
  );
}
