import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "jt_session";

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET ||
    "jelajah-tarakan-pas-rpl-2026-fallback-dev-secret-key";
  return new TextEncoder().encode(secret);
}

async function readRoleFromRequest(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const role = await readRoleFromRequest(request);

  if (pathname.startsWith("/my-reservations")) {
    if (!role) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/dashboard/manager")) {
    if (!role) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (role !== "MANAGER" && role !== "ADMIN") {
      return NextResponse.rewrite(new URL("/forbidden", request.url), {
        status: 403,
      });
    }
  }

  if (pathname.startsWith("/dashboard/admin")) {
    if (!role) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (role !== "ADMIN") {
      return NextResponse.rewrite(new URL("/forbidden", request.url), {
        status: 403,
      });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/my-reservations/:path*",
    "/dashboard/manager/:path*",
    "/dashboard/admin/:path*",
  ],
};
