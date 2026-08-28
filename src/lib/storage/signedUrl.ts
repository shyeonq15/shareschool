import type { SupabaseClient } from "@supabase/supabase-js";

const SIGNED_URL_TTL_SECONDS = 60 * 10;

// share-images is a private bucket (Pre-Work step 2), so every read goes
// through a short-lived signed URL rather than a public one.
export async function signImagePath(
  supabase: SupabaseClient,
  bucket: string,
  path: string,
): Promise<string | null> {
  const { data } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  return data?.signedUrl ?? null;
}
