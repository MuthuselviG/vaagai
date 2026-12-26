"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Noto_Serif_Tamil } from "next/font/google";
import {
  addDays, BATTLE_PATH, BATTLE_SIZE, istDate, LIVES, PLACES, scoreBattle, summarise, weekdayIndex, weekStart,
  type BattleResult, type BossQuestion, type Lang, type Marked, type MyBattles, type Scope,
} from "@/lib/bossBattle";
import {
  fetchBoard, fetchBossQuestions, isLoggedIn, keepGuestBattle, readLocal, saveBattle, savePending,
  type BattleAnswer, type Board, type PendingBattle, type SaveOutcome,
} from "@/lib/bossBattleClient";
import type { BossScene, SceneState } from "./bossScene";
import s from "./BossBattle.module.css";

const serif = Noto_Serif_Tamil({ subsets: ["tamil"], weight: ["800"], variable: "--font-boss" });

type Screen = SceneState["screen"];

const HEROES = [
  { ta: "வந்தியத்தேவன்", en: "Vandiyathevan", d: { ta: "துணிச்சலான தூதன்", en: "The bold messenger" } },
  { ta: "குந்தவை", en: "Kundavai", d: { ta: "கூர்மதி இளவரசி", en: "The sharp strategist" } },
  { ta: "அருள்மொழி", en: "Arulmozhi", d: { ta: "அமைதியான இளவரசர்", en: "The calm prince" } },
];

const TX = {
  home: { ta: "முகப்பு", en: "Home" },
  quit: { ta: "வெளியேறு", en: "Leave" },
  begin: { ta: "பயணத்தைத் தொடங்கு", en: "Begin the journey" },
  board: { ta: "தரவரிசை", en: "Leaderboard" },
  route: { ta: "வந்தியத்தேவன் பாதை", en: "Vandiyathevan's route" },
  loading: { ta: "ஏற்றப்படுகிறது…", en: "Loading…" },
  noQuestions: { ta: "கேள்விகளை ஏற்ற முடியவில்லை", en: "Couldn't load the questions" },
  retry: { ta: "மீண்டும் முயற்சி செய்", en: "Try again" },
  share: { ta: "WhatsApp-இல் பகிர்", en: "Share on WhatsApp" },
  login: { ta: "தரத்தைச் சேமிக்க உள்நுழை", en: "Log in to save your rank" },
  rank: { ta: "தரவரிசையைப் பார்", en: "See the leaderboard" },
  champs: { ta: "அரண்மனை வீரர்கள்", en: "Palace champions" },
  week: { ta: "இந்த வாரம்", en: "This week" },
  all: { ta: "மொத்தம்", en: "All time" },
  back: { ta: "அரண்மனைக்குத் திரும்பு", en: "Back to the palace" },
  rivals: { ta: "🤖 அரண்மனைப் போட்டியாளர்கள் கணினி வீரர்கள்", en: "🤖 Palace rivals are computer players" },
  noBoard: { ta: "தரவரிசையை ஏற்ற முடியவில்லை", en: "Couldn't load the leaderboard" },
  saving: { ta: "சேமிக்கப்படுகிறது…", en: "Saving…" },
  saved: { ta: "உங்கள் மதிப்பெண் சேமிக்கப்பட்டது", en: "Your score is saved" },
  already: { ta: "இன்றைய முதல் போர் மட்டுமே தரவரிசைக்கு. இது பயிற்சி.", en: "Only today's first battle is ranked. This one was practice." },
  rejected: { ta: "இந்தப் போரைச் சேமிக்க முடியவில்லை", en: "This battle couldn't be saved" },
  failed: { ta: "இன்னும் சேமிக்கவில்லை", en: "Not saved yet" },
} as const;

