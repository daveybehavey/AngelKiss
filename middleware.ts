import { CANONICAL_HOST, CANONICAL_SITE_URL, isStorefrontDomain } from "@/lib/site-domains";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const publicPages = new Set(["/", "/shop", "/gallery", "/about", "/privacy", "/returns", "/shipping", "/sitemap.xml", "/robots.txt"]);
const callbackParameters = new Set([
  "code", "token", "token_hash", "access_token", "refresh_token", "id_token",
  "state", "error", "error_description", "payerid"
]);

export function middleware(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0]?.toLowerCase();
  if (!host || host === CANONICAL_HOST || (request.method !== "GET" && request.method !== "HEAD")) {
    return NextResponse.next();
  }

  const additionalHosts = (process.env.LEGACY_SITE_HOSTS ?? "").split(",").map(value => value.trim().toLowerCase());
  const localOrPreview = host === "localhost" || host.startsWith("127.") ||
    host.endsWith(".localhost") || host.endsWith(".workers.dev") || host.endsWith(".pages.dev");
  if (localOrPreview || (!isStorefrontDomain(host) && !additionalHosts.includes(host))) {
    return NextResponse.next();
  }

  // Keep session-bound flows, callbacks, static assets and unknown routes on their original host.
  const url = request.nextUrl;
  const path = url.pathname.replace(/\/$/, "") || "/";
  if ((!publicPages.has(path) && !/^\/shop\/[^/]+$/.test(path)) || request.headers.has("authorization")) {
    return NextResponse.next();
  }
  for (const key of url.searchParams.keys()) {
    if (callbackParameters.has(key.toLowerCase())) return NextResponse.next();
  }

  const destination = new URL(CANONICAL_SITE_URL);
  destination.pathname = url.pathname;
  destination.search = url.search;
  return NextResponse.redirect(destination, 301);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"]
};
