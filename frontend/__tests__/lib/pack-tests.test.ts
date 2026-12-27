import { describe, expect, it } from "vitest";
import { TVK_GROUP1_MATHS_PACK_ID as ID, TVK_GROUP1_MATHS_PATH, getPackTests, packPracticeHref, questionsForTest, readingPagePath } from "@/lib/packTests";

const all = Array.from({ length: 150 }, (_, i) => i + 1);
const NEW = "2027-01-05T00:00:00Z";
const OLD = "2026-07-01T00:00:00Z";

describe("pack tests", () => {
  it("splits any new pack over 50 into tests of 50 that cover every question once", () => {
    const tests = getPackTests(NEW, 150);
    expect(tests.map((t) => [t.from, t.to])).toEqual([[1, 50], [51, 100], [101, 150]]);
    expect(tests.flatMap((t) => questionsForTest("any", all, { test: String(t.number), ...t }))).toEqual(all);
    expect(getPackTests(NEW, 120)[2]).toMatchObject({ from: 101, to: 120, limit: 20 });
  });

  it("keeps small packs and older packs as one run", () => {
    expect(getPackTests(NEW, 50)).toEqual([]);
    expect(getPackTests(OLD, 90)).toEqual([]);
    expect(getPackTests(null, 90)).toEqual([]);
    expect(questionsForTest("old", all, { test: null, offset: 0, limit: 10 })).toEqual(all);
  });

  it("still honours Group 1 Maths test links shared before links had a test number", () => {
    expect(questionsForTest(ID, all, { test: null, offset: 50, limit: 50 })).toEqual(all.slice(50, 100));
  });

  it("links to the chosen test", () => {
    const pack = { id: ID, name: "Group 1 Maths PYQ", creatorName: "Er Thangamuthu (TVK)" };
    const params = (href: string) => Object.fromEntries(new URL(href, "https://x.in").searchParams);
    expect(params(packPracticeHref(pack, getPackTests(NEW, 150)[1]))).toMatchObject({ pack_id: ID, label: "Group 1 Maths PYQ · Test 2", level: "2", offset: "50", limit: "50", test: "2" });
    expect(params(packPracticeHref(pack, { offset: 0, limit: 20 }))).not.toHaveProperty("test");
  });
});

describe("readingPagePath", () => {
  const pack = { id: "p", name: "TVK Maths Test 02", question_count: 23, created_at: NEW, is_private: false };

  it("gives every new public pack its own address", () => {
    expect(readingPagePath(pack, "er-thangamuthu-tvk")).toBe("/tnpsc-study-materials/er-thangamuthu-tvk/tvk-maths-test-02");
    expect(decodeURIComponent(readingPagePath({ ...pack, name: "வினா எழுத்துகள்" }, "x")!)).toBe("/tnpsc-study-materials/x/வினா-எழுத்துகள்");
  });

  it("gives none to private, older or very small packs", () => {
    expect(readingPagePath({ ...pack, is_private: true }, "x")).toBeNull();
    expect(readingPagePath({ ...pack, created_at: OLD }, "x")).toBeNull();
    expect(readingPagePath({ ...pack, question_count: 9 }, "x")).toBeNull();
  });

  it("keeps the Group 1 Maths address", () => {
    expect(readingPagePath({ ...pack, id: ID }, "er-thangamuthu-tvk")).toBe(TVK_GROUP1_MATHS_PATH);
  });
});
