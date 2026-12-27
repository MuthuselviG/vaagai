import { slugify } from "./slugify";

// Every pack added from this day on gets its reading page, its 10-at-a-time
// paging and its tests of 50 automatically. Older packs stay as they were.
export const AUTO_PAGE_FROM = "2026-12-27T00:00:00Z";
export const MIN_READING_QUESTIONS = 10;
export const READING_PAGE_SIZE = 10;
const TEST_SIZE = 50;

export const TVK_GROUP1_MATHS_PACK_ID = "5e5d3af1-e75f-4b48-bb9d-6f5730caaf0f";
export const TVK_GROUP1_MATHS_PATH = "/tnpsc-study-materials/er-thangamuthu/tvk-maths/group-1-maths-pyq";

// Packs whose reading page has its own fixed address instead of the shared route.
export const OWN_READING_PAGE: Record<string, string> = {
  [TVK_GROUP1_MATHS_PACK_ID]: TVK_GROUP1_MATHS_PATH,
};

export type PackBasics = { id: string; name: string; question_count: number; created_at?: string | null; is_private?: boolean | null };
export type PackTest = { number: number; from: number; to: number; offset: number; limit: number };

const isAutomatic = (createdAt?: string | null) => !!createdAt && Date.parse(createdAt) >= Date.parse(AUTO_PAGE_FROM);

/** Address of the page with every question solved, or null when the pack has none. */
export function readingPagePath(pack: PackBasics, creatorSlug: string): string | null {
  if (pack.is_private) return null;
  if (OWN_READING_PAGE[pack.id]) return OWN_READING_PAGE[pack.id];
  if (!isAutomatic(pack.created_at) || pack.question_count < MIN_READING_QUESTIONS) return null;
  const slug = slugify(pack.name);
  return slug ? `/tnpsc-study-materials/${creatorSlug}/${encodeURIComponent(slug)}` : null;
}

/** The tests of 50 a pack is split into, or an empty list when it is one single run. */
export function getPackTests(createdAt: string | null | undefined, questionCount: number): PackTest[] {
  if (!isAutomatic(createdAt) || questionCount <= TEST_SIZE) return [];
  return Array.from({ length: Math.ceil(questionCount / TEST_SIZE) }, (_, i) => {
    const offset = i * TEST_SIZE;
    const limit = Math.min(TEST_SIZE, questionCount - offset);
    return { number: i + 1, from: offset + 1, to: offset + limit, offset, limit };
  });
}

/** Keeps only the chosen test's questions. Links without a test number open the whole pack. */
export function questionsForTest<Q>(packId: string, questions: Q[], run: { test: string | null; offset: number; limit: number }): Q[] {
  // Group 1 Maths links shared before the test number existed carry only offset and limit.
  const isTest = run.test !== null || packId === TVK_GROUP1_MATHS_PACK_ID;
  return isTest ? questions.slice(run.offset, run.offset + run.limit) : questions;
}

export function packPracticeHref(
  pack: { id: string; name: string; creatorName: string },
  run: { number?: number; offset: number; limit: number }
): string {
  const label = run.number ? `${pack.name} · Test ${run.number}` : pack.name;
  return `/practice/pack/${encodeURIComponent(pack.id)}?pack_id=${pack.id}&label=${encodeURIComponent(label)}&creator=${encodeURIComponent(pack.creatorName)}&level=${run.number ?? 1}&offset=${run.offset}&limit=${run.limit}${run.number ? `&test=${run.number}` : ""}`;
}
