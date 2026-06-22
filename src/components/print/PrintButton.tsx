"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";

// Triggers the browser print dialog (Save as PDF) from inside the click gesture.
export function PrintButton({ label }: { label?: string }) {
  const t = useTranslations("print");
  return (
    <Button type="button" onClick={() => window.print()}>
      {label ?? t("printButton")}
    </Button>
  );
}
