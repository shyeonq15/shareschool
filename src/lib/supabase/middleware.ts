import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/types";

const PUBLIC_PATHS = ["/login", "/signup"];

// Runs in proxy.ts on every request. Refreshes the auth session cookie and
// does an *optimistic* redirect based on profiles.status -- this is UX only.
// The actual data access boundary is Postgres RLS (is_approved()/is_admin());
// nothing here should be treated as the security check.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isPublicPath = PUBLIC_PATHS.includes(pathname);

  if (!user) {
    if (!isPublicPath && pathname !== "/") {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
    return response;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", user.id)
    .single();

  const status = profile?.status as string | undefined;

  if (status === "rejected" && pathname !== "/rejected") {
    const url = request.nextUrl.clone();
    url.pathname = "/rejected";
    return NextResponse.redirect(url);
  }

  if (
    status === "pending" &&
    pathname !== "/pending" &&
    !isPublicPath
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/pending";
    return NextResponse.redirect(url);
  }

  if (
    status === "approved" &&
    (isPublicPath || pathname === "/pending" || pathname === "/rejected" || pathname === "/")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/share";
    return NextResponse.redirect(url);
  }

  return response;
}
