import { supabase } from "./supabase";
import { addDays, hash, istDate, pickQuestions, type BoardRow, type BossQuestion, type DayScore, type Lang, type MyBattles, type Scope } from "./bossBattle";

const KEY = "mcqpalagu_boss";

export type BattleAnswer = { id: string; choice: string; seconds: number };
export type PendingBattle = { date: string; lang: Lang; answers: BattleAnswer[] };
type Local = { guest: number; days: DayScore[]; pending: PendingBattle | null };

// ─── THIS BROWSER (guests, and scores waiting to be saved) ───

export function readLocal(): Local {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved?.guest) return { guest: saved.guest, days: saved.days ?? [], pending: saved.pending ?? null };
  } catch {}
  const fresh: Local = { guest: (hash(`${Date.now()}${Math.random()}`) % 9000) + 1000, days: [], pending: null };
  writeLocal(fresh);
  return fresh;
}

function writeLocal(local: Local) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...local, days: local.days.slice(0, 60) }));
  } catch {}
}

/** A guest's first battle of the day is kept so logging in can save it. */
export function keepGuestBattle(battle: PendingBattle, score: number, won: boolean) {
  const local = readLocal();
  if (local.days.some((d) => d.battle_date === battle.date)) return;
  writeLocal({ ...local, days: [{ battle_date: battle.date, score, won }, ...local.days], pending: battle });
}

// ─── SERVER ──────────────────────────────────────────────

async function authHeader(): Promise<Record<string, string> | null> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : null;
}

export async function isLoggedIn(): Promise<boolean> {
  return (await authHeader()) !== null;
}

export async function fetchBossQuestions(lang: Lang): Promise<{ date: string; questions: BossQuestion[] }> {
  const date = istDate();
  const { data, error } = await supabase
    .from("current_affairs")
    .select("id, question, options, correct_option, published_date")
    .eq("lang", lang)
    .eq("status", "approved")
    .gte("published_date", addDays(date, -6))
    .lte("published_date", date);
  if (error) throw error;
  return { date, questions: pickQuestions((data ?? []) as BossQuestion[], date) };
}

export type SaveOutcome = "saved" | "already" | "rejected" | "failed";

export async function saveBattle(battle: PendingBattle): Promise<SaveOutcome> {
  let outcome: SaveOutcome = "failed";
  try {
    const auth = await authHeader();
    if (!auth) return "failed";
    const res = await fetch("/api/boss-battle/score", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...auth },
      body: JSON.stringify(battle),
    });
    if (res.ok) outcome = (await res.json()).alreadyPlayed ? "already" : "saved";
    else if (res.status === 400 || res.status === 409) outcome = "rejected";
  } catch {}
  const local = readLocal();
  if (outcome === "failed") {
    // Keep the day's first battle for the next visit; never replace it with a replay.
    if (local.pending?.date !== battle.date) writeLocal({ ...local, pending: battle });
  } else if (local.pending?.date === battle.date) {
    writeLocal({ ...local, pending: null, days: local.days.filter((d) => d.battle_date !== battle.date) });
  }
  return outcome;
}

/** Saves a battle played before logging in (or while offline), if it's still today's. */
export async function savePending(): Promise<SaveOutcome | null> {
  const { pending, ...rest } = readLocal();
  if (!pending) return null;
  if (pending.date !== istDate()) {
    writeLocal({ ...rest, pending: null });
    return null;
  }
  if (!(await isLoggedIn())) return null;
  return saveBattle(pending);
}

export type Board = { rows: BoardRow[]; me: MyBattles | null };

export async function fetchBoard(scope: Scope): Promise<Board> {
  const res = await fetch(`/api/boss-battle/leaderboard?scope=${scope}`, { headers: (await authHeader()) ?? {}, cache: "no-store" });
  if (!res.ok) throw new Error(`leaderboard ${res.status}`);
  return res.json();
}
