import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ user: null as { id: string } | null, questions: [] as any[], insert: vi.fn(), rpc: vi.fn(), days: [] as any[] }));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: mocks.user } }) },
    rpc: mocks.rpc,
    from: (table: string) => {
      const chain: any = { insert: mocks.insert };
      for (const m of ["select", "in", "eq", "gte", "lte", "order"]) chain[m] = () => chain;
      chain.then = (ok: any) => ok({ data: table === "current_affairs" ? mocks.questions : mocks.days, error: null });
      return chain;
    },
  }),
}));

import { POST } from "@/app/api/boss-battle/score/route";
import { GET } from "@/app/api/boss-battle/leaderboard/route";
import { istDate } from "@/lib/bossBattle";

const id = (i: number) => `00000000-0000-4000-8000-00000000000${i}`;
const answers = (choice = "a") => Array.from({ length: 10 }, (_, i) => ({ id: id(i), choice, seconds: 0 }));
const post = (body: unknown, token: string | null = "t") =>
  POST(new NextRequest("http://x/api/boss-battle/score", { method: "POST", body: JSON.stringify(body), headers: token ? { authorization: `Bearer ${token}` } : {} }));

beforeEach(() => {
  mocks.user = { id: "user-1" };
  mocks.questions = answers().map((a) => ({ id: a.id, question: "q", options: ["a", "b", "c", "d"], correct_option: "a", published_date: istDate() }));
  mocks.insert.mockReset().mockResolvedValue({ error: null });
  mocks.rpc.mockReset().mockResolvedValue({ data: [], error: null });
  mocks.days = [];
});

describe("POST /api/boss-battle/score", () => {
  it("needs a login", async () => {
    expect((await post({ lang: "ta", date: istDate(), answers: answers() }, null)).status).toBe(401);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("works out the score itself and ignores one sent by the browser", async () => {
    const res = await post({ lang: "ta", date: istDate(), answers: answers(), score: 999999 });
    expect(await res.json()).toMatchObject({ saved: true, score: 2050 });
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: "user-1", battle_date: istDate(), score: 2050, correct_count: 10, won: true }));
  });
  it("keeps the first battle of the day", async () => {
    mocks.insert.mockResolvedValue({ error: { code: "23505" } });
    expect(await (await post({ lang: "ta", date: istDate(), answers: answers() })).json()).toEqual({ saved: false, alreadyPlayed: true });
  });
  it.each([
    ["unfinished", { answers: answers().slice(0, 4) }, 400],
    ["repeated question", { answers: Array(10).fill(answers()[0]) }, 400],
    ["negative time", { answers: answers().map((a) => ({ ...a, seconds: -5 })) }, 400],
    ["another day", { date: "2020-01-01" }, 409],
  ])("refuses: %s", async (_name, over, status) => {
    expect((await post({ lang: "ta", date: istDate(), answers: answers(), ...over })).status).toBe(status);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("refuses questions the database doesn't return for this week and language", async () => {
    mocks.questions.pop();
    expect((await post({ lang: "ta", date: istDate(), answers: answers() })).status).toBe(400);
  });
});

describe("GET /api/boss-battle/leaderboard", () => {
  const get = (scope: string, token?: string) => GET(new NextRequest(`http://x/api/boss-battle/leaderboard?scope=${scope}`, { headers: token ? { authorization: `Bearer ${token}` } : {} }));

  it("gives guests a full board of labelled rivals and no personal scores", async () => {
    const body = await (await get("week")).json();
    expect(body.rows).toHaveLength(10);
    expect(body.rows.every((r: any) => r.computer)).toBe(true);
    expect(body.me).toBeNull();
  });
  it("never sends user ids or full names", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ user_id: "secret-id", name: "Selvi Kumar", total: 9999 }], error: null });
    const text = await (await get("all")).text();
    expect(text).toContain("Selvi");
    expect(text).not.toMatch(/secret-id|Selvi Kumar/);
    expect(mocks.rpc).toHaveBeenCalledWith("boss_battle_totals", { p_from: null });
  });
  it("reports a failure instead of showing a rivals-only board", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "down" } });
    expect((await get("week")).status).toBe(500);
  });
});
