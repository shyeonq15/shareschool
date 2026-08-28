import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/types";

// Server Components / Server Actions / Route Handlers client. Reads the
// session from cookies; writes to cookies only work from a Server Action or
// Route Handler (Server Components can't set cookies, so the try/catch below
// swallows that case -- the proxy refreshes the session on every request).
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
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component: ignore, proxy.ts refreshes
            // the session cookie on the next request instead.
          }
        },
      },
    },
  );
}
