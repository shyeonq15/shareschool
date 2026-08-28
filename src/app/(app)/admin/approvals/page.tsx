import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/ActionButton";
import { setApprovalStatus } from "./actions";

export default async function ApprovalsPage() {
  const supabase = await createClient();
  const { data: pending, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, nickname, created_at, schools(name)")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="mb-4 text-lg font-semibold">가입 승인 대기</h1>
      {error && <p className="text-sm text-red-600">{error.message}</p>}
      {pending?.length === 0 && (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          대기 중인 신청이 없습니다.
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {pending?.map((p) => (
          <li
            key={p.id}
            className="flex items-center justify-between rounded border border-neutral-200 p-3 text-sm dark:border-neutral-800"
          >
            <div>
              <p className="font-medium">
                {p.full_name} ({p.nickname})
              </p>
              <p className="text-neutral-600 dark:text-neutral-400">
                {p.email} ·{" "}
                {(p.schools as unknown as { name: string } | null)?.name ?? "-"}{" "}
                · {new Date(p.created_at as string).toLocaleDateString("ko-KR")}
              </p>
            </div>
            <div className="flex gap-2">
              <ActionButton
                action={setApprovalStatus.bind(null, p.id as string, "approved")}
                label="승인"
                className="rounded bg-neutral-900 px-3 py-1.5 text-white dark:bg-white dark:text-neutral-900"
              />
              <ActionButton
                action={setApprovalStatus.bind(null, p.id as string, "rejected")}
                label="거절"
                className="rounded border border-neutral-300 px-3 py-1.5 dark:border-neutral-700"
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
