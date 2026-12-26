import { NextRequest, NextResponse } from "next/server";
import { adminClient, userIdFrom } from "@/lib/bossBattleServer";
import { addDays, BATTLE_SIZE, istDate, isUsable, scoreBattle, type BossQuestion } from "@/lib/bossBattle";

type Answer = { id: string; choice: string; seconds: number };

const UUID = /^[0-9a-f-]{36}$/i;

function parse(body: any): { lang: "en" | "ta"; date: string; answers: Answer[] } | null {
  if (!body || (body.lang !== "en" && body.lang !== "ta") || typeof body.date !== "string" || !Array.isArray(body.answers)) return null;
  const answers = body.answers as Answer[];
  if (answers.length === 0 || answers.length > BATTLE_SIZE) return null;
  const ok = answers.every((a) => a && UUID.test(a.id) && typeof a.choice === "string" && Number.isFinite(a.seconds) && a.seconds >= 0 && a.seconds < 86400);
  if (!ok || new Set(answers.map((a) => a.id)).size !== answers.length) return null;
  return { lang: body.lang, date: body.date, answers };
}

export async function POST(req: NextRequest) {
  const db = adminClient();
  const userId = await userIdFrom(req, db);
  if (!userId) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const input = parse(await req.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "Invalid battle" }, { status: 400 });

  const today = istDate();
  if (input.date !== today) return NextResponse.json({ error: "This battle is over" }, { status: 409 });

  // Mark the answers here; the browser's own score is never trusted.
  const { data, error } = await db
    .from("current_affairs")
    .select("id, question, options, correct_option, published_date")
    .in("id", input.answers.map((a) => a.id))
    .eq("lang", input.lang)
    .eq("status", "approved")
    .gte("published_date", addDays(today, -7))
    .lte("published_date", today);
  if (error) {
    console.error("[boss-battle/score] question fetch failed:", error);
    return NextResponse.json({ error: "Could not check answers" }, { status: 500 });
  }

  const byId = new Map((data as BossQuestion[]).filter(isUsable).map((q) => [q.id, q]));
  if (byId.size !== input.answers.length) return NextResponse.json({ error: "Invalid battle" }, { status: 400 });

  const result = scoreBattle(input.answers.map((a) => ({ correct: byId.get(a.id)!.correct_option === a.choice, seconds: a.seconds })));
  if (!result.finished) return NextResponse.json({ error: "Battle not finished" }, { status: 400 });

  // First finished battle of the day counts; the primary key refuses a second.
  const { error: insertError } = await db.from("boss_battle_scores").insert({
    user_id: userId,
    battle_date: today,
    score: result.score,
    correct_count: result.correct,
    best_combo: result.bestCombo,
    seconds: result.seconds,
    won: result.won,
    lang: input.lang,
  });
  if (insertError?.code === "23505") {
    console.log("[boss-battle/score] already played today");
    return NextResponse.json({ saved: false, alreadyPlayed: true });
  }
  if (insertError) {
    console.error("[boss-battle/score] save failed:", insertError);
    return NextResponse.json({ error: "Could not save score" }, { status: 500 });
  }
  console.log(`[boss-battle/score] saved date=${today} score=${result.score} won=${result.won}`);
  return NextResponse.json({ saved: true, alreadyPlayed: false, score: result.score });
}
