import { createBrowserClient as createSupabaseBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/env";
import type { SupabaseClient } from "@supabase/supabase-js";

let browserClientSingleton: SupabaseClient | null = null;

/**
 * Returns a singleton Supabase browser client for use in Client Components.
 * Re-uses the same instance across renders to avoid multiple GoTrue auth tabs.
 */
export function createBrowserClient(): SupabaseClient {
  if (browserClientSingleton) {
    return browserClientSingleton;
  }

  browserClientSingleton = createSupabaseBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  return browserClientSingleton;
}
