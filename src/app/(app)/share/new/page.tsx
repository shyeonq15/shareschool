import { createClient } from "@/lib/supabase/server";
import { NewSharePostForm } from "./NewSharePostForm";

export default async function NewSharePostPage() {
  const supabase = await createClient();
  const { data: itemTypes } = await supabase
    .from("item_types")
    .select("id, label, carbon_g")
    .order("label");

  return (
    <div className="mx-auto max-w-lg p-6">
      <h1 className="mb-4 text-lg font-semibold">나눔 글 작성</h1>
      <NewSharePostForm itemTypes={itemTypes ?? []} />
    </div>
  );
}
