"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type ActionResult = { error?: string };

// None of these actions check "is this transition/caller allowed" -- the
// share_posts_enforce_transition trigger and share_comments_check_post_status
// trigger are the actual boundary (R12-R15, AC7-AC9). A disallowed call
// surfaces as a Postgres error here, which we just relay to the UI.

export async function reservePost(
  postId: string,
  _prev: ActionResult,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "로그인이 필요합니다." };

  const { error } = await supabase
    .from("share_posts")
    .update({ status: "reserved", reserved_by: user.id })
    .eq("id", postId);

  if (error) return { error: describeShareError(error.message) };
  revalidatePath(`/share/${postId}`);
  revalidatePath("/share");
  return {};
}

export async function cancelReservation(
  postId: string,
  _prev: ActionResult,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("share_posts")
    .update({ status: "available" })
    .eq("id", postId);

  if (error) return { error: describeShareError(error.message) };
  revalidatePath(`/share/${postId}`);
  revalidatePath("/share");
  return {};
}

export async function completePost(
  postId: string,
  _prev: ActionResult,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("share_posts")
    .update({ status: "completed" })
    .eq("id", postId);

  if (error) return { error: describeShareError(error.message) };
  revalidatePath(`/share/${postId}`);
  revalidatePath("/share");
  return {};
}

export async function addComment(
  postId: string,
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return { error: "댓글 내용을 입력해주세요." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "로그인이 필요합니다." };

  const { error } = await supabase
    .from("share_comments")
    .insert({ post_id: postId, author_id: user.id, body });

  if (error) return { error: describeShareError(error.message) };
  revalidatePath(`/share/${postId}`);
  return {};
}

function describeShareError(message: string): string {
  if (message.includes("cannot comment on a reserved")) {
    return "예약중인 글에는 댓글을 남길 수 없습니다.";
  }
  if (message.includes("cannot reserve their own")) {
    return "본인 글은 예약할 수 없습니다.";
  }
  if (message.includes("only the reserver or the author")) {
    return "예약자 또는 글쓴이만 예약을 취소할 수 있습니다.";
  }
  if (message.includes("only the author can mark")) {
    return "글쓴이만 나눔완료로 바꿀 수 있습니다.";
  }
  if (message.includes("invalid status transition") || message.includes("completed posts cannot")) {
    return "지금 상태에서는 처리할 수 없는 요청입니다.";
  }
  return message;
}
