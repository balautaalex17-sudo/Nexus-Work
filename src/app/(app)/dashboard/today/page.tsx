import { redirect } from "next/navigation";

// The "Focus" daily-triage surface was merged into the Mistakes page at
// /dashboard/mistakes. This route now redirects so existing bookmarks and any
// inbound links resolve there instead of 404ing.
export default function TodayPage() {
  redirect("/dashboard/mistakes");
}
