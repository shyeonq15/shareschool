import { logout } from "@/app/actions";

export default function PendingPage() {
  return (
    <main className="mx-auto flex min-h-full max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-lg font-semibold">승인 대기 중입니다</h1>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        관리자가 가입 신청을 확인하고 있어요. 승인되면 이 화면 대신 서비스를
        이용할 수 있습니다.
      </p>
      <form action={logout}>
        <button type="submit" className="text-sm underline">
          로그아웃
        </button>
      </form>
    </main>
  );
}
