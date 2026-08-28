import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signImagePath } from "@/lib/storage/signedUrl";
import { StatusBadge } from "@/components/StatusBadge";
import {
  CATEGORY_MAP,
  SCHOOL_LEVELS,
  SCHOOL_LEVEL_LABELS,
  isValidCategory,
  type SchoolLevel,
} from "@/lib/categories";

type ShareListImage = { storage_path: string; sort_order: number };
type ShareListPost = {
  id: string;
  title: string;
  status: string;
  school_level: string;
  category: string;
  share_post_images: ShareListImage[];
};

export default async function SharePage(props: PageProps<"/share">) {
  const params = await props.searchParams;
  const schoolLevel = typeof params.school_level === "string" ? params.school_level : "";
  const category = typeof params.category === "string" ? params.category : "";
  const hasValidFilter = schoolLevel && category && isValidCategory(schoolLevel, category);

  const supabase = await createClient();
  let query = supabase
    .from("share_posts")
    .select("id, title, status, school_level, category, share_post_images(storage_path, sort_order)")
    .order("created_at", { ascending: false });

  if (hasValidFilter) {
    query = query.eq("school_level", schoolLevel).eq("category", category);
  }

  const { data: posts, error } = await query;

  const thumbnails = new Map<string, string | null>();
  for (const post of (posts ?? []) as ShareListPost[]) {
    const first = [...post.share_post_images].sort((a, b) => a.sort_order - b.sort_order)[0];
    if (first) {
      thumbnails.set(post.id, await signImagePath(supabase, "share-images", first.storage_path));
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">나눔</h1>
        <Link
          href="/share/new"
          className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
        >
          글쓰기
        </Link>
      </div>

      <form method="get" className="mb-4 flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span>학교급</span>
          <select
            name="school_level"
            defaultValue={schoolLevel}
            className="rounded border border-neutral-300 px-2 py-1 dark:border-neutral-700 dark:bg-neutral-900"
          >
            <option value="">전체</option>
            {SCHOOL_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {SCHOOL_LEVEL_LABELS[lvl]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span>카테고리</span>
          <select
            name="category"
            defaultValue={category}
            className="rounded border border-neutral-300 px-2 py-1 dark:border-neutral-700 dark:bg-neutral-900"
          >
            <option value="">전체</option>
            {(schoolLevel && SCHOOL_LEVELS.includes(schoolLevel as SchoolLevel)
              ? CATEGORY_MAP[schoolLevel as SchoolLevel]
              : [...CATEGORY_MAP.elementary, ...CATEGORY_MAP.secondary]
            ).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded border border-neutral-300 px-3 py-1.5 dark:border-neutral-700"
        >
          필터 적용
        </button>
        {hasValidFilter && (
          <Link href="/share" className="text-neutral-600 underline dark:text-neutral-400">
            초기화
          </Link>
        )}
      </form>

      {error && <p className="text-sm text-red-600">{error.message}</p>}
      {posts?.length === 0 && (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          조건에 맞는 나눔 글이 없습니다.
        </p>
      )}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(posts as ShareListPost[] | null)?.map((post) => (
          <li key={post.id}>
            <Link
              href={`/share/${post.id}`}
              className="block overflow-hidden rounded border border-neutral-200 dark:border-neutral-800"
            >
              <div className="aspect-square bg-neutral-100 dark:bg-neutral-900">
                {thumbnails.get(post.id) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumbnails.get(post.id)!}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="p-2">
                <div className="mb-1">
                  <StatusBadge status={post.status} />
                </div>
                <p className="truncate text-sm font-medium">{post.title}</p>
                <p className="truncate text-xs text-neutral-500">{post.category}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
