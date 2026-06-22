import { FromTextForm } from "@/components/content/FromTextForm";

// Generation from the pasted passage needs headroom beyond the default timeout.
export const maxDuration = 200;
export const metadata = { title: "Practise on your own text" };

export default function FromTextPage() {
  return <FromTextForm />;
}
