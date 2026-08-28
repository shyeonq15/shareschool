// Shared school-level/category mapping. Also encoded as a Postgres function
// (is_valid_category, see supabase/migrations/20260101000002_category_check.sql)
// which is the actual enforcement boundary -- this module is for building
// UI select options and client-side validation only. Keep both in sync.
export const SCHOOL_LEVELS = ["elementary", "secondary"] as const;
export type SchoolLevel = (typeof SCHOOL_LEVELS)[number];

export const CATEGORY_MAP: Record<SchoolLevel, readonly string[]> = {
  elementary: ["수업자료", "학급자료"],
  secondary: [
    "국어",
    "수학",
    "사회",
    "영어",
    "역사",
    "과학",
    "기술",
    "미술",
    "음악",
    "체육",
  ],
} as const;

export const SCHOOL_LEVEL_LABELS: Record<SchoolLevel, string> = {
  elementary: "초등",
  secondary: "중등",
};

export function isValidCategory(
  schoolLevel: string,
  category: string,
): schoolLevel is SchoolLevel {
  return (
    (SCHOOL_LEVELS as readonly string[]).includes(schoolLevel) &&
    CATEGORY_MAP[schoolLevel as SchoolLevel].includes(category)
  );
}