const MSG = [
  { ta: "பதிலளித்துத் தாக்கு!", en: "Answer to attack!" },
  { ta: "நேரடி அடி!", en: "Direct hit!" },
  { ta: "சிறப்புத் தாக்குதல்!", en: "Special attack!" },
  { ta: "அசுரன் திருப்பித் தாக்கினான்!", en: "The Asura strikes back!" },
  { ta: "அசுரன் வீழ்ந்தான்!", en: "The Asura has fallen!" },
  { ta: "மூன்று விளக்குகளும் அணைந்தன", en: "All three lamps are out" },
];

const num = (n: number) => n.toLocaleString("en-IN");

function Lamp({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 26" aria-hidden="true">
      <path d="M2 15h20q-2 9-10 9T2 15z" fill="#E9B44C" />
      {on && <path d="M12 1q6 8 0 13-6-5 0-13z" fill="#FFB23E" />}
      {on && <path d="M12 6q3 4 0 8-3-4 0-8z" fill="#FFF3C4" />}
    </svg>
  );
}

const Chevron = ({ d }: { d: string }) => (
  <svg width="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d={d} /></svg>
);

type Fight = {
  date: string;
  questions: BossQuestion[];
  index: number;
  marked: Marked[];
  answers: BattleAnswer[];
  hp: number;
  combo: number;
  fifty: boolean;
  hidden: string[];
  picked: string | null;
  message: number;
};

