"use client";

import { useState } from "react";

// Plain <input type="file" name={name} multiple>, kept uncontrolled so the
// files still flow through normally as part of the enclosing <form>'s
// FormData (formData.getAll(name) in the Server Action). This component
// only adds a client-side max-count check and thumbnail previews -- it is
// UX, not the enforcement boundary (that's share_post_images_check_count()
// in the DB).
export function ImageUploader({
  name,
  maxCount,
  minCount = 0,
}: {
  name: string;
  maxCount: number;
  minCount?: number;
}) {
  const [previews, setPreviews] = useState<string[]>([]);
  const [tooMany, setTooMany] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    setTooMany(files.length > maxCount);
    previews.forEach((url) => URL.revokeObjectURL(url));
    setPreviews(files.slice(0, maxCount).map((f) => URL.createObjectURL(f)));
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        type="file"
        name={name}
        accept="image/*"
        multiple
        required={minCount > 0}
        onChange={handleChange}
        className="text-sm"
      />
      <p className="text-xs text-neutral-500">
        사진 {minCount > 0 ? `${minCount}~${maxCount}` : `최대 ${maxCount}`}장
      </p>
      {tooMany && (
        <p className="text-xs text-red-600">
          사진은 최대 {maxCount}장까지만 첨부할 수 있어요. 이대로 저장하면
          거절됩니다.
        </p>
      )}
      {previews.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {previews.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={src}
              alt=""
              className="h-16 w-16 rounded object-cover"
            />
          ))}
        </div>
      )}
    </div>
  );
}
