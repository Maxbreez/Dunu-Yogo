import { createClient } from "@supabase/supabase-js";

/**
 * SERVER-ONLY, bypasses RLS entirely — this is the master key for the
 * database. Never import from a Client Component, never expose it through
 * a NEXT_PUBLIC_* var.
 *
 * Only used by the notification routes (app/api/notify/*), which need to
 * read order data that RLS otherwise hides from anon/authenticated.
 * Everything else goes through the normal cookie-based client in
 * lib/supabase/server.ts, which respects RLS for whoever's signed in.
 */
export function createServiceRoleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Service role client is not configured — set SUPABASE_SERVICE_ROLE_KEY in .env.local.",
    );
  }

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
