import { render } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "en" }) }) }));
vi.mock("@/lib/supabase", () => ({
  fetchCAAvailableMonths: async () => ["december-2026", "november-2026", "october-2026"],
  fetchReadingPacks: async () => [],
}));
vi.mock("../../components/HomeLangToggle", () => ({ default: () => null }));
vi.mock("../../components/WhatsAppShareButton", () => ({ default: () => null }));
vi.mock("../../components/boss/BossBattleCards", () => ({ BossBattleLink: () => null }));
vi.mock("@/components/AutoPackCards", () => ({ default: () => null }));

import StudyMaterialsPage from "../../app/tnpsc-study-materials/page";

describe("study hub month cards", () => {
  it("keeps the newest month open and collapses the older ones, links still in the page", async () => {
    const { container } = render(await StudyMaterialsPage());
    const collapsed = [...container.querySelectorAll("details")];
    expect(collapsed.map((d) => d.querySelector("summary")?.textContent)).toEqual([
      "November 2026▾",
      "October 2026▾",
    ]);
    expect(collapsed.every((d) => !d.open)).toBe(true);
    const newest = container.querySelector('a[href="/tnpsc-study-materials/current-affairs/december-2026"]');
    expect(newest).toBeInTheDocument();
    expect(newest?.closest("details")).toBeNull();
    expect(container.querySelector('a[href="/tnpsc-study-materials/current-affairs/october-2026"]')).toBeInTheDocument();
  });
});
