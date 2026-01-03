import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(request: NextRequest) {
  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
  });

  const isAuthenticated = !!token;
  const isOnLogin = request.nextUrl.pathname === "/login";

  // If on login page and already authenticated, redirect to studio
  if (isOnLogin && isAuthenticated) {
    return NextResponse.redirect(new URL("/studio", request.url));
  }

  // If accessing protected routes without authentication, redirect to login
  if (!isAuthenticated && !isOnLogin) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/studio/:path*", "/login"],
};
