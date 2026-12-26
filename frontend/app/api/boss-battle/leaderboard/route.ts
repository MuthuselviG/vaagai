import { NextRequest, NextResponse } from "next/server";
import { adminClient, userIdFrom } from "@/lib/bossBattleServer";
import { BOARD_SIZE, buildBoard, istDate, summarise, weekStart, type DayScore, type PlayerTotal } from "@/lib/bossBattle";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const scope = new URL(req.url).searchParams.get("scope") === "all" ? "all" : "week";
  const today = istDate();
  const db = adminClient();
  const userId = await userIdFrom(req, db);

  const [totals, mine] = await Promise.all([
    db.rpc("boss_battle_totals", { p_from: scope === "week" ? weekStart(today) : null }),
    userId
      ? db.from("boss_battle_scores").select("battle_date, score, won").eq("user_id", userId).order("battle_date", { ascending: false })
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (totals.error || mine.error) {
    console.error("[boss-battle/leaderboard] failed:", totals.error ?? mine.error);
    return NextResponse.json({ error: "Leaderboard unavailable" }, { status: 500 });
  }

  const board = buildBoard((totals.data ?? []) as PlayerTotal[], scope, today, userId);
  console.log(`[boss-battle/leaderboard] scope=${scope} players=${totals.data?.length ?? 0}`);
  return NextResponse.json({
    scope,
    // Top seats, plus the player's own row wherever it is. No user ids leave the server.
    rows: board.filter((r) => r.rank <= BOARD_SIZE || r.me),
    me: userId ? summarise((mine.data ?? []) as DayScore[], today) : null,
  });
}
