import { describe, expect, it } from "vitest";
import {
  BOARD_SIZE, buildBoard, istDate, pickQuestions, publicName, RIVALS, rivalTotals, scoreBattle, summarise, weekdayIndex, weekRivals, weekStart,
  type BossQuestion,
} from "@/lib/bossBattle";

const right = { correct: true, seconds: 20 };
const wrong = { correct: false, seconds: 5 };
const q = (id: string, over: Partial<BossQuestion> = {}): BossQuestion => ({
  id, question: `Question ${id}`, options: ["a", "b", "c", "d"], correct_option: "a", published_date: "2026-12-26", ...over,
});

describe("dates", () => {
  it("changes day at midnight in India, not UTC", () => {
    expect(istDate(new Date("2026-12-26T18:29:00Z"))).toBe("2026-12-26");
    expect(istDate(new Date("2026-12-26T18:30:00Z"))).toBe("2026-12-27");
  });
  it("starts the week on Monday", () => {
    expect(weekStart("2026-12-27")).toBe("2026-12-21");
    expect(weekStart("2026-12-28")).toBe("2026-12-28");
    expect(weekdayIndex("2026-12-27")).toBe(6);
  });
});

describe("pickQuestions", () => {
  it("skips rows whose answer matches no option, and rows without four options", () => {
    const rows = [q("ok"), q("bad", { correct_option: "z" }), q("three", { options: ["a", "b", "c"] }), q("text", { options: "a" as unknown as string[] })];
    expect(pickQuestions(rows, "2026-12-26").map((r) => r.id)).toEqual(["ok"]);
  });
  it("prefers today's questions, fills from earlier days, never uses future ones", () => {
    const rows = [
      ...Array.from({ length: 6 }, (_, i) => q(`t${i}`)),
      ...Array.from({ length: 9 }, (_, i) => q(`y${i}`, { published_date: "2026-12-25" })),
      q("future", { published_date: "2026-12-27" }),
    ];
    const ids = pickQuestions(rows, "2026-12-26").map((r) => r.id);
    expect(ids).toHaveLength(10);
    expect(ids.filter((i) => i.startsWith("t"))).toHaveLength(6);
    expect(ids).not.toContain("future");
  });
  it("gives every player the same order whatever order the rows arrive in", () => {
    const rows = Array.from({ length: 14 }, (_, i) => q(`r${i}`));
    expect(pickQuestions([...rows].reverse(), "2026-12-26")).toEqual(pickQuestions(rows, "2026-12-26"));
  });
});

describe("scoreBattle", () => {
  it("adds accuracy, speed and combo", () => {
    const r = scoreBattle([{ correct: true, seconds: 0 }, { correct: true, seconds: 10 }]);
    expect(r.score).toBe(160 + 145);
  });
  it("ends after three wrong answers and ignores anything later", () => {
    const r = scoreBattle([right, wrong, wrong, wrong, right, right]);
    expect(r).toMatchObject({ correct: 1, lives: 0, won: false, finished: true, score: 110 });
  });
  it("wins only after all ten", () => {
    expect(scoreBattle(Array(9).fill(right)).finished).toBe(false);
    expect(scoreBattle([...Array(8).fill(right), wrong, wrong])).toMatchObject({ won: true, correct: 8, bestCombo: 8 });
  });
  it("can't exceed the database limit", () => {
    expect(scoreBattle(Array(10).fill({ correct: true, seconds: 0 })).score).toBe(2050);
  });
});

describe("leaderboard", () => {
  it("labels every rival as a computer player and no real player as one", () => {
    const board = buildBoard([{ user_id: "u1", name: "Revathi Kumar", total: 900 }], "week", "2026-12-30", "u1");
    const rivals: string[] = RIVALS.map((r) => r.en);
    for (const row of board) expect(row.computer).toBe(rivals.includes(row.en));
    expect(board.find((r) => r.me)).toMatchObject({ en: "Revathi", computer: false });
  });
  it("shows a different ten of the thirty names each week", () => {
    const names = (d: string) => weekRivals(d).map((r) => r.en);
    expect(RIVALS).toHaveLength(30);
    expect(new Set(RIVALS.map((r) => r.en)).size).toBe(30);
    expect(new Set(names("2026-12-30")).size).toBe(10);
    expect(names("2026-12-28")).toEqual(names("2027-01-03"));
    expect(names("2027-01-04")).not.toEqual(names("2027-01-03"));
  });
  it("retires rivals as real players arrive", () => {
    const players = (n: number) => Array.from({ length: n }, (_, i) => ({ user_id: `u${i}`, name: `P${i}`, total: 10 }));
    expect(buildBoard([], "week", "2026-12-30")).toHaveLength(BOARD_SIZE);
    expect(buildBoard(players(7), "week", "2026-12-30").filter((r) => r.computer)).toHaveLength(3);
    expect(buildBoard(players(12), "week", "2026-12-30").some((r) => r.computer)).toBe(false);
  });
  it("resets rivals weekly but keeps their all-time total growing", () => {
    const total = (scope: "week" | "all", d: string) => rivalTotals(scope, d)[0].score;
    expect(total("week", "2027-01-04")).toBeLessThan(total("week", "2027-01-03"));
    expect(total("all", "2027-01-04")).toBeGreaterThan(total("all", "2027-01-03"));
  });
  it("shows only a first name, never an email", () => {
    expect(publicName("u1", "Selvi Kumar")).toBe("Selvi");
    expect(publicName("u1", "selvi@example.com")).toMatch(/^Warrior \d{4}$/);
    expect(publicName("u1", null)).toMatch(/^Warrior \d{4}$/);
  });
  it("adds up a player's days", () => {
    const days = [{ battle_date: "2026-12-20", score: 5, won: true }, { battle_date: "2026-12-21", score: 10, won: false }, { battle_date: "2026-12-26", score: 20, won: true }];
    expect(summarise(days, "2026-12-26")).toMatchObject({ week: 30, all: 35, today: { score: 20 } });
  });
});
