import { readFileSync } from "fs";
import path from "path";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchSolved, fetchPacks, cookie } = vi.hoisted(() => ({ fetchSolved: vi.fn(), fetchPacks: vi.fn(), cookie: { value: "en" } }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => cookie }) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  notFound: () => { throw new Error("NOT_FOUND"); },
}));
vi.mock("@/lib/supabase", () => ({ fetchSolvedPackQuestions: fetchSolved, fetchReadingPacks: fetchPacks }));
vi.mock("@/components/HomeLangToggle", () => ({ default: () => null }));
vi.mock("@/components/WhatsAppShareButton", () => ({ default: () => null }));

import Page, { metadata } from "@/app/tnpsc-study-materials/er-thangamuthu/tvk-maths/group-1-maths-pyq/page";
import PackDetailClient from "@/app/experts/[slug]/[packId]/PackDetailClient";
import { pageNumbers } from "@/components/QuestionPager";
import NewPackStrip from "@/components/NewPackStrip";
import { TVK_GROUP1_MATHS_PACK_ID, TVK_GROUP1_MATHS_PATH } from "@/lib/packTests";

const read = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8");
const rows = Array.from({ length: 150 }, (_, i) => ({
  id: `q-${i}`, question: `Question text ${i + 1}`, options: ["w", "x", "y", "z"], correct_option: "y", explanation: `Because ${i + 1}`,
}));

describe("Group 1 maths reading page", () => {
  beforeEach(() => { cookie.value = "en"; fetchSolved.mockReset(); });

  it("shows every question with its answer and links to the three tests", async () => {
    fetchSolved.mockResolvedValue(rows);
    render(await Page());
    // All 150 stay in the HTML for search engines; ten are visible.
    expect(document.querySelectorAll("article")).toHaveLength(150);
    expect(screen.getAllByRole("article")).toHaveLength(10);
    expect(screen.getByText("Because 150")).toBeInTheDocument();
    expect(screen.getAllByText("✅ Answer · C")).toHaveLength(150);
    const offsets = screen.getAllByRole("link", { name: /^Start test: Test \d$/ }).map((a) => new URL(a.getAttribute("href")!, "https://x.in").searchParams.get("offset"));
    expect(offsets).toEqual(["0", "50", "100"]);
  });

  it("loads the reader's language and is not found while nothing is approved", async () => {
    cookie.value = "ta";
    fetchSolved.mockResolvedValue([]);
    await expect(Page()).rejects.toThrow("NOT_FOUND");
    expect(fetchSolved).toHaveBeenCalledWith(TVK_GROUP1_MATHS_PACK_ID, "ta");
  });

  it("is linked from home, the study hub and the sitemap, with its own canonical", async () => {
    fetchPacks.mockResolvedValue([{ name: "Group 1 Maths PYQ", question_count: 150, path: TVK_GROUP1_MATHS_PATH }]);
    render(await NewPackStrip({ lang: "en" }));
    expect(screen.getByRole("link")).toHaveAttribute("href", TVK_GROUP1_MATHS_PATH);
    expect(read("app/page.tsx")).toContain("<NewPackStrip");
    expect(read("app/tnpsc-study-materials/page.tsx")).toContain("href={TVK_GROUP1_MATHS_PATH}");
    expect(read("app/sitemap.ts")).toContain(TVK_GROUP1_MATHS_PATH);
    expect(metadata.alternates?.canonical).toBe(`https://mcqpalagu.in${TVK_GROUP1_MATHS_PATH}`);
  });
});

describe("Paging through the questions", () => {
  const visible = () => screen.getAllByRole("article").map((a) => a.id);
  beforeEach(() => {
    cookie.value = "en";
    fetchSolved.mockReset().mockResolvedValue(rows);
    sessionStorage.clear();
    window.history.replaceState(null, "", TVK_GROUP1_MATHS_PATH);
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("moves with Next, Previous and the page numbers without changing the link", async () => {
    render(await Page());
    expect(screen.getByRole("button", { name: /Previous/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    expect(visible()[0]).toBe("q11");
    fireEvent.click(screen.getByRole("button", { name: "Page 15" }));
    expect(visible()).toEqual(rows.slice(140).map((_, i) => `q${141 + i}`));
    expect(screen.getByRole("button", { name: /Next/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Previous/ }));
    expect(visible()[0]).toBe("q131");
    expect(window.location.pathname + window.location.hash).toBe(TVK_GROUP1_MATHS_PATH);
  });

  it("opens the right page from a question link, and reopens the last page after a test", async () => {
    window.history.replaceState(null, "", "#q51");
    const { unmount } = render(await Page());
    expect(visible()[0]).toBe("q51");
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    unmount();
    render(await Page());
    expect(visible()[0]).toBe("q61");
  });

  it("offers the test at the end of its 50 questions", async () => {
    render(await Page());
    const endLinks = () => screen.queryAllByRole("link", { name: /^Start test: Test \d →$/ });
    expect(endLinks()).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Page 5" }));
    expect(endLinks().map((a) => a.textContent)).toEqual(["Start test: Test 1 →"]);
  });

  it("keeps the page numbers short", () => {
    expect(pageNumbers(1, 15)).toEqual([1, 2, 3, 4, 5, null, 15]);
    expect(pageNumbers(8, 15)).toEqual([1, null, 7, 8, 9, null, 15]);
    expect(pageNumbers(15, 15)).toEqual([1, null, 11, 12, 13, 14, 15]);
    expect(pageNumbers(2, 3)).toEqual([1, 2, 3]);
  });
});

describe("Pack page", () => {
  const pack = {
    id: TVK_GROUP1_MATHS_PACK_ID, name: "Group 1 Maths PYQ", description: null, subject: "Aptitude", exams: ["group1"], question_count: 150, is_free: true, created_at: "2026-12-27T10:45:14Z", reading_path: TVK_GROUP1_MATHS_PATH,
    creator: { id: "c", name: "Er Thangamuthu (TVK)", slug: "er-thangamuthu-tvk", type: "individual", verified: true, accent_color: "indigo" },
  };

  it("offers three tests and the solutions for this pack", () => {
    render(<PackDetailClient pack={pack} />);
    expect(screen.getAllByText(/^Start Test \d$/)).toHaveLength(3);
    expect(screen.getByText(/Read all solutions/)).toHaveAttribute("href", TVK_GROUP1_MATHS_PATH);
    expect(screen.queryByText("Start Pack →")).toBeNull();
    expect(screen.getByText("Group 1")).toBeInTheDocument();
  });

  it("keeps the single start button for other packs", () => {
    render(<PackDetailClient pack={{ ...pack, id: "other", question_count: 90, created_at: "2026-06-20T00:00:00Z", reading_path: null }} />);
    expect(screen.getByText("Start Pack →")).toBeInTheDocument();
    expect(screen.queryByText(/Start Test/)).toBeNull();
  });
});
