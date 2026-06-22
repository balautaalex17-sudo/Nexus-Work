"use client";

import { Button } from "@/components/ui/Button";

// Triggers the browser print dialog (Save as PDF) from inside the click gesture.
export function PrintButton({ label = "Print / Save as PDF" }: { label?: string }) {
  return (
    <Button type="button" onClick={() => window.print()}>
      {label}
    </Button>
  );
}
