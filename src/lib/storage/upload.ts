import type { SupabaseClient } from "@supabase/supabase-js";

// Client-side upload straight to Storage (RLS on storage.objects enforces
// the "<own uid>/..." path prefix, see the share_images_insert policy).
// `maxCount` is passed in by the caller so this one function serves both
// the 4-photo share form and the future 2-photo club form (T8's "최대
// 장수 파라미터화").
export async function uploadImages(
  supabase: SupabaseClient,
  {
    bucket,
    userId,
    postId,
    files,
    maxCount,
  }: {
    bucket: string;
    userId: string;
    postId: string;
    files: File[];
    maxCount: number;
  },
): Promise<string[]> {
  if (files.length > maxCount) {
    throw new Error(`사진은 최대 ${maxCount}장까지 첨부할 수 있습니다.`);
  }

  const paths: string[] = [];
  for (const [index, file] of files.entries()) {
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${userId}/${postId}/${index}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) {
      // Best-effort cleanup of what already succeeded in this batch.
      if (paths.length > 0) {
        await supabase.storage.from(bucket).remove(paths);
      }
      throw new Error(error.message);
    }
    paths.push(path);
  }
  return paths;
}
