"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signup, type SignupState } from "./actions";

const initialState: SignupState = {};

export default function SignupPage() {
  const [state, action, pending] = useActionState(signup, initialState);

  if (state.awaitingEmailConfirmation) {
    return (
      <main className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-4 p-6 text-center">
        <h1 className="text-lg font-semibold">가입 신청 완료</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          이메일로 전송된 확인 링크를 눌러 이메일 인증을 마친 뒤 로그인해주세요.
          로그인 후에는 관리자 승인을 기다리는 화면이 표시됩니다.
        </p>
        <Link href="/login" className="text-sm underline">
          로그인으로 이동
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-lg font-semibold">교사 가입</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          가입 후 관리자 승인이 필요합니다.
        </p>
      </div>
      <form action={action} className="flex flex-col gap-3">
        <Field label="이메일" name="email" type="email" autoComplete="email" required />
        <Field
          label="비밀번호 (8자 이상)"
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
        <Field label="성함" name="full_name" required />
        <Field label="닉네임" name="nickname" required />
        <Field
          label="학교"
          name="school_name"
          placeholder="예: 언남초등학교"
          required
        />
        {state.error && (
          <p className="text-sm text-red-600" role="alert">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="mt-2 rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        >
          {pending ? "가입 중..." : "가입하기"}
        </button>
      </form>
      <p className="text-center text-sm text-neutral-600 dark:text-neutral-400">
        이미 계정이 있나요?{" "}
        <Link href="/login" className="underline">
          로그인
        </Link>
      </p>
    </main>
  );
}

function Field({
  label,
  name,
  type = "text",
  ...rest
}: {
  label: string;
  name: string;
  type?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        className="rounded border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        {...rest}
      />
    </label>
  );
}
