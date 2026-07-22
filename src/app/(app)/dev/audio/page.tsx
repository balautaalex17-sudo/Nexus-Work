import { notFound } from "next/navigation";
import { AudioAuditLab } from "@/components/dev/AudioAuditLab";
import { Section } from "@/components/ui/Section";

export const maxDuration = 300;

export default function AudioAuditPage() {
  if (process.env.VERCEL_ENV === "production") notFound();

  return (
    <Section maxWidth="xl" className="!pt-8 pb-12">
      <p className="eyebrow">Preview QA</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#2C2C24]">Audio quality lab</h1>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#676256]">
        Fixed multilingual samples rendered through the revised, benchmark-selected speech pipeline. This route is unavailable in production and accepts only the test account.
      </p>
      <div className="mt-6">
        <AudioAuditLab />
      </div>
    </Section>
  );
}
