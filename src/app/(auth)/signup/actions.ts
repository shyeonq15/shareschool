"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type SignupState = {
  error?: string;
  awaitingEmailConfirmation?: boolean;
};

// Schools normally come from the Kakao search flow (R21/R22, T14/T15) --
// out of scope for this prototype slice. Here the signup form takes a plain
// school name and this action find-or-creates a row for it. Writes to
// `schools` are service-role only (R34), same as the real flow will be, so
// this substitutes the data source without changing the write boundary.
async function findOrCreateSchool(name: string): Promise<string> {
  const admin = createAdminClient();
  const trimmed = name.trim();

  const { data: existing } = await admin
    .from("schools")
    .select("id")
    .eq("name", trimmed)
    .maybeSingle();
  if (existing) return existing.id as string;

  const { data: created, error } = await admin
    .from("schools")
    .insert({ name: trimmed })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return created.id as string;
}

export async function signup(
  _prev: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const nickname = String(formData.get("nickname") ?? "").trim();
  const schoolName = String(formData.get("school_name") ?? "").trim();

  if (!email || !password || !fullName || !nickname || !schoolName) {
    return { error: "모든 항목을 입력해주세요." };
  }
  if (password.length < 8) {
    return { error: "비밀번호는 8자 이상이어야 합니다." };
  }

  const admin = createAdminClient();
  const { data: nicknameTaken } = await admin
    .from("profiles")
    .select("id")
    .eq("nickname", nickname)
    .maybeSingle();
  if (nicknameTaken) {
    return { error: "이미 사용 중인 닉네임입니다." };
  }

  let schoolId: string;
  try {
    schoolId = await findOrCreateSchool(schoolName);
  } catch {
    return { error: "학교 정보를 저장하지 못했습니다. 다시 시도해주세요." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        nickname,
        school_id: schoolId,
      },
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      return { error: "이미 가입된 이메일입니다." };
    }
    return { error: error.message };
  }

  if (!data.session) {
    // Email confirmation is on (Pre-Work step 1): no session yet.
    return { awaitingEmailConfirmation: true };
  }

  // Session exists (email confirmation off): proxy.ts will route this
  // (now pending) user to /pending on the next request.
  redirect("/pending");
}
