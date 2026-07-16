import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";

const SUPERADMIN_ONLY_PREFIXES = ["/admin"];

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  if (!token) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isSuperadminOnly = SUPERADMIN_ONLY_PREFIXES.some((p) => pathname.startsWith(p));
  if (isSuperadminOnly && token.role !== "superadmin") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (token.mustResetPassword && pathname !== "/reset-password") {
    return NextResponse.redirect(new URL("/reset-password", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/transactions/:path*",
    "/services/:path*",
    "/inventory/:path*",
    "/expenses/:path*",
    "/reports/:path*",
    "/admin/:path*",
  ],
};
