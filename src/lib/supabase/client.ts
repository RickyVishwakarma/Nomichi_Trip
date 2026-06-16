import { createBrowserClient } from "@supabase/ssr";

// Supabase client for Client Components (the login form). Uses the public
// anon key, which is safe in the browser because RLS protects the data.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
