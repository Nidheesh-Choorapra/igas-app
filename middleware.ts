import { NextResponse, type NextRequest } from "next/server";

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/app") || value.startsWith("//") || value.includes("\\")) return "/app";
  return value;
}

function contentSecurityPolicy() {
  const script =
    process.env.NODE_ENV === "development"
      ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
      : "script-src 'self' 'unsafe-inline'";
  return [
    "default-src 'self'",
    script,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}

function applyHeaders(response: NextResponse, request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sign = pathname.startsWith("/sign") || pathname.startsWith("/api/sign");
  const host = requestHostname(request);
  const publicHost = siteHostname(process.env.APP_URL);
  const indexable = Boolean(publicHost) && host === publicHost && !sign && !pathname.startsWith("/api") && !pathname.startsWith("/app");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", sign ? "no-referrer" : "strict-origin-when-cross-origin");
  if (!indexable) response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Content-Security-Policy", contentSecurityPolicy());
  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  return response;
}

const PUBLIC_API = [/^\/api\/auth\/login$/, /^\/api\/auth\/forgot$/, /^\/api\/auth\/reset$/, /^\/api\/sign\/[^/]+$/];
const BODY_LIMIT = 1_000_000;

function siteHostname(value: string | undefined) {
  if (!value) return "";
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function requestHostname(request: NextRequest) {
  return (request.headers.get("host") || "").split(":")[0].trim().toLowerCase();
}

function isSigningPath(pathname: string) {
  return pathname === "/" || pathname === "/offline" || pathname === "/sign" || pathname.startsWith("/sign/") || pathname.startsWith("/api/sign/");
}

export function middleware(request: NextRequest) {
  const length = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(length) && length > BODY_LIMIT) {
    return applyHeaders(NextResponse.json({ error: "That request is too large." }, { status: 413 }), request);
  }

  const { pathname } = request.nextUrl;
  const publicHost = siteHostname(process.env.APP_URL);
  const adminHost = siteHostname(process.env.ADMIN_URL);
  const host = requestHostname(request);
  if (publicHost && adminHost && publicHost !== adminHost) {
    if (host === adminHost && (pathname === "/sign" || pathname.startsWith("/sign/") || pathname.startsWith("/api/sign/"))) {
      return applyHeaders(NextResponse.redirect(new URL(pathname + request.nextUrl.search, process.env.APP_URL)), request);
    }
    if (host === publicHost && !isSigningPath(pathname)) {
      const home = request.nextUrl.clone();
      home.pathname = "/";
      home.search = "";
      return applyHeaders(NextResponse.redirect(home), request);
    }
  }

  const isPublicApi = PUBLIC_API.some((pattern) => pattern.test(pathname));
  const needsAuth = (pathname.startsWith("/app") || pathname.startsWith("/api")) && !isPublicApi;
  if (needsAuth && !request.cookies.get("iga_session")) {
    if (pathname.startsWith("/api")) {
      return applyHeaders(NextResponse.json({ error: "Sign in to continue." }, { status: 401 }), request);
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(safeNext(pathname + request.nextUrl.search))}`;
    return applyHeaders(NextResponse.redirect(url), request);
  }
  return applyHeaders(NextResponse.next(), request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|brand/|sw.js|manifest.webmanifest|offline.html).*)"],
};
