import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const publicPrefixes = [
  "/login",
  "/signup",
  "/auth",
  "/reset-password",
  "/offline",
  // The Web Push dispatch Cron hits this server-to-server with no auth cookie;
  // the route enforces CRON_SECRET itself.
  "/api/push/dispatch",
  // The daily Learn pre-warm Cron — same contract (CRON_SECRET in the route).
  "/api/learn/warm",
];

function isPublicPath(pathname: string) {
  if (pathname === "/") return true;
  return publicPrefixes.some((prefix) => pathname.startsWith(prefix));
}

export async function middleware(request: NextRequest) {
  let supabase: Awaited<ReturnType<typeof updateSession>>["supabase"];
  let response: NextResponse;

  try {
    ({ supabase, response } = await updateSession(request));
  } catch {
    // Supabase unreachable (e.g. project paused): let public paths render so
    // the app isn't a blank page, but fail CLOSED on protected paths —
    // redirect to /login rather than letting an unauthenticated request through.
    if (isPublicPath(request.nextUrl.pathname)) {
      return NextResponse.next();
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  let user: { id: string } | null = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    // Supabase unreachable — treat as unauthenticated but allow public paths
  }

  if (!user && !isPublicPath(request.nextUrl.pathname)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  // Exclude the PWA static assets + the decorative mascot sprites + the logo
  // mark so they serve as plain public files without the auth round-trip
  // (they carry no session/data). On the login/signup pages the request is
  // unauthenticated, so an asset NOT in this list gets redirected to /login
  // instead of served — the browser then shows a broken-image icon for the
  // nav mark. Same fix as /mascot: treat it like /icons.
  // learn/news = the landing demo's static photos (public/learn/news/*.webp);
  // without the exclusion a logged-out visitor's <img> request gets redirected
  // to /login and the card falls back to its gradient.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icons|icon.png|apple-icon.png|mascot|learn/news|logo-emblem|logo.png|.well-known/workflow/).*)",
  ],
};
