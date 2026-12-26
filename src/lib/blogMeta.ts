// no fs here on purpose: a client component importing a value from mdx.ts breaks the whole build

export type PostCategory = "life" | "media" | "engineering";

export const CATEGORIES: readonly PostCategory[] = ["life", "media", "engineering"];

/** one line per category, shown when that category is the only one selected */
export const CATEGORY_DESCRIPTIONS: Record<PostCategory, string> = {
  life: "figuring it out",
  media: "",
  engineering: "code and rabbit holes",
};

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

/** 2026-08-04 → "04 august 2026" by string, never new Date(), which reads a bare day as UTC */
export function formatPostDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

/** 2026-08-04 → "Aug 4, 2026", for the lists and rails; the same string surgery. */
export function formatShortDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const month = MONTHS[Number(m[2]) - 1];
  return `${month[0].toUpperCase()}${month.slice(1, 3)} ${Number(m[3])}, ${m[1]}`;
}
