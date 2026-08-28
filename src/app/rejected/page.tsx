import { logout } from "@/app/actions";

export default function RejectedPage() {
  return (
    <main className="mx-auto flex min-h-full max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-lg font-semibold">가입이 거절되었습니다</h1>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        가입 신청이 승인되지 않았습니다. 문의사항은 관리자에게 연락해주세요.
      </p>
      <form action={logout}>
        <button type="submit" className="text-sm underline">
          로그아웃
        </button>
      </form>
    </main>
  );
}
