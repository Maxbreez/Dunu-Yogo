// SERVER-ONLY. In-memory fixed-window rate limiter for this app's own
// Route Handlers — only the notify routes actually proxy through this
// server (see the migrations for how place_order/track_order are limited,
// since those go straight from the browser to Supabase instead).
//
// Lives in process memory, so it resets on redeploy and counts separately
// per instance if this ever scales horizontally — raises the bar rather
// than being an exact cap. Fine for this store's traffic; swap in
// Upstash/Redis if it ever needs to be a precise, shared limit.
const buckets = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    // A visitor who only ever shows up once would otherwise leave their
    // bucket sitting in memory forever on a long-lived instance — sweep
    // expired ones out occasionally instead of on every call.
    if (Math.random() < 0.01) {
      for (const [k, v] of buckets) {
        if (now > v.resetAt) buckets.delete(k);
      }
    }
    return false;
  }

  bucket.count += 1;
  return bucket.count > limit;
}

/** Best-effort caller IP from the standard proxy headers — the only
 * identity an anonymous request carries. */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
