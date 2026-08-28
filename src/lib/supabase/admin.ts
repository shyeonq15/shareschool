import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

// Service-role client. Bypasses RLS entirely -- only ever import this from
// server-only code that has already authorized the caller itself (e.g. the
// Kakao school-search route handler writing to `schools`/cache tables, R34).
// Never expose this client, or the key it holds, to a Server Action that
// forwards arbitrary user input straight into a write.
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
