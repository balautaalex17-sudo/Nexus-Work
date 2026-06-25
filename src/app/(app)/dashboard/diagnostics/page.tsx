import { redirect } from "next/navigation";

// The former "Progress" / Diagnostics surface was merged into the welcoming
// Dashboard at /dashboard. This route now redirects so existing bookmarks and
// any inbound links resolve there instead of 404ing.
export default function DiagnosticsPage() {
  redirect("/dashboard");
}
