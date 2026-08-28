"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// RLS (profiles_update policy + enforce_profile_update trigger) is what
// actually stops a non-admin from calling this successfully -- this action
// does no authorization check of its own, matching the PRD's "규칙은 DB에서
// 강제한다" design. A non-admin caller gets a Postgres error here.
export async function setApprovalStatus(
  profileId: string,
  status: "approved" | "rejected",
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ status })
    .eq("id", profileId);

  if (error) {
    return { error: error.message };
  }
  revalidatePath("/admin/approvals");
  return {};
}
