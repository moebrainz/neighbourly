import { NextResponse, type NextRequest } from "next/server";
import { CITY_COOKIE, isCityId } from "@/lib/cities";

/** Remembers the city from ?city=, so links without it stay in the same city. */
export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const city = req.nextUrl.searchParams.get("city");
  if (isCityId(city)) res.cookies.set(CITY_COOKIE, city, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax", path: "/" });
  return res;
}

// Links are prefetched before anyone clicks them, which must not change the city.
export const config = {
  matcher: [
    { source: "/", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] },
    { source: "/neighbourhood", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] },
    { source: "/form", missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }] },
  ],
};
