"use client";

import { useActionState, useState } from "react";
import { createSharePost, type CreateSharePostState } from "./actions";
import { ImageUploader } from "@/components/ImageUploader";
import {
  CATEGORY_MAP,
  SCHOOL_LEVELS,
  SCHOOL_LEVEL_LABELS,
  type SchoolLevel,
} from "@/lib/categories";

const initialState: CreateSharePostState = {};

export function NewSharePostForm({
  itemTypes,
}: {
  itemTypes: { id: string; label: string; carbon_g: number }[];
}) {
  const [state, action, pending] = useActionState(createSharePost, initialState);
  const [schoolLevel, setSchoolLevel] = useState<SchoolLevel>("elementary");

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span>제목</span>
        <input
          name="title"
          required
          className="rounded border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span>설명</span>
        <textarea
          name="description"
          required
          rows={4}
          className="rounded border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        />
      </label>

      <div className="flex gap-3">
        <label className="flex flex-1 flex-col gap-1 text-sm">
          <span>학교급</span>
          <select
            name="school_level"
            value={schoolLevel}
            onChange={(e) => setSchoolLevel(e.target.value as SchoolLevel)}
            className="rounded border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          >
            {SCHOOL_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {SCHOOL_LEVEL_LABELS[lvl]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-1 flex-col gap-1 text-sm">
          <span>카테고리</span>
          <select
            name="category"
            key={schoolLevel}
            required
            className="rounded border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          >
            {CATEGORY_MAP[schoolLevel].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span>품목 유형</span>
        <select
          name="item_type_id"
          required
          className="rounded border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        >
          <option value="">선택해주세요</option>
          {itemTypes.map((it) => (
            <option key={it.id} value={it.id}>
              {it.label} (탄소 {it.carbon_g}g 절감)
            </option>
          ))}
        </select>
      </label>

      <ImageUploader name="images" minCount={1} maxCount={4} />

      {state.error && (
        <p className="text-sm text-red-600" role="alert">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
      >
        {pending ? "등록 중..." : "나눔 글 등록"}
      </button>
    </form>
  );
}
