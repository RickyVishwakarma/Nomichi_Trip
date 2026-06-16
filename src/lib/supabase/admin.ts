import { createClient } from "@supabase/supabase-js";

// Service-role client. SERVER-SIDE ONLY — never import this into a Client
// Component. It bypasses Row Level Security, so we use it for exactly one
// thing: letting an anonymous traveller submit an enquiry (insert a lead)
// without opening the leads table to the public anon key.
//
// Because of this, the public never gets read or write access to leads at
// the database level. The submit path is a server action we control.
export function createAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set. Add it to .env.local (server-side only)."
    );
  }

  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
