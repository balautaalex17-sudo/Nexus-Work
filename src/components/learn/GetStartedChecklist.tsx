import { Check } from "@phosphor-icons/react/dist/ssr";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { checklist } from "@/lib/teaching/stub";

// The self-completing "get started" checklist for new learners — orients them and
// checks items off as they happen, dismissing itself when fully done. Derived
// from real events in the live version.

export function GetStartedChecklist() {
  const doneCount = checklist.filter((c) => c.done).length;
  if (doneCount === checklist.length) return null;

  return (
    <Card tone="stone" shapeIndex={2} className="space-y-3">
      <div className="flex items-baseline justify-between">
        <p className="eyebrow">Get started</p>
        <span className="text-xs font-bold text-[#78786C]">
          {doneCount} of {checklist.length}
        </span>
      </div>
      <ul className="space-y-2">
        {checklist.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <span
              className={cn(
                "flex h-6 w-6 flex-none items-center justify-center rounded-full border transition-colors",
                item.done ? "border-[#5D7052] bg-[#5D7052] text-white" : "border-[#DED8CF] bg-transparent",
              )}
            >
              {item.done ? <Check size={13} weight="bold" /> : null}
            </span>
            <span className={cn("text-sm", item.done ? "text-[#A6A192] line-through" : "font-semibold text-[#45403A]")}>
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
