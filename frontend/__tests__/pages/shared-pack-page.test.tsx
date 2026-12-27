import { readFileSync } from "fs";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchSolved, fetchPacks, cookie } = vi.hoisted(() => ({ fetchSolved: vi.fn(), fetchPacks: vi.fn(), cookie: { value: "en" } }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => cookie }) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); } }));
vi.mock("@/lib/supabase", () => ({ fetchSolvedPackQuestions: fetchSolved, fetchReadingPacks: fetchPacks }));
vi.mock("@/components/HomeLangToggle", () => ({ default: () => null }));

import Page, { generateMetadata } from "@/app/tnpsc-study-materials/[creator]/[pack]/page";
import AutoPackCards from "@/components/AutoPackCards";
import NewPackStrip from "@/components/NewPackStrip";
import { TVK_GROUP1_MATHS_PACK_ID, TVK_GROUP1_MATHS_PATH } from "@/lib/packTests";

const creator = { name: "Er Thangamuthu (TVK)", slug: "er-thangamuthu-tvk" };
const pack = (name: string, count: number, extra = {}) => ({
  id: name, name, description: null, subject: "Aptitude", exams: ["group4"], question_count: count, created_at: "2027-01-05T00:00:00Z",
  path: `/tnpsc-study-materials/${creator.slug}/${encodeURIComponent(name.toLowerCase().replace(/ /g, "-"))}`, creator, ...extra,
});
const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `q${i}`, question: `Text ${i + 1}`, options: ["a", "b", "c", "d"], correct_option: "b", explanation: "why" }));
const open = (slug: string, c = creator.slug) => ({ params: Promise.resolve({ creator: c, pack: slug }) });
const tests = () => screen.getAllByRole("link", { name: /^Start test: [^→]*$/ });

describe("Shared pack page", () => {
  beforeEach(() => { cookie.value = "en"; fetchSolved.mockReset(); fetchPacks.mockReset(); sessionStorage.clear(); });

  it("shows a new pack from its rows alone: ten at a time, one test when 50 or fewer", async () => {
    fetchPacks.mockResolvedValue([pack("Test 02", 23)]);
    fetchSolved.mockResolvedValue(rows(23));
    render(await Page(open("test-02")));
    expect(document.querySelectorAll("article")).toHaveLength(23);
    expect(screen.getAllByRole("article")).toHaveLength(10);
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    expect(tests()).toHaveLength(1);
  });

  it("splits a big pack into tests of 50 and shows no paging for ten questions", async () => {
    fetchPacks.mockResolvedValue([pack("Big", 120), pack("Small", 10)]);
    fetchSolved.mockResolvedValue(rows(120));
    const { unmount } = render(await Page(open("big")));
    expect(tests()).toHaveLength(3);
    unmount();
    fetchSolved.mockResolvedValue(rows(10));
    render(await Page(open("small")));
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("gives each pack its own title and canonical, Tamil names included", async () => {
    fetchPacks.mockResolvedValue([pack("Test 02", 23), pack("வினா", 20)]);
    const meta = await generateMetadata(open("test-02"));
    expect(meta.title).toBe("Test 02 — 23 Solved Questions | Er Thangamuthu (TVK) | TNPSC");
    expect(meta.alternates?.canonical).toBe("https://mcqpalagu.in/tnpsc-study-materials/er-thangamuthu-tvk/test-02");
    expect((await generateMetadata(open(encodeURIComponent("வினா")))).title).toContain("வினா");
  });

  it("falls back to the language a pack has", async () => {
    cookie.value = "ta";
    fetchPacks.mockResolvedValue([pack("Test 02", 23)]);
    fetchSolved.mockImplementation(async (_: string, lang: string) => (lang === "en" ? rows(23) : []));
    render(await Page(open("test-02")));
    expect(document.querySelectorAll("article")).toHaveLength(23);
  });

  it("is not found for unknown packs, wrong creators and packs with their own address", async () => {
    fetchPacks.mockResolvedValue([pack("Test 02", 23), pack("Group 1", 150, { id: TVK_GROUP1_MATHS_PACK_ID })]);
    for (const p of [open("nope"), open("test-02", "someone"), open("group-1"), open("%E0%A4")]) await expect(Page(p)).rejects.toThrow("NOT_FOUND");
  });

  it("links every new pack from the study hub and the newest from home", async () => {
    const packs = Array.from({ length: 8 }, (_, i) => pack(`Set ${i}`, 20));
    const all = [...packs, pack("Group 1", 150, { id: TVK_GROUP1_MATHS_PACK_ID, path: TVK_GROUP1_MATHS_PATH })];
    fetchPacks.mockResolvedValue(all);
    const { container, unmount } = render(<AutoPackCards packs={all} lang="en" />);
    expect([...container.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(packs.map((p) => p.path));
    expect(screen.getByText("3 more packs")).toBeInTheDocument();
    unmount();
    render((await NewPackStrip({ lang: "en" }))!);
    expect(screen.getByRole("link")).toHaveAttribute("href", packs[0].path);
    fetchPacks.mockResolvedValue([]);
    expect(await NewPackStrip({ lang: "en" })).toBeNull();
  });

  it("refreshes the sitemap without a deploy", () => {
    const sitemap = readFileSync("app/sitemap.ts", "utf8");
    expect(sitemap).toContain("fetchReadingPacks()");
    expect(sitemap).toMatch(/export const revalidate = \d+/);
  });
});
