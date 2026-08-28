import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signImagePath } from "@/lib/storage/signedUrl";
import { StatusBadge } from "@/components/StatusBadge";
import { ActionButton } from "@/components/ActionButton";
import { reservePost, cancelReservation, completePost } from "./actions";
import { CommentForm } from "./CommentForm";

type SharePostDetail = {
  id: string;
  title: string;
  description: string;
  status: string;
  school_level: string;
  category: string;
  carbon_g: number;
  author_id: string;
  reserved_by: string | null;
  author: { nickname: string } | null;
  item_type: { label: string } | null;
  share_post_images: { storage_path: string; sort_order: number }[];
  share_comments: {
    id: string;
    body: string;
    created_at: string;
    author: { nickname: string } | null;
  }[];
};

export default async function SharePostDetailPage(
  props: PageProps<"/share/[id]">,
) {
  const { id } = await props.params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: post, error } = await supabase
    .from("share_posts")
    .select(
      `id, title, description, status, school_level, category, carbon_g,
       author_id, reserved_by,
       author:profiles!share_posts_author_id_fkey(nickname),
       item_type:item_types(label),
       share_post_images(storage_path, sort_order),
       share_comments(id, body, created_at, author:profiles!share_comments_author_id_fkey(nickname))`,
    )
    .eq("id", id)
    .single<SharePostDetail>();

  if (error || !post) notFound();

  const images = [...post.share_post_images].sort((a, b) => a.sort_order - b.sort_order);
  const imageUrls = await Promise.all(
    images.map((img) => signImagePath(supabase, "share-images", img.storage_path)),
  );
  const comments = [...post.share_comments].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );

  const isAuthor = user?.id === post.author_id;
  const isReserver = user?.id === post.reserved_by;

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-2 flex items-center gap-2">
        <StatusBadge status={post.status} />
        <span className="text-xs text-neutral-500">{post.category}</span>
      </div>
      <h1 className="mb-1 text-xl font-semibold">{post.title}</h1>
      <p className="mb-4 text-sm text-neutral-500">
        {post.author?.nickname} · {post.item_type?.label} · 탄소 {post.carbon_g}g
      </p>

      {imageUrls.length > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          {imageUrls.map(
            (url, i) =>
              url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={url}
                  alt=""
                  className="aspect-square w-full rounded object-cover"
                />
              ),
          )}
        </div>
      )}

      <p className="mb-6 whitespace-pre-wrap text-sm">{post.description}</p>

      <div className="mb-6 flex gap-2">
        {post.status === "available" && !isAuthor && (
          <ActionButton
            action={reservePost.bind(null, post.id)}
            label="예약하기"
            pendingLabel="예약 중..."
            className="rounded bg-neutral-900 px-4 py-2 text-sm text-white dark:bg-white dark:text-neutral-900"
          />
        )}
        {post.status === "reserved" && (isAuthor || isReserver) && (
          <ActionButton
            action={cancelReservation.bind(null, post.id)}
            label="예약 취소"
            pendingLabel="취소 중..."
            className="rounded border border-neutral-300 px-4 py-2 text-sm dark:border-neutral-700"
          />
        )}
        {post.status === "reserved" && isAuthor && (
          <ActionButton
            action={completePost.bind(null, post.id)}
            label="나눔완료로 변경"
            pendingLabel="변경 중..."
            className="rounded bg-neutral-900 px-4 py-2 text-sm text-white dark:bg-white dark:text-neutral-900"
          />
        )}
      </div>

      <h2 className="mb-2 text-sm font-semibold">댓글 {comments.length}</h2>
      <ul className="mb-4 flex flex-col gap-2">
        {comments.map((c) => (
          <li key={c.id} className="rounded border border-neutral-200 p-2 text-sm dark:border-neutral-800">
            <p className="mb-1 text-xs font-medium text-neutral-500">
              {c.author?.nickname}
            </p>
            <p>{c.body}</p>
          </li>
        ))}
        {comments.length === 0 && (
          <p className="text-sm text-neutral-500">아직 댓글이 없습니다.</p>
        )}
      </ul>

      <CommentForm postId={post.id} disabled={post.status === "reserved"} />
    </div>
  );
}
