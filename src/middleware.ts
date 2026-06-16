import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const publicPrefixes = ["/login", "/signup", "/auth", "/reset-password"];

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
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
