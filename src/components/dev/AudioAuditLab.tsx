"use client";

import { useState } from "react";
import {
  generateAudioAuditSuiteAction,
  type AudioAuditResult,
  type AudioAuditRow,
} from "@/actions/audioAudit";

type SuiteName = "voices" | "content";

export function AudioAuditLab() {
  const [pending, setPending] = useState<SuiteName | null>(null);
  const [rows, setRows] = useState<Record<SuiteName, AudioAuditRow[]>>({ voices: [], content: [] });
  const [error, setError] = useState<string | null>(null);

  async function generate(suite: SuiteName) {
    if (pending) return;
    setPending(suite);
    setError(null);
    try {
      const result: AudioAuditResult = await generateAudioAuditSuiteAction({ suite });
      if (!result.ok) {
        setError(result.reason);
        return;
      }
      setRows((current) => ({ ...current, [suite]: result.rows }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Audio audit failed.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          data-testid="generate-voice-suite"
          className="submit-btn"
          disabled={pending !== null}
          onClick={() => void generate("voices")}
        >
          {pending === "voices" ? "Generating voice shortlist…" : "Generate voice shortlist"}
        </button>
        <button
          type="button"
          data-testid="generate-content-suite"
          className="begin-button"
          disabled={pending !== null}
          onClick={() => void generate("content")}
        >
          {pending === "content" ? "Generating content samples…" : "Generate content samples"}
        </button>
      </div>

      {error ? <p role="alert" className="text-sm font-semibold text-[#A85448]">{error}</p> : null}

      {(["voices", "content"] as const).map((suite) =>
        rows[suite].length > 0 ? (
          <section key={suite} aria-labelledby={`${suite}-heading`}>
            <h2 id={`${suite}-heading`} className="font-display text-xl font-bold text-[#2C2C24]">
              {suite === "voices" ? "Voice shortlist" : "Content coverage"}
            </h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {rows[suite].map((row) => (
                <article
                  key={row.id}
                  data-testid="audio-audit-row"
                  data-audio-id={row.id}
                  data-audio-url={row.url}
                  className="rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#5D7052]">
                        {row.locale} · {row.kind}
                      </p>
                      <p className="mt-1 text-sm font-bold text-[#2C2C24]">{row.voiceId}</p>
                      <p className="mt-0.5 text-xs font-semibold text-[#676256]">
                        {row.provider} · {row.rank}
                      </p>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-[#676256]">
                      {row.latencyMs} ms
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#676256]">{row.text}</p>
                  {row.ok ? (
                    // eslint-disable-next-line jsx-a11y/media-has-caption
                    <audio className="mt-3 w-full" controls preload="metadata" src={row.url} />
                  ) : (
                    <p className="mt-3 text-sm font-semibold text-[#A85448]">{row.error}</p>
                  )}
                </article>
              ))}
            </div>
          </section>
        ) : null,
      )}
    </div>
  );
}
