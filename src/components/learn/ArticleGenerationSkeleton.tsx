import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";

function SkeletonLines({
  widths,
  barClass,
  baseDelay,
}: {
  widths: string[];
  barClass: string;
  baseDelay: number;
}) {
  return (
    <div className="space-y-3">
      {widths.map((width, index) => (
        <div
          key={index}
          className={barClass}
          style={{ width, animationDelay: `${baseDelay + index * 60}ms` }}
        />
      ))}
    </div>
  );
}

const LEDE_BAR = "h-4 rounded bg-[#E6DCCD]/60 motion-safe:animate-pulse";
const BODY_BAR = "h-3.5 rounded bg-[#E6DCCD]/55 motion-safe:animate-pulse";

export function ArticleGenerationSkeleton({
  backLabel,
  statusLabel,
  statusDetail,
  statusBody,
}: {
  backLabel: string;
  statusLabel: string;
  statusDetail: string;
  statusBody: string;
}) {
  return (
    <div aria-busy="true">
      <Link href="/learn" className="begin-button min-h-11 !px-5 !py-2 !text-xs">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {backLabel}
      </Link>

      <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="max-w-[720px]">
          <div className="mt-5 flex flex-wrap items-center gap-2" aria-hidden="true">
            <span className="rounded-full bg-[#5D7052]/12 px-3.5 py-1.5">
              <span className="block h-3 w-16 rounded-full bg-[#5D7052]/25 motion-safe:animate-pulse" />
            </span>
            <span className="rounded-full border border-[#DED8CF] bg-[#FDFCF8] px-3.5 py-1.5">
              <span className="block h-3 w-10 rounded-full bg-[#E6DCCD] motion-safe:animate-pulse" />
            </span>
          </div>

          <div className="mt-4 space-y-2.5" aria-hidden="true">
            <div className="h-8 w-[95%] rounded bg-[#E6DCCD]/70 motion-safe:animate-pulse sm:h-9" />
            <div
              className="h-8 w-[62%] rounded bg-[#E6DCCD]/70 motion-safe:animate-pulse sm:h-9"
              style={{ animationDelay: "80ms" }}
            />
          </div>

          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-3"
            aria-hidden="true"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-8 w-8 shrink-0 rounded-full bg-[#5D7052]/12 motion-safe:animate-pulse" />
              <span className="h-3.5 w-24 rounded bg-[#E6DCCD]/70 motion-safe:animate-pulse" />
              <span className="text-[#DED8CF]">·</span>
              <span className="h-3 w-20 rounded bg-[#E6DCCD]/60 motion-safe:animate-pulse" />
              <span className="text-[#DED8CF]">·</span>
              <span className="h-3 w-14 rounded bg-[#E6DCCD]/60 motion-safe:animate-pulse" />
            </div>
            <span className="inline-flex items-center rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-3.5 py-2">
              <span className="h-3 w-12 rounded-full bg-[#E6DCCD] motion-safe:animate-pulse" />
            </span>
          </div>

          <div className="mt-5">
            <div
              className="relative aspect-[16/9] w-full overflow-hidden rounded-[1.5rem] bg-[linear-gradient(135deg,#F1E9DB,#E6DCCD)] ring-1 ring-inset ring-black/[0.06]"
              aria-hidden="true"
            >
              <span className="skeleton-sheen" />
            </div>
            <div className="mt-3" role="status" aria-live="polite" aria-atomic="false">
              <div className="status-word">
                <span className="status-label">{statusLabel}</span>
                <span className="status-dot" aria-hidden="true" />
                <span className="status-dot" aria-hidden="true" />
                <span className="status-dot" aria-hidden="true" />
              </div>
              <p className="mt-2 text-sm font-semibold text-[#2C2C24]">{statusDetail}</p>
              <p className="mt-1 max-w-xl text-xs leading-5 text-[#676256]">{statusBody}</p>
            </div>
          </div>

          <div className="mt-6 space-y-6" aria-hidden="true">
            <SkeletonLines widths={["100%", "97%", "84%"]} barClass={LEDE_BAR} baseDelay={120} />
            <SkeletonLines
              widths={["100%", "95%", "98%", "90%", "58%"]}
              barClass={BODY_BAR}
              baseDelay={220}
            />
            <SkeletonLines
              widths={["100%", "92%", "97%", "63%"]}
              barClass={BODY_BAR}
              baseDelay={420}
            />
          </div>
        </div>

        <aside className="mt-6 hidden space-y-4 opacity-80 lg:mt-0 lg:block" aria-hidden="true">
          <div className="space-y-3 rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] p-4">
            <div className="h-3 w-24 rounded bg-[#E6DCCD]/70 motion-safe:animate-pulse" />
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3">
                <span
                  className="h-12 w-12 shrink-0 rounded-lg bg-[#E6DCCD]/60 motion-safe:animate-pulse"
                  style={{ animationDelay: `${index * 70}ms` }}
                />
                <span className="flex-1 space-y-1.5">
                  <span
                    className="block h-3 w-full rounded bg-[#E6DCCD]/60 motion-safe:animate-pulse"
                    style={{ animationDelay: `${index * 70}ms` }}
                  />
                  <span
                    className="block h-3 w-2/3 rounded bg-[#E6DCCD]/50 motion-safe:animate-pulse"
                    style={{ animationDelay: `${index * 70 + 40}ms` }}
                  />
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] p-4">
            <div className="h-3 w-20 rounded bg-[#E6DCCD]/70 motion-safe:animate-pulse" />
            {["100%", "88%", "94%", "70%"].map((width, index) => (
              <div
                key={index}
                className="h-3 rounded bg-[#E6DCCD]/50 motion-safe:animate-pulse"
                style={{ width, animationDelay: `${index * 60}ms` }}
              />
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              {["h-6 w-14", "h-6 w-16", "h-6 w-12"].map((size, index) => (
                <span
                  key={index}
                  className={`${size} rounded-full bg-[#E6DCCD]/50 motion-safe:animate-pulse`}
                />
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
