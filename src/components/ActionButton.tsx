"use client";

import { useActionState } from "react";

type ActionResult = { error?: string };

// A <form action={...}> whose action is a plain server action returning a
// value (rather than void) doesn't satisfy React's form-action type, and we
// want the error message on screen anyway -- so every state-changing button
// (reserve/cancel/complete, admin approve/reject) goes through
// useActionState via this one wrapper instead of a bare <form>.
export function ActionButton({
  action,
  label,
  pendingLabel,
  className,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  label: string;
  pendingLabel?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <div>
      <form action={formAction}>
        <button type="submit" disabled={pending} className={className}>
          {pending ? (pendingLabel ?? label) : label}
        </button>
      </form>
      {state.error && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {state.error}
        </p>
      )}
    </div>
  );
}
