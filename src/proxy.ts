import { type NextRequest, NextResponse } from "next/server";
import { buildCsp, createNonce } from "@/shared/lib/csp";

// Adds a per-request CSP nonce. Next.js reads it from the request's CSP header and
// stamps it on its scripts; the root layout passes it to our own <Script> tags.
export function proxy(request: NextRequest) {
  const nonce = createNonce();
  const csp = buildCsp(nonce, { dev: process.env.NODE_ENV === "development" });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: not API routes, build assets, optimized images or public files.
      source: "/((?!api|_next/static|_next/image|assets/|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
