// Big packs are taken as several shorter tests. Only packs listed here are
// split; every other pack stays a single run.
export const TVK_GROUP1_MATHS_PACK_ID = "5e5d3af1-e75f-4b48-bb9d-6f5730caaf0f";
export const TVK_GROUP1_MATHS_PATH = "/tnpsc-study-materials/er-thangamuthu/tvk-maths/group-1-maths-pyq";

const TEST_SIZE_BY_PACK_ID: Record<string, number> = {
  [TVK_GROUP1_MATHS_PACK_ID]: 50,
};

// MCQ packs that also have a page with every question solved.
export const SOLUTIONS_PAGE_BY_PACK_ID: Record<string, string> = {
  [TVK_GROUP1_MATHS_PACK_ID]: TVK_GROUP1_MATHS_PATH,
};

export type PackTest = { number: number; from: number; to: number; offset: number; limit: number };

/** The tests a pack is split into, or an empty list when it is one single run. */
export function getPackTests(packId: string, questionCount: number): PackTest[] {
  const size = TEST_SIZE_BY_PACK_ID[packId];
  if (!size || questionCount <= size) return [];
  return Array.from({ length: Math.ceil(questionCount / size) }, (_, i) => {
    const offset = i * size;
    const limit = Math.min(size, questionCount - offset);
    return { number: i + 1, from: offset + 1, to: offset + limit, offset, limit };
  });
}

/** Keeps only the questions of the chosen test; packs that aren't split are returned whole. */
export function questionsForTest<Q>(packId: string, questions: Q[], offset: number, limit: number): Q[] {
  return TEST_SIZE_BY_PACK_ID[packId] ? questions.slice(offset, offset + limit) : questions;
}

export function packPracticeHref(
  pack: { id: string; name: string; creatorName: string },
  run: { number?: number; offset: number; limit: number }
): string {
  const label = run.number ? `${pack.name} · Test ${run.number}` : pack.name;
  return `/practice/pack/${encodeURIComponent(pack.id)}?pack_id=${pack.id}&label=${encodeURIComponent(label)}&creator=${encodeURIComponent(pack.creatorName)}&level=${run.number ?? 1}&offset=${run.offset}&limit=${run.limit}`;
}
