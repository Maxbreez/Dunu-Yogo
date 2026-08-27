import path from "node:path";
import type { NextConfig } from "next";

// Locked-down CSP + friends. A few things worth knowing if you touch this:
// - 'unsafe-inline' is needed for now (next-themes' inline theme script,
//   Next's hydration payload, Tailwind/React inline styles). Switching to a
//   nonce-based policy would drop it but needs per-request wiring in
//   proxy.ts, so leaving that for later.
// - img-src is wide open (any https:) since admins can paste in any image
//   URL for a product, not just Supabase Storage links.
// - connect-src doesn't need Resend — that call is server-side only.
// - 'unsafe-eval' only gets added in dev: Next's HMR/error overlay relies on
//   eval() for stack traces, but never ships that in production builds.
const isDev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://*.supabase.co",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Backs up frame-ancestors above for older browsers that don't support it.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  // Project sits inside a folder with other unrelated lockfiles, so pin the
  // root explicitly instead of letting Turbopack guess.
  turbopack: {
    root: path.join(__dirname),
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
