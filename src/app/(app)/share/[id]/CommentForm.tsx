"use client";

import { useActionState } from "react";
import { addComment } from "./actions";

export function CommentForm({ postId, disabled }: { postId: string; disabled: boolean }) {
  const [state, action, pending] = useActionState(
    addComment.bind(null, postId),
    {},
  );

  if (disabled) {
    return (
      <p className="rounded border border-dashed border-neutral-300 p-3 text-sm text-neutral-500 dark:border-neutral-700">
        예약중인 글에는 댓글을 남길 수 없습니다. 예약이 취소되거나 나눔완료로
        바뀌면 다시 작성할 수 있어요.
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-2">
      <textarea
        name="body"
        required
        rows={2}
        placeholder="댓글을 입력하세요"
        className="rounded border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
      />
      {state.error && (
        <p className="text-sm text-red-600" role="alert">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded bg-neutral-900 px-3 py-1.5 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
      >
        {pending ? "등록 중..." : "댓글 등록"}
      </button>
    </form>
  );
}
