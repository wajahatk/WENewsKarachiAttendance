import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "@/types/database.types";

/** Server Components / Route Handlers / Server Actions — cookie-bound, RLS-scoped to the caller. */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component — a middleware refresh handles
            // session cookie writes instead, so this is safe to swallow.
          }
        },
      },
    }
  );
}

/**
 * Service-role client — bypasses RLS entirely. Server-only (route handlers /
 * server actions), NEVER imported from a "use client" file, and used only
 * for the narrow set of operations that legitimately need to act across
 * users outside their own RLS scope (e.g. reading another user's profile to
 * validate a device-bind request before the admin RPC runs).
 */
export function createServiceRoleClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