export default function BossBattle({ lang }: { lang: Lang }) {
  const t = (k: keyof typeof TX) => TX[k][lang];
  const other: Lang = lang === "ta" ? "en" : "ta";

  const [screen, setScreen] = useState<Screen>("court");
  const [turn, setTurn] = useState(0);
  const hero = ((turn % 3) + 3) % 3;
  // Rendered on the server too, where the day may differ: set after mount.
  const [today, setToday] = useState<string | null>(null);
  const place = today ? weekdayIndex(today) : 0;

  const [quiz, setQuiz] = useState<{ date: string; questions: BossQuestion[] } | null>(null);
  const [quizError, setQuizError] = useState(false);
  const [fight, setFight] = useState<Fight | null>(null);
  const [result, setResult] = useState<BattleResult | null>(null);
  const [battle, setBattle] = useState<PendingBattle | null>(null);
  const [saving, setSaving] = useState<SaveOutcome | "saving" | "guest" | null>(null);

  const [loggedIn, setLoggedIn] = useState(false);
  const [mine, setMine] = useState<MyBattles | null>(null);
  const [guest, setGuest] = useState<number | null>(null);
  const [scope, setScope] = useState<Scope>("week");
  const [board, setBoard] = useState<Board | null>(null);
  const [boardError, setBoardError] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const uiRef = useRef<HTMLDivElement>(null);
  const scene = useRef<BossScene | null>(null);
  const sceneState = useRef<SceneState>({ screen: "court", hero: 0, turn: 0, lost: false, place: 0 });
  const [ready, setReady] = useState(false);
  const shownAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  Object.assign(sceneState.current, { screen, hero, turn, lost: result ? !result.won : false });

  // ── Data ──
  const loadQuiz = useCallback(() => {
    setQuizError(false);
    fetchBossQuestions(lang)
      .then((q) => (q.questions.length === BATTLE_SIZE ? setQuiz(q) : setQuizError(true)))
      .catch((e) => { console.error("[boss-battle] questions failed:", e); setQuizError(true); });
  }, [lang]);

  const boardRequest = useRef(0);
  const loadBoard = useCallback((which: Scope) => {
    const request = ++boardRequest.current;
    setBoardError(false);
    setBoard(null);
    fetchBoard(which)
      .then((b) => {
        if (request !== boardRequest.current) return;
        setBoard(b);
        if (b.me) setMine(b.me);
      })
      .catch((e) => { console.error("[boss-battle] board failed:", e); if (request === boardRequest.current) setBoardError(true); });
  }, []);

  useEffect(() => {
    const date = istDate();
    setToday(date);
    sceneState.current.place = weekdayIndex(date);
    const local = readLocal();
    setGuest(local.guest);
    loadQuiz();
    (async () => {
      const user = await isLoggedIn();
      setLoggedIn(user);
      if (user) await savePending();
      else setMine(summarise(local.days, date));
      loadBoard("week");
    })();
    if (window.location.hash === "#ranks") setScreen("ranks");
  }, [loadQuiz, loadBoard]);

  // ── 3D scene: loaded only here, and the game still works without it ──
  useEffect(() => {
    let gone = false;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvasRef.current?.append(canvas);
    import("./bossScene")
      .then(({ createBossScene }) => {
        if (gone || !uiRef.current) return;
        scene.current = createBossScene(canvas, uiRef.current, sceneState.current);
        setReady(true);
      })
      .catch((e) => console.error("[boss-battle] 3D could not start:", e));
    return () => {
      gone = true;
      clearTimeout(timer.current);
      scene.current?.destroy();
      scene.current = null;
      canvas.remove();
    };
  }, []);

  useEffect(() => { scene.current?.enter(); }, [screen]);

  // ── Moving between screens, with a working phone back button ──
  const go = useCallback((next: Screen) => {
    window.history.pushState(null, "", next === "court" ? window.location.pathname : `#${next}`);
    setScreen(next);
  }, []);

  useEffect(() => {
    const onBack = () => {
      clearTimeout(timer.current);
      const h = window.location.hash.slice(1);
      setScreen(h === "map" || h === "ranks" ? h : "court");
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  // ── Battle ──
  const start = () => {
    if (!quiz) return;
    // The page may have been open since yesterday.
    if (quiz.date !== istDate()) { window.location.reload(); return; }
    clearTimeout(timer.current);
    setResult(null);
    setSaving(null);
    setFight({ ...quiz, index: 0, marked: [], answers: [], hp: 100, combo: 0, fifty: true, hidden: [], picked: null, message: 0 });
    shownAt.current = performance.now();
    go("battle");
  };

  const finish = async (f: Fight) => {
    const r = scoreBattle(f.marked);
    const played: PendingBattle = { date: f.date, lang, answers: f.answers };
    setResult(r);
    setBattle(played);
    window.history.replaceState(null, "", "#end");
    setScreen("end");
    const user = await isLoggedIn();
    setLoggedIn(user);
    if (!user) {
      keepGuestBattle(played, r.score, r.won);
      setMine(summarise(readLocal().days, f.date));
      setSaving("guest");
      return;
    }
    await save(played);
  };

  const save = async (played: PendingBattle) => {
    setSaving("saving");
    setSaving(await saveBattle(played));
    loadBoard(scope);
  };

  const answer = (choice: string) => {
    if (!fight || fight.picked !== null) return;
    const q = fight.questions[fight.index];
    const seconds = Math.round((performance.now() - shownAt.current) / 100) / 10;
    const correct = choice === q.correct_option;
    const marked = [...fight.marked, { correct, seconds }];
    const last = marked.length === BATTLE_SIZE;
    const combo = correct ? fight.combo + 1 : 0;
    const special = correct && combo % 3 === 0;
    const now = scoreBattle(marked);
    const hp = now.won ? 0 : correct ? Math.max(4, fight.hp - (special ? 20 : 10)) : fight.hp;
    const message = now.won ? 4 : correct ? (special ? 2 : 1) : now.lives ? 3 : 5;
    const next: Fight = { ...fight, marked, combo, hp, message, picked: choice, answers: [...fight.answers, { id: q.id, choice, seconds }] };
    setFight(next);
    if (correct) scene.current?.attack(special, now.won);
    else scene.current?.strike();
    timer.current = setTimeout(() => {
      if (last || now.lives === 0) { void finish(next); return; }
      setFight({ ...next, index: next.index + 1, picked: null, hidden: [], message: 0 });
      shownAt.current = performance.now();
    }, correct ? 1900 : 2700);
  };

  const spendFifty = () => {
    if (!fight || !fight.fifty || fight.picked !== null) return;
    const q = fight.questions[fight.index];
    const hidden = q.options.filter((o) => o !== q.correct_option).sort(() => Math.random() - 0.5).slice(0, 2);
    setFight({ ...fight, fifty: false, hidden });
  };

  const rememberLang = () => {
    document.cookie = `mcqpalagu_lang=${other}; path=/; max-age=31536000; SameSite=Lax`;
    localStorage.setItem("mcqpalagu_lang", other);
  };

  // ── Words that depend on state ──
  const placeName = PLACES[place][lang];
  const boss = lang === "ta" ? `${placeName} அசுரன்` : `${placeName} Asura`;
  const guestName = lang === "ta" ? `விருந்தினர் ${guest ?? ""}` : `Guest ${guest ?? ""}`;
  const loginHref = `/login?redirect=${encodeURIComponent(`${BATTLE_PATH[lang]}#ranks`)}`;
  const todayLine = mine?.today
    ? lang === "ta" ? `இன்றைய மதிப்பெண் ${num(mine.today.score)} · மீண்டும் ஆடுவது பயிற்சி` : `Today's score ${num(mine.today.score)} · playing again is practice`
    : `${today ? `${placeName} · ` : ""}${lang === "ta" ? "10 கேள்விகள் · 3 உயிர்" : "10 questions · 3 lives"}`;
  const claim = result?.won
    ? lang === "ta" ? `${placeName} போரில் வென்றேன்` : `I won the battle of ${placeName}`
    : lang === "ta" ? "இன்று அசுரன் தப்பினான்" : "The Asura escaped today";
  const shareHref = `https://wa.me/?text=${encodeURIComponent(`${claim} · ${num(result?.score ?? 0)}\nhttps://mcqpalagu.in${BATTLE_PATH[lang]}`)}`;

  const statusOf = (i: number): string => {
    if (!today) return "";
    if (i === place) return lang === "ta" ? "இன்று" : "Today";
    if (i > place) return lang === "ta" ? "பூட்டு" : "Locked";
    const date = addDays(weekStart(today), i);
    const day = mine?.days.find((d) => d.battle_date === date);
    // A new player hasn't "missed" the days before they first played.
    if (!day && !mine?.days.some((d) => d.battle_date < date)) return "";
    if (!day) return lang === "ta" ? "தவறியது" : "Missed";
    return day.won ? (lang === "ta" ? "வென்றது" : "Won") : lang === "ta" ? "தோல்வி" : "Lost";
  };

  const q = fight?.questions[fight.index];
  const myRow = board?.rows.find((r) => r.me);
  const podium = board?.rows.slice(0, 3) ?? [];
  const bot = <span role="img" aria-label={lang === "ta" ? "கணினி வீரர்" : "Computer player"}> 🤖</span>;
  const poster = screen === "battle" ? "/boss/asura.webp" : "/boss/warriors.webp";

  return (
    <div className={`${s.root} ${serif.variable}`} style={ready ? undefined : { backgroundImage: `url(${poster})` }} lang={lang}>
      <div ref={canvasRef} className={`${s.canvas} ${ready ? s.ready : ""}`} />
      <div ref={uiRef} className={s.ui}>
        <div className={s.top}>
          {screen === "battle"
            ? <button className={s.pill} onClick={() => { clearTimeout(timer.current); window.history.replaceState(null, "", window.location.pathname); setScreen("court"); }}>{t("quit")}</button>
            : <Link className={s.pill} href="/">{t("home")}</Link>}
          {/* Tamil and English questions are different rows, so no switching mid-battle. */}
          {screen !== "battle" && <Link className={s.pill} href={BATTLE_PATH[other]} hrefLang={other} onClick={rememberLang}>{other === "ta" ? "தமிழ்" : "English"}</Link>}
        </div>

        {screen === "court" && (
          <section className={s.scr}>
            <div className={s.panel} data-panel>
              <div className={s.who}>
                <button className={s.arrow} onClick={() => setTurn((n) => n - 1)} aria-label={lang === "ta" ? "முந்தைய வீரர்" : "Previous warrior"}><Chevron d="M15 5l-7 7 7 7" /></button>
                <div aria-live="polite"><h1>{HEROES[hero][lang]}</h1><p>{HEROES[hero].d[lang]}</p></div>
                <button className={s.arrow} onClick={() => setTurn((n) => n + 1)} aria-label={lang === "ta" ? "அடுத்த வீரர்" : "Next warrior"}><Chevron d="M9 5l7 7-7 7" /></button>
              </div>
              <p className={s.small}>{todayLine}</p>
              <button className={s.cta} onClick={() => go("map")}>{t("begin")}</button>
              <button className={s.link} onClick={() => go("ranks")}>{t("board")}</button>
            </div>
          </section>
        )}

        {screen === "map" && (
          <section className={`${s.scr} ${s.map} ${s.shade}`}>
            <h1 className={s.title}>{t("route")}</h1>
            <div data-pins>
              {PLACES.map((p, i) => (
                <div key={p.en} className={`${s.pin} ${i === place ? s.now : ""}`}>{p[lang]}<small>{[p.day[lang], statusOf(i)].filter(Boolean).join(" · ")}</small></div>
              ))}
            </div>
            <div className={s.panel} data-panel>
              {quizError && <p className={s.small} role="alert">{t("noQuestions")}</p>}
              {quizError
                ? <button className={s.cta} onClick={loadQuiz}>{t("retry")}</button>
                : <button className={s.cta} onClick={start} disabled={!quiz}>{quiz ? (lang === "ta" ? `நுழை: ${placeName}` : `Enter ${placeName}`) : t("loading")}</button>}
            </div>
          </section>
        )}

        {screen === "battle" && fight && q && (
          <section className={`${s.scr} ${s.battle}`}>
            <div className={s.hud}><h2>{boss}</h2><div className={s.hp}><i style={{ width: `${fight.hp}%` }} /></div></div>
            <div className={s.panel} data-panel>
              <div className={s.msg} role="status">{MSG[fight.message][lang]}</div>
              <div className={s.stats}>
                <span className={s.lives} role="img" aria-label={`${lang === "ta" ? "உயிர்கள்" : "Lives"} ${scoreBattle(fight.marked).lives}`}>
                  {Array.from({ length: LIVES }, (_, i) => <Lamp key={i} on={i < scoreBattle(fight.marked).lives} />)}
                </span>
                <span>{lang === "ta" ? "தொடர்" : "Combo"} x{fight.combo}</span>
                <span>{lang === "ta" ? "கேள்வி" : "Q"} {fight.index + 1}/{BATTLE_SIZE}</span>
                <button className={s.fifty} onClick={spendFifty} disabled={!fight.fifty || fight.picked !== null} aria-label={lang === "ta" ? "50-50: இரண்டு தவறான பதில்களை நீக்கு" : "50-50: remove two wrong answers"}>50-50</button>
              </div>
              <div className={s.leaf}><div key={q.id} className={s.question}>{q.question}</div></div>
              <div className={`${s.opts} ${q.options.every((o) => o.length < 24) ? s.two : ""}`}>
                {q.options.map((o) => {
                  const hidden = fight.hidden.includes(o);
                  const mark = fight.picked === null ? "" : o === q.correct_option ? s.ok : o === fight.picked ? s.no : "";
                  return <button key={o} className={`${s.opt} ${mark} ${hidden ? s.off : ""}`} disabled={hidden || fight.picked !== null} onClick={() => answer(o)}>{o}</button>;
                })}
              </div>
            </div>
          </section>
        )}

        {screen === "end" && result && (
          <section className={`${s.scr} ${s.end}`}>
            <div className={s.panel} data-panel>
              <h1>{result.won ? (lang === "ta" ? "வெற்றி!" : "Victory!") : lang === "ta" ? "மீண்டும் வா, வீரா" : "Rise again, warrior"}</h1>
              <div className={s.card}>
                <p style={{ fontWeight: 700 }}>{claim}</p>
                <b className={s.big}>{num(result.score)}</b>
                <div className={s.tri}>
                  <span><b>{result.correct}/{BATTLE_SIZE}</b>{lang === "ta" ? "சரி" : "Correct"}</span>
                  <span><b>x{result.bestCombo}</b>{lang === "ta" ? "சிறந்த தொடர்" : "Best combo"}</span>
                  <span><b>{Math.floor(result.seconds / 60)}:{String(result.seconds % 60).padStart(2, "0")}</b>{lang === "ta" ? "நேரம்" : "Time"}</span>
                </div>
              </div>
              <p className={s.small} role="status">
                {saving === "guest" ? `${guestName} · ${lang === "ta" ? "தரவரிசை இல்லை" : "not ranked"}` : saving ? t(saving) : ""}
              </p>
              {saving === "guest" && <Link className={s.cta} href={loginHref}>{t("login")}</Link>}
              {saving === "failed" && battle && <button className={s.cta} onClick={() => save(battle)}>{t("retry")}</button>}
              <a className={saving === "guest" || saving === "failed" ? s.link : s.cta} href={shareHref} target="_blank" rel="noopener noreferrer">{t("share")}</a>
              <button className={s.link} onClick={() => go("ranks")}>{t("rank")}</button>
            </div>
          </section>
        )}

        {screen === "ranks" && (
          <section className={`${s.scr} ${s.shade} ${s.ranks}`}>
            <h1 className={s.title}>{t("champs")}</h1>
            <div data-pods>
              {podium.map((r) => (
                <div key={r.rank} className={`${s.pin} ${r.me ? s.now : ""}`}>{r.me ? (lang === "ta" ? "நீங்கள்" : "You") : r[lang]}{r.computer && bot}<small>{num(r.score)}</small></div>
              ))}
            </div>
            <div className={s.panel} data-panel>
              <div className={s.tabs}>
                {(["week", "all"] as const).map((k) => (
                  <button key={k} aria-pressed={scope === k} onClick={() => { setScope(k); loadBoard(k); }}>{t(k)}</button>
                ))}
              </div>
              {boardError && <p className={s.small} role="alert">{t("noBoard")}</p>}
              {!board && !boardError && <p className={s.small}>{t("loading")}</p>}
              {board && (
                <div className={s.scroll} tabIndex={0} role="region" aria-label={t("board")}>
                  <ol className={s.board}>
                    {board.rows.slice(3).filter((r) => !r.me).map((r) => (
                      <li key={r.rank}><span>{r.rank}. {r[lang]}{r.computer && bot}</span><span>{num(r.score)}</span></li>
                    ))}
                  </ol>
                </div>
              )}
              {/* The player's own row stays in view, outside the scrolling list. */}
              {myRow && myRow.rank > 3 && (
                <ol className={s.board}><li className={s.me}><span>{myRow.rank}. {lang === "ta" ? "நீங்கள்" : "You"}</span><span>{num(myRow.score)}</span></li></ol>
              )}
              {!loggedIn && mine && (
                <ol className={s.board}><li className={s.me}><span>{guestName} · {lang === "ta" ? "தரவரிசை இல்லை" : "not ranked"}</span><span>{num(scope === "week" ? mine.week : mine.all)}</span></li></ol>
              )}
              <p className={s.small}>{t("rivals")}{scope === "week" ? (lang === "ta" ? " · திங்கள்தோறும் புதிது" : " · resets every Monday") : ""}</p>
              {boardError
                ? <button className={s.cta} onClick={() => loadBoard(scope)}>{t("retry")}</button>
                : !loggedIn && mine?.today && <Link className={s.cta} href={loginHref}>{t("login")}</Link>}
              <button className={boardError || (!loggedIn && mine?.today) ? s.link : s.cta} onClick={() => go("court")}>{t("back")}</button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
