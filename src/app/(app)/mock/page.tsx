import { MockPicker } from "@/components/mock/MockPicker";

// Generating a paper (esp. the full mock) fans out several model calls; give the
// hosting function headroom beyond the default before it 504s.
export const maxDuration = 200;
export const metadata = { title: "Timed mock" };

export default function MockPage() {
  return <MockPicker />;
}
