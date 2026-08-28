"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidCategory } from "@/lib/categories";

const BUCKET = "share-images";
const MIN_IMAGES = 1;
const MAX_IMAGES = 4;

export type CreateSharePostState = { error?: string };

export async function createSharePost(
  _prev: CreateSharePostState,
  formData: FormData,
): Promise<CreateSharePostState> {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const schoolLevel = String(formData.get("school_level") ?? "");
  const category = String(formData.get("category") ?? "");
  const itemTypeId = String(formData.get("item_type_id") ?? "");
  const images = formData
    .getAll("images")
    .filter((f): f is File => f instanceof File && f.size > 0);

  if (!title || !description || !itemTypeId) {
    return { error: "모든 항목을 입력해주세요." };
  }
  if (!isValidCategory(schoolLevel, category)) {
    return { error: "학교급에 맞지 않는 카테고리입니다." };
  }
  // R10: 1~4 photos. The DB trigger only enforces the max (4) -- see
  // supabase/migrations/20260101000003_share_schema.sql -- so the minimum
  // has to be checked here.
  if (images.length < MIN_IMAGES || images.length > MAX_IMAGES) {
    return { error: `사진은 ${MIN_IMAGES}~${MAX_IMAGES}장 첨부해야 합니다.` };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "로그인이 필요합니다." };
  }

  const { data: post, error: postError } = await supabase
    .from("share_posts")
    .insert({
      author_id: user.id,
      title,
      description,
      school_level: schoolLevel,
      category,
      item_type_id: itemTypeId,
    })
    .select("id")
    .single();

  if (postError || !post) {
    return { error: postError?.message ?? "글을 저장하지 못했습니다." };
  }

  const uploadedPaths: string[] = [];
  for (const [index, file] of images.entries()) {
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${user.id}/${post.id}/${index}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });

    if (uploadError) {
      await cleanupFailedPost(post.id as string, uploadedPaths);
      return { error: "사진 업로드에 실패했습니다. 다시 시도해주세요." };
    }
    uploadedPaths.push(path);

    const { error: imageRowError } = await supabase
      .from("share_post_images")
      .insert({ post_id: post.id, storage_path: path, sort_order: index });

    if (imageRowError) {
      await cleanupFailedPost(post.id as string, uploadedPaths);
      return { error: "사진 저장에 실패했습니다. 다시 시도해주세요." };
    }
  }

  redirect(`/share/${post.id}`);
}

// Best-effort rollback for a post whose image step failed partway through.
// Uses the service-role client: there's no author DELETE policy on
// share_posts (T7 scope has no edit/delete feature), so cleanup has to
// bypass RLS deliberately, only for the row this action itself just
// created.
async function cleanupFailedPost(postId: string, storagePaths: string[]) {
  const admin = createAdminClient();
  if (storagePaths.length > 0) {
    await admin.storage.from(BUCKET).remove(storagePaths);
  }
  await admin.from("share_posts").delete().eq("id", postId);
}
