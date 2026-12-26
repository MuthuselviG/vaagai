// Rules for the Daily Boss Battle. Pure functions only: shared by the game,
// the API routes and the tests, so the score a player sees is the score saved.

export type Lang = "en" | "ta";

export const BATTLE_SIZE = 10;
export const LIVES = 3;
export const BATTLE_PATH = { en: "/current-affairs/boss-battle", ta: "/current-affairs/boss-battle-tamil" } as const;

// Computer rivals' all-time totals start counting from this Monday.
export const RIVALS_SINCE = "2026-12-28";

// ─── DATES (the battle day is an Indian calendar day) ────

export function istDate(now: Date = new Date()): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday = 0 … Sunday = 6 */
export function weekdayIndex(iso: string): number {
  return (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;
}

export function weekStart(iso: string): string {
  return addDays(iso, -weekdayIndex(iso));
}

// ─── PLACES (one a day, Monday to Sunday) ────────────────

export const PLACES = [
  { ta: "வீராணம் ஏரி", en: "Veeranam Lake", day: { ta: "திங்கள்", en: "Mon" } },
  { ta: "கடம்பூர் மாளிகை", en: "Kadambur Palace", day: { ta: "செவ்வாய்", en: "Tue" } },
  { ta: "குடந்தை", en: "Kudanthai", day: { ta: "புதன்", en: "Wed" } },
  { ta: "பழையாறை", en: "Pazhaiyarai", day: { ta: "வியாழன்", en: "Thu" } },
  { ta: "தஞ்சாவூர்", en: "Thanjavur", day: { ta: "வெள்ளி", en: "Fri" } },
  { ta: "கோடிக்கரை", en: "Kodikkarai", day: { ta: "சனி", en: "Sat" } },
  { ta: "இலங்கை", en: "Ilankai", day: { ta: "ஞாயிறு", en: "Sun" } },
] as const;

// ─── QUESTIONS ───────────────────────────────────────────

export type BossQuestion = {
  id: string;
  question: string;
  options: string[];
  correct_option: string;
  published_date: string;
};

export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

/** Four options, one of which is the stored answer. Some generated rows fail this. */
export function isUsable(q: BossQuestion): boolean {
  return Array.isArray(q.options) && q.options.length === 4 && q.options.includes(q.correct_option);
}

/**
 * The day's ten: newest day first, shortest questions first (long
 * assertion/match questions don't fit the battle screen), then shuffled the
 * same way for every player.
 */
export function pickQuestions(rows: BossQuestion[], date: string): BossQuestion[] {
  const size = (q: BossQuestion) => q.question.length + q.options.join("").length;
  return rows
    .filter((q) => q.published_date <= date && isUsable(q))
    .sort((a, b) => b.published_date.localeCompare(a.published_date) || size(a) - size(b) || a.id.localeCompare(b.id))
    .slice(0, BATTLE_SIZE)
    .sort((a, b) => hash(date + a.id) - hash(date + b.id));
}

// ─── SCORING ─────────────────────────────────────────────

/** 100 for a right answer, up to 50 for speed, 10 for each answer in the current combo. */
export function pointsFor(seconds: number, combo: number): number {
  const speed = Math.max(0, Math.round(50 - Math.max(0, seconds) * 2.5));
  return 100 + speed + combo * 10;
}

export type Marked = { correct: boolean; seconds: number };
export type BattleResult = { score: number; correct: number; bestCombo: number; lives: number; seconds: number; finished: boolean; won: boolean };

export function scoreBattle(marked: Marked[]): BattleResult {
  const r = { score: 0, correct: 0, bestCombo: 0, lives: LIVES, seconds: 0 };
  let combo = 0;
  let played = 0;
  for (const m of marked.slice(0, BATTLE_SIZE)) {
    if (r.lives === 0) break;
    played++;
    r.seconds += Math.max(0, m.seconds);
    if (m.correct) {
      combo++;
      r.correct++;
      r.bestCombo = Math.max(r.bestCombo, combo);
      r.score += pointsFor(m.seconds, combo);
    } else {
      combo = 0;
      r.lives--;
    }
  }
  const won = r.lives > 0 && played === BATTLE_SIZE;
  return { ...r, seconds: Math.round(r.seconds), won, finished: won || r.lives === 0 };
}

// ─── LEADERBOARD ─────────────────────────────────────────

// Computer players from the palace. They are always labelled as computer
// players on screen: never remove `computer: true` from these rows.
export const RIVALS = [
  { ta: "நந்தினி", en: "Nandini", skill: 1290 },
  { ta: "ஆதித்த கரிகாலன்", en: "Aditha Karikalan", skill: 1210 },
  { ta: "ஆழ்வார்க்கடியான்", en: "Azhwarkadiyan", skill: 1120 },
  { ta: "பெரிய பழுவேட்டரையர்", en: "Periya Pazhuvettaraiyar", skill: 1030 },
  { ta: "பூங்குழலி", en: "Poonguzhali", skill: 940 },
  { ta: "பார்த்திபேந்திரன்", en: "Parthibendran", skill: 850 },
  { ta: "வானதி", en: "Vanathi", skill: 760 },
  { ta: "கந்தமாறன்", en: "Kandamaran", skill: 670 },
  { ta: "சேந்தன் அமுதன்", en: "Senthan Amudhan", skill: 580 },
  { ta: "ரவிதாசன்", en: "Ravidasan", skill: 490 },
] as const;

export const BOARD_SIZE = 10;

export type Scope = "week" | "all";
export type BoardRow = { rank: number; ta: string; en: string; score: number; computer: boolean; me: boolean };
export type PlayerTotal = { user_id: string; name: string | null; total: number };

/** The same score for everyone, without storing anything. */
export function rivalDayScore(rival: { en: string; skill: number }, date: string): number {
  return rival.skill + (hash(rival.en + date) % 241) - 120;
}

export function rivalTotals(scope: Scope, today: string) {
  const monday = weekStart(today);
  const from = scope === "week" || RIVALS_SINCE > monday ? monday : RIVALS_SINCE;
  return RIVALS.map((r) => {
    let score = 0;
    for (let d = from; d <= today; d = addDays(d, 1)) score += rivalDayScore(r, d);
    return { ta: r.ta, en: r.en, score };
  });
}

/** Only the first name is ever public. */
export function publicName(userId: string, name: string | null): string {
  const first = (name ?? "").trim().split(/\s+/)[0];
  return first && !first.includes("@") ? first.slice(0, 18) : `Warrior ${(hash(userId) % 9000) + 1000}`;
}

/** Rivals only fill the seats real players haven't taken yet. */
export function buildBoard(players: PlayerTotal[], scope: Scope, today: string, meId?: string | null): BoardRow[] {
  const seats = Math.max(0, BOARD_SIZE - players.length);
  const rivals = rivalTotals(scope, today)
    .slice(0, seats)
    .map((r) => ({ ...r, computer: true, me: false }));
  const real = players.map((p) => {
    const name = publicName(p.user_id, p.name);
    return { ta: name, en: name, score: Number(p.total), computer: false, me: p.user_id === meId };
  });
  return [...real, ...rivals].sort((a, b) => b.score - a.score || Number(a.computer) - Number(b.computer)).map((r, i) => ({ rank: i + 1, ...r }));
}

export type DayScore = { battle_date: string; score: number; won: boolean };
export type MyBattles = { today: DayScore | null; week: number; all: number; days: DayScore[] };

export function summarise(days: DayScore[], today: string): MyBattles {
  const monday = weekStart(today);
  const sum = (list: DayScore[]) => list.reduce((a, d) => a + d.score, 0);
  const sorted = [...days].sort((a, b) => b.battle_date.localeCompare(a.battle_date));
  return {
    today: sorted.find((d) => d.battle_date === today) ?? null,
    week: sum(sorted.filter((d) => d.battle_date >= monday)),
    all: sum(sorted),
    days: sorted,
  };
}
