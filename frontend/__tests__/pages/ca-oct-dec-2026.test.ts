import { metadata as octEn } from "@/app/tnpsc-study-materials/current-affairs/october-2026/page";
import { metadata as octTa } from "@/app/tnpsc-study-materials/current-affairs/october-2026-tamil/page";
import { metadata as novEn } from "@/app/tnpsc-study-materials/current-affairs/november-2026/page";
import { metadata as novTa } from "@/app/tnpsc-study-materials/current-affairs/november-2026-tamil/page";
import { metadata as decEn } from "@/app/tnpsc-study-materials/current-affairs/december-2026/page";
import { metadata as decTa } from "@/app/tnpsc-study-materials/current-affairs/december-2026-tamil/page";

const BASE = "https://mcqpalagu.in/tnpsc-study-materials/current-affairs";

describe("October–December 2026 current affairs pages", () => {
  it.each([
    ["october-2026", octEn], ["october-2026-tamil", octTa],
    ["november-2026", novEn], ["november-2026-tamil", novTa],
    ["december-2026", decEn], ["december-2026-tamil", decTa],
  ])("%s has its own canonical URL", (slug, meta) => {
    expect(meta.alternates?.canonical).toBe(`${BASE}/${slug}`);
  });
});
