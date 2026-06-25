import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "./constants";

/** Routes reachable without a session. */
const PUBLIC_PATHS = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/about",
  "/company",
  "/contact",
];

function isPublic(pathname: string) {
  return PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

/**
 * Lightweight route guard that runs on every request. It only checks for the
 * presence of the session cookie — full verification happens server-side on
 * each data access via `getUser()` (the Admin SDK can't run on the Edge
 * runtime). An unauthenticated user is sent to /login; a signed-in one is kept
 * off the auth pages.
 *
 * No-op when Firebase isn't configured, so local dev still renders.
 */
export async function updateSession(request: NextRequest) {
  if (!process.env.FIREBASE_PROJECT_ID) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (!hasSession && !isPublic(pathname)) {
    // API routes are called via fetch(), which transparently follows a 307 to
    // the HTML /login page — the client then JSON-parses an HTML body and dies
    // with "Unexpected end of JSON input". Hand them a real 401 JSON instead.
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (hasSession && (pathname === "/login" || pathname === "/signup")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}
