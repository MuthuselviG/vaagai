import { readFileSync, readdirSync, existsSync } from "fs";
import path from "path";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/font/google", () => ({ Noto_Serif_Tamil: () => ({ variable: "font" }) }));
vi.mock("next/image", () => ({ default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} /> }));

import { BossBattleBanner, BossBattleChallenge, BossBattleHero, BossBattleLink } from "@/components/boss/BossBattleCards";
import ScorePage from "@/app/score/page";
import { metadata as en } from "@/app/current-affairs/boss-battle/page";
import { metadata as ta } from "@/app/current-affairs/boss-battle-tamil/page";
import { istDate } from "@/lib/bossBattle";

const read = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8");

describe("Palace Battle entry points", () => {
  it.each([BossBattleHero, BossBattleBanner, BossBattleChallenge, BossBattleLink])("links to the page in the reader's language", (Card) => {
    const { unmount } = render(<Card lang="en" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/current-affairs/boss-battle");
    unmount();
    render(<Card lang="ta" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/current-affairs/boss-battle-tamil");
  });

  it("is linked from the study hub, home, current affairs and every month and unit page", () => {
    expect(read("app/page.tsx")).toContain("<BossBattleHero");
    expect(read("app/current-affairs/page.tsx")).toContain("<BossBattleBanner");
    expect(read("app/tnpsc-study-materials/page.tsx")).toContain("<BossBattleLink");
    const dir = "app/tnpsc-study-materials/current-affairs";
    for (const month of readdirSync(path.join(process.cwd(), dir)).filter((d) => d.includes("2026"))) {
      const link = `<BossBattleLink lang="${month.endsWith("-tamil") ? "ta" : "en"}" />`;
      for (const file of [`${dir}/${month}/page.tsx`, `${dir}/${month}/[unit]/page.tsx`]) {
        if (existsSync(path.join(process.cwd(), file))) expect(read(file), file).toContain(link);
      }
    }
  });

  it("gives each language its own canonical, pointing at each other", () => {
    expect(en.alternates?.canonical).toBe("https://mcqpalagu.in/current-affairs/boss-battle");
    expect(ta.alternates?.canonical).toBe("https://mcqpalagu.in/current-affairs/boss-battle-tamil");
    expect(en.alternates?.languages).toEqual(ta.alternates?.languages);
    expect(read("app/sitemap.ts")).toContain("/current-affairs/boss-battle-tamil");
  });
});

describe("Score page", () => {
  beforeEach(() => window.history.replaceState(null, "", "/score"));

  it("shows the challenge only after a daily current affairs quiz", async () => {
    localStorage.setItem("mcqpalagu_lang", "en");
    const { unmount } = render(<ScorePage />);
    expect(screen.queryByText("The Asura challenges you!")).toBeNull();
    unmount();
    window.history.replaceState(null, "", "/score?correct=8&total=10&subject=current-affairs&chapter=daily");
    render(<ScorePage />);
    expect(await screen.findByText("The Asura challenges you!")).toBeInTheDocument();
    expect(screen.getByText("8/10")).toBeInTheDocument();
  });

  it("shows a guest's battle scores with a login link that returns here", async () => {
    localStorage.setItem("mcqpalagu_lang", "en");
    localStorage.setItem("mcqpalagu_boss", JSON.stringify({ guest: 1234, pending: null, days: [{ battle_date: istDate(), score: 1240, won: true }] }));
    render(<ScorePage />);
    await waitFor(() => expect(screen.getAllByText("1,240")).toHaveLength(3));
    expect(screen.getByRole("link", { name: "Log in to be ranked" })).toHaveAttribute("href", "/login?redirect=%2Fscore");
  });
});
