import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/actions";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("nickname, role, status")
    .eq("id", user.id)
    .single();

  // Optimistic UX guard only -- proxy.ts already redirects pending/rejected
  // users, and RLS is the real boundary either way.
  if (profile?.status !== "approved") redirect("/pending");

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/share" className="font-semibold">
            나눔학교
          </Link>
          <Link href="/share" className="text-neutral-600 dark:text-neutral-400">
            나눔
          </Link>
          {profile?.role === "admin" && (
            <Link
              href="/admin/approvals"
              className="text-neutral-600 dark:text-neutral-400"
            >
              가입 승인
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-neutral-600 dark:text-neutral-400">
            {profile?.nickname}
          </span>
          <form action={logout}>
            <button type="submit" className="underline">
              로그아웃
            </button>
          </form>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
