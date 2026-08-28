import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-full max-w-sm flex-col items-center justify-center gap-6 p-6 text-center">
      <div>
        <h1 className="text-2xl font-semibold">나눔학교</h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          승인된 교사만 이용하는 물건 나눔 플랫폼 프로토타입입니다.
        </p>
      </div>
      <div className="flex gap-3">
        <Link
          href="/login"
          className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
        >
          로그인
        </Link>
        <Link
          href="/signup"
          className="rounded border border-neutral-300 px-4 py-2 text-sm font-medium dark:border-neutral-700"
        >
          가입하기
        </Link>
      </div>
    </main>
  );
}
