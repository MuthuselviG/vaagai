"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BATTLE_PATH, istDate, summarise, type Lang, type MyBattles } from "@/lib/bossBattle";
import { fetchBoard, isLoggedIn, readLocal, savePending } from "@/lib/bossBattleClient";

const COPY = {
  en: { title: "Palace Battle", today: "Today", week: "This week", all: "All time", recent: "Recent days", play: "Play today's battle", board: "See the leaderboard", guest: "Saved in this browser only.", login: "Log in to be ranked", error: "Couldn't load your battle scores." },
  ta: { title: "அரண்மனைப் போர்", today: "இன்று", week: "இந்த வாரம்", all: "மொத்தம்", recent: "சமீபத்திய நாட்கள்", play: "இன்றைய போரை ஆடு", board: "தரவரிசையைப் பார்", guest: "இந்த உலாவியில் மட்டுமே சேமிக்கப்பட்டது.", login: "தரவரிசைக்கு உள்நுழை", error: "உங்கள் போர் மதிப்பெண்களை ஏற்ற முடியவில்லை." },
};

export default function BossBattleScoreCard({ lang }: { lang: Lang }) {
  const [mine, setMine] = useState<MyBattles | null>(null);
  const [state, setState] = useState<"loading" | "user" | "guest" | "error">("loading");
  const c = COPY[lang];

  useEffect(() => {
    let gone = false;
    (async () => {
      if (!(await isLoggedIn())) {
        if (gone) return;
        setMine(summarise(readLocal().days, istDate()));
        setState("guest");
        return;
      }
      await savePending();
      const { me } = await fetchBoard("week");
      if (gone) return;
      setMine(me);
      setState("user");
    })().catch((e) => { console.error("[boss-battle] score card failed:", e); if (!gone) setState("error"); });
    return () => { gone = true; };
  }, []);

  if (state === "loading") return null;
  const n = (v: number) => v.toLocaleString("en-IN");
  const href = BATTLE_PATH[lang];

  return (
    <section style={{ background: "#fff", borderRadius: 18, border: "2px solid #E0E2ED", padding: 16, flexShrink: 0 }}>
      <h2 style={{ fontSize: 15, fontWeight: 800, color: "#0A0A14", margin: "0 0 12px" }}>{c.title}</h2>
      {state === "error" ? <p role="alert" style={{ fontSize: 13, color: "#555", margin: 0 }}>{c.error}</p> : mine && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            {[[c.today, mine.today ? n(mine.today.score) : "–"], [c.week, n(mine.week)], [c.all, n(mine.all)]].map(([label, value]) => (
              <div key={label} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#7A1A1F" }}>{value}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#555" }}>{label}</div>
              </div>
            ))}
          </div>
          {mine.days.length > 1 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#444", marginBottom: 4 }}>{c.recent}</div>
              {mine.days.slice(0, 7).map((d) => (
                <div key={d.battle_date} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "5px 0", color: "#333" }}>
                  <span>{new Date(`${d.battle_date}T00:00:00Z`).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}</span>
                  <b>{n(d.score)}</b>
                </div>
              ))}
            </div>
          )}
          {state === "guest" && mine.all > 0 && (
            <p style={{ fontSize: 13, color: "#555", margin: "12px 0 0" }}>
              {c.guest} <Link href={`/login?redirect=${encodeURIComponent("/score")}`} style={{ color: "#3D3B8E", fontWeight: 700 }}>{c.login}</Link>
            </p>
          )}
        </>
      )}
      <Link href={mine?.today ? `${href}#ranks` : href} style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 44, marginTop: 14, borderRadius: 12, background: "#3B0F14", color: "#E9B949", fontSize: 14, fontWeight: 700, textDecoration: "none" }}>
        {mine?.today ? c.board : c.play}
      </Link>
    </section>
  );
}
