import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// Routes that require authentication, mapped to allowed roles.
// A null value means any authenticated role is allowed.
const PROTECTED_ROUTES: Record<string, string[] | null> = {
  "/dashboard":   ["farmer"],
  "/profile":     ["farmer"],
  "/marketplace": ["farmer", "merchant"],
  "/schemes":     ["farmer"],
  "/merchant":    ["merchant"],
  "/admin":       ["admin"],
};

// Routes that logged-in users should not revisit (e.g. login)
const AUTH_ROUTES = ["/login"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Resolve which protected route prefix matches (if any)
  const matchedRoute = Object.keys(PROTECTED_ROUTES).find((route) =>
    pathname === route || pathname.startsWith(route + "/")
  );

  const token =
    req.cookies.get("krishi_token")?.value ??
    req.headers.get("authorization")?.replace("Bearer ", "");

  // ── Decode token (edge-compatible, no Node.js crypto) ────────────────────
  let payload: { userId?: string; role?: string } | null = null;

  if (token) {
    try {
      const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
      const { payload: decoded } = await jwtVerify(token, secret);
      payload = decoded as { userId?: string; role?: string };
    } catch {
      // Expired or tampered — treat as unauthenticated
      payload = null;
    }
  }

  const isAuthenticated = !!payload;
  const userRole = payload?.role ?? null;

  // ── Redirect logged-in users away from /login ─────────────────────────────
  if (isAuthenticated && AUTH_ROUTES.some((r) => pathname.startsWith(r))) {
    const destination = userRole === "merchant" ? "/merchant/dashboard" : "/dashboard";
    return NextResponse.redirect(new URL(destination, req.url));
  }

  // ── Protect matched routes ────────────────────────────────────────────────
  if (matchedRoute) {
    // Not authenticated → /login
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Authenticated but wrong role → /unauthorized
    const allowedRoles = PROTECTED_ROUTES[matchedRoute];
    if (allowedRoles && userRole && !allowedRoles.includes(userRole)) {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  // Run on all routes except static assets and Next.js internals
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|images).*)"],
};
