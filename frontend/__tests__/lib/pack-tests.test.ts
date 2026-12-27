import { describe, expect, it } from "vitest";
import { TVK_GROUP1_MATHS_PACK_ID as ID, getPackTests, packPracticeHref, questionsForTest } from "@/lib/packTests";

const all = Array.from({ length: 150 }, (_, i) => i + 1);

describe("pack tests", () => {
  it("splits the Group 1 maths pack into three tests of 50 that cover every question once", () => {
    const tests = getPackTests(ID, 150);
    expect(tests.map((t) => [t.from, t.to])).toEqual([[1, 50], [51, 100], [101, 150]]);
    expect(tests.flatMap((t) => questionsForTest(ID, all, t.offset, t.limit))).toEqual(all);
  });

  it("gives the last test only what is left", () => {
    expect(getPackTests(ID, 120)[2]).toMatchObject({ from: 101, to: 120, limit: 20 });
  });

  it("leaves other packs as one run, whatever the link's limit says", () => {
    expect(getPackTests("other", 150)).toEqual([]);
    expect(questionsForTest("other", all, 0, 10)).toEqual(all);
  });

  it("links to the chosen test", () => {
    const pack = { id: ID, name: "Group 1 Maths PYQ", creatorName: "Er Thangamuthu (TVK)" };
    const params = new URL(packPracticeHref(pack, getPackTests(ID, 150)[1]), "https://x.in").searchParams;
    expect(Object.fromEntries(params)).toMatchObject({ pack_id: ID, label: "Group 1 Maths PYQ · Test 2", level: "2", offset: "50", limit: "50" });
  });
});
