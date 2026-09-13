"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/**
 * ActionBar — the app's convention for a ROW OF ACTION BUTTONS.
 *
 * The rule is "clear hierarchy": no matter how many buttons a screen has, they
 * are sorted into three roles so the row never reads as a pile of equal-weight
 * buttons.
 *
 *   nav       — quiet back / switch links. Rendered small + muted on their own
 *               top row with a ← arrow. Never compete with the real action.
 *   secondary — alternate actions (outline pill). Grouped on the right.
 *   primary   — the ONE dominant action (filled). Always rendered last.
 *
 * Individual buttons still use <Button> / the .submit-btn class as before; this
 * only governs how a GROUP of them is laid out. Use it for any footer / action
 * row so every screen matches.
 */

export interface ActionItem {
  label: ReactNode;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
}

export interface ActionBarPrimary extends ActionItem {
  /** When true the primary is disabled and shows its pending label (pass via `label`). */
  pending?: boolean;
}

interface ActionBarProps {
  nav?: ActionItem[];
  secondary?: ActionItem[];
  primary?: ActionBarPrimary;
  /** Optional progress row: left label, filled bar, optional right-hand extra. */
  progress?: { label: ReactNode; percent: number; extra?: ReactNode };
  /** Render as a sticky bottom footer with the frosted card chrome. */
  sticky?: boolean;
  className?: string;
}

function withLink(href: string | undefined, node: ReactNode) {
  return href ? <Link href={href}>{node}</Link> : node;
}

function NavButton({ item }: { item: ActionItem }) {
  return withLink(
    item.href,
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={item.disabled}
      onClick={item.onClick}
      className="!px-3 !text-[#676256]"
    >
      <span aria-hidden>&larr;</span>
      {item.label}
    </Button>,
  );
}

function SecondaryButton({ item }: { item: ActionItem }) {
  return withLink(
    item.href,
    <Button type="button" variant="outline" size="sm" disabled={item.disabled} onClick={item.onClick}>
      {item.label}
    </Button>,
  );
}

function PrimaryButton({ item }: { item: ActionBarPrimary }) {
  return withLink(
    item.href,
    <Button
      type="button"
      variant="primary"
      size="default"
      disabled={item.disabled || item.pending}
      onClick={item.onClick}
    >
      {item.label}
    </Button>,
  );
}

export function ActionBar({ nav, secondary, primary, progress, sticky, className }: ActionBarProps) {
  const hasActions = (secondary && secondary.length > 0) || Boolean(primary);

  return (
    <div
      className={cn(
        sticky &&
          "sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 mt-8 rounded-[2rem] border border-[#DED8CF] bg-[#FFFCF4]/95 p-3 shadow-soft backdrop-blur md:bottom-4",
        className,
      )}
    >
      {nav && nav.length > 0 ? (
        <div className="mb-3 flex flex-wrap items-center gap-1">
          {nav.map((item, i) => (
            <NavButton key={i} item={item} />
          ))}
        </div>
      ) : null}

      {progress ? (
        <>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3 px-2 text-sm font-bold text-[#4A4A40]">
            <span>{progress.label}</span>
            {progress.extra ? <span className="text-[#5D7052]">{progress.extra}</span> : null}
          </div>
          <div className="mb-3 h-2 overflow-hidden rounded-full bg-[#DED8CF]/70">
            <div
              className="h-full rounded-full bg-[#5D7052] transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </>
      ) : null}

      {hasActions ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {secondary?.map((item, i) => (
              <SecondaryButton key={i} item={item} />
            ))}
          </div>
          {primary ? <PrimaryButton item={primary} /> : null}
        </div>
      ) : null}
    </div>
  );
}
