"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { T, shadow } from "../../../../lib/tokens";
import { fetchQuestionsForLevel, fetchQuestionsForPYQ, fetchQuestionsForPack, fetchQuestionsForCADaily, fetchQuestionsForCAMonthly, supabase, type Question } from "../../../../lib/supabase";
import { questionsForTest } from "../../../../lib/packTests";
import { startSession, recordResponse, completeSession } from "../../../../lib/session";
import QuestionText from "./../../../../components/QuestionText";
import QuestionImage from "./../../../../components/QuestionImage";

export default function PracticePage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const subject = decodeURIComponent(params.subject as string);
  const chapter = decodeURIComponent(params.chapter as string);

  const isPYQ = subject === "pyq";
  const isPack = subject === "pack";
  const isCA = subject === "current-affairs";
  const packId = searchParams.get("pack_id") ?? null;
  const packCreator = searchParams.get("creator") ?? "";
  const caDate = searchParams.get("date") ?? null;
  const caMonth = searchParams.get("month") ?? null;

  const pyqYear = parseInt(searchParams.get("year") ?? "0");
  const pyqPaper = (searchParams.get("paper") ?? "tamil") as "tamil" | "general";
  const pyqGroup = chapter;

  const TAMIL_CHAPTER_NAMES: Record<string, string> = {
    "Grammar": "இலக்கணம்",
    "Literature": "இலக்கியம்",
    "Vocabulary": "சொல்லகராதி",
    "Usage": "பயன்பாடு",
    "Comprehension": "புரிதல்",
  };

  const chapterLabel = isPack
    ? (searchParams.get("label") ?? "Expert Pack")
    : isPYQ
      ? `${pyqYear} — ${pyqPaper === "tamil" ? "தமிழ்" : "பொது அறிவு"}`
      : subject === "Tamil"
        ? (TAMIL_CHAPTER_NAMES[searchParams.get("label") ?? chapter] ?? searchParams.get("label") ?? chapter)
        : (searchParams.get("label") ?? chapter);

  const level = parseInt(searchParams.get("level") ?? "1");
  const offset = parseInt(searchParams.get("offset") ?? "0");
  const limit = parseInt(searchParams.get("limit") ?? "10");

  const urlLang = searchParams.get("lang") as "en" | "ta" | null;
  const [lang, setLang] = useState<"en" | "ta">(
    isCA && urlLang ? urlLang : isPYQ && pyqPaper === "tamil" ? "ta" : subject === "Tamil" ? "ta" : "en"
  );

  useEffect(() => {
    async function loadLang() {
      if (isCA || subject === "Tamil") return;
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("users")
          .select("lang")
          .eq("id", user.id)
          .single();
        if (data?.lang === "en" || data?.lang === "ta") {
          setLang(data.lang as "en" | "ta");
          return;
        }
      }
      const saved = localStorage.getItem("mcqpalagu_lang");
      if (saved === "en" || saved === "ta") setLang(saved as "en" | "ta");
    }
    loadLang();
  }, [subject, isPYQ, isPack]);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [questionImages, setQuestionImages] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState<string | null>(null);
  const [flagSubmitted, setFlagSubmitted] = useState(false);
  const sessionIdRef = useRef<string | null>(null);
  const questionStartRef = useRef<number>(Date.now());
  const pillRowRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const reportReasons = {
    en: ["Correct answer is wrong", "Multiple answers seem correct", "Question is unclear or confusing", "Question is out of syllabus", "Translation is wrong", "Duplicate question", "Other"],
    ta: ["சரியான விடை தவறானது", "பல விடைகள் சரியாகத் தோன்றுகின்றன", "கேள்வி தெளிவற்றது", "பாடத்திட்டத்திற்கு வெளியே உள்ளது", "மொழிபெயர்ப்பு தவறானது", "நகல் கேள்வி", "மற்றவை"],
  };

  const handleFlagSubmit = async () => {
    if (!flagReason || !q) return;
    try {
      const { supabase } = await import("../../../../lib/supabase");
      await supabase.from("question_reports").insert({ question_id: q.id, report_type: flagReason });
    } catch (_) {}
    setFlagSubmitted(true);
    setTimeout(() => { setFlagOpen(false); setFlagReason(null); setFlagSubmitted(false); }, 1500);
  };

  useEffect(() => {
    setLoading(true);
    setCurrentIndex(0);
    setAnswers({});
    setSelected(null);
    setRevealed(false);
    setShowExplanation(false);
    const packLabel = searchParams.get("label") ?? "Expert Pack";
    sessionIdRef.current = startSession(
      isPack ? `pack_${packId}` : isPYQ ? `pyq_${pyqGroup}_${pyqYear}` : subject,
      isPack ? (packId ?? "pack") : isPYQ ? pyqPaper : chapter,
      level, offset, isPYQ || isPack ? 100 : limit,
      isPack ? `${packLabel}${packCreator ? ` · ${packCreator}` : ""}` : undefined
    );

    if (isCA && caDate) {
      fetchQuestionsForCADaily(caDate, lang)
        .then(qs => { setQuestions(qs); setLoading(false); })
        .catch(() => { setError("Could not load current affairs."); setLoading(false); });
    } else if (isCA && caMonth) {
      fetchQuestionsForCAMonthly(caMonth, lang, chapter !== "monthly" ? chapter : undefined)
        .then(qs => { setQuestions(qs); setLoading(false); })
        .catch(() => { setError("Could not load current affairs."); setLoading(false); });
    } else if (isPack && packId) {
      setQuestionImages({});
      fetchQuestionsForPack(packId, lang)
        .then(all => {
          const qs = questionsForTest(packId, all, { test: searchParams.get("test"), offset, limit });
          setQuestions(qs);
          setLoading(false);
          const ids = qs.map(q => q.id);
          if (ids.length === 0) return;
          supabase
            .from("questions")
            .select("id, question_image")
            .in("id", ids)
            .then(({ data }) => {
              const images: Record<string, string> = {};
              for (const row of data ?? []) {
                if (row.question_image) images[row.id] = row.question_image;
              }
              setQuestionImages(images);
            });
        })
        .catch(() => { setError("Could not load pack questions."); setLoading(false); });
    } else if (isPYQ) {
      fetchQuestionsForPYQ(pyqYear, pyqGroup, pyqPaper, lang)
        .then(qs => { setQuestions(qs); setLoading(false); })
        .catch(() => { setError("வினாக்களை ஏற்ற முடியவில்லை."); setLoading(false); });
    } else {
      fetchQuestionsForLevel(subject, chapter, lang, offset, limit)
        .then(qs => { setQuestions(qs); setLoading(false); })
        .catch(() => { setError("Could not load questions."); setLoading(false); });
    }
  }, [subject, chapter, lang, offset, limit, level, isPYQ, isPack, isCA, packId, caDate, caMonth, pyqYear, pyqGroup, pyqPaper]);

  useEffect(() => {
    questionStartRef.current = Date.now();
    const ans = answers[currentIndex];
    setSelected(ans ?? null);
    setRevealed(ans !== undefined);
    setShowExplanation(false);
  }, [currentIndex, answers]);

  const q = questions[currentIndex];
  const total = questions.length;

  const getOptions = (q: Question): string[] => {
    if (Array.isArray(q.options)) return q.options;
    const o = q.options as unknown as Record<string, string>;
    return [o.a, o.b, o.c, o.d].filter(Boolean);
  };

  const handleSelect = (optText: string) => {
    if (revealed || !q) return;
    const timeSpent = Math.round((Date.now() - questionStartRef.current) / 1000);
    const isCorrect = optText === q.correct_option;
    setSelected(optText);
    setRevealed(true);
    setAnswers(prev => ({ ...prev, [currentIndex]: optText }));
    if (sessionIdRef.current) recordResponse(sessionIdRef.current, q.id, optText, isCorrect, timeSpent);
  };

  const handleNext = () => {
    if (!revealed) return;
    if (currentIndex + 1 >= total) {
      if (sessionIdRef.current) completeSession(sessionIdRef.current);
      const correct = Object.entries(answers).filter(
        ([i, ans]) => ans === questions[parseInt(i)]?.correct_option
      ).length;
      router.push(`/score?correct=${correct}&total=${total}&subject=${encodeURIComponent(isPack ? "Expert Pack" : isPYQ ? `குரூப் 4 ${pyqYear}` : subject)}&chapter=${encodeURIComponent(chapterLabel)}&level=${level}&offset=${offset}&limit=${limit}&sid=${sessionIdRef.current}`);
    } else {
      setCurrentIndex(i => i + 1);
      setTimeout(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }, 0);
    }
  };

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: T.bg, gap: 12 }}>
      <div style={{ fontSize: 32 }}>📋</div>
      <div style={{ color: T.text, fontSize: 15, fontWeight: 700 }}>
        {isPYQ ? "வினாக்கள் ஏற்றப்படுகின்றன…" : "Loading questions…"}
      </div>
      <div style={{ color: T.textSec, fontSize: 13 }}>
        {isPYQ ? "சற்று காத்திருங்கள்" : "Please wait"}
      </div>
    </div>
  );

  if (error || questions.length === 0) return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: T.bg, padding: 24, gap: 16 }}>
      <div style={{ color: T.text, fontSize: 15, fontWeight: 600, textAlign: "center" }}>
        {error ?? "No questions found."}
      </div>
      <button onClick={() => router.back()} style={{ background: T.indigo, border: "none", borderRadius: 12, padding: "12px 24px", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
        திரும்பு
      </button>
    </div>
  );

  const options = getOptions(q);
  const labels = ["A", "B", "C", "D"];

  return (
    <div style={{ background: T.bg, height: "100dvh", display: "flex", flexDirection: "column", overflow: "hidden", maxWidth: 600, margin: "0 auto", width: "100%" }}>

      {/* Header */}
      <div style={{ background: T.surface, borderBottom: `1px solid ${T.border}`, padding: "14px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => router.back()} style={{ width: 38, height: 38, borderRadius: 11, background: T.bg, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M11 13.5L6.5 9 11 4.5" stroke={T.text} strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
          <div style={{ flex: 1, textAlign: "center", minWidth: 0 }}>
            <div style={{ color: T.text, fontSize: 13, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{chapterLabel}</div>
            <div style={{ color: T.textSec, fontSize: 11, marginTop: 1 }}>
              {isPack ? "Expert Pack" : isPYQ ? "TNPSC PYQ" : `${subject === "Tamil" ? "தமிழ்" : subject} · Level ${level}`}
            </div>
          </div>
          <div style={{ width: 38 }} />
        </div>

        <div style={{ marginTop: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ color: T.text, fontSize: 13, fontWeight: 700 }}>
              {lang === "ta" ? "வினா" : "Question"} {currentIndex + 1} <span style={{ color: T.textSec, fontWeight: 500 }}>/ {total}</span>
            </span>
            <span style={{ color: T.textTer, fontSize: 12 }}>{total - currentIndex - 1} {lang === "ta" ? "மீதம்" : "left"}</span>
          </div>
          <div style={{ height: 4, background: T.border, borderRadius: 2, overflow: "hidden" }}>
            <div style={{ width: `${((currentIndex + 1) / total) * 100}%`, height: "100%", background: `linear-gradient(90deg, ${T.indigo}, #6274CC)`, borderRadius: 2, transition: "width 0.3s" }} />
          </div>
        </div>

        <div ref={pillRowRef} style={{ display: "flex", gap: 6, marginTop: 12, overflowX: "auto", paddingBottom: 2, scrollbarWidth: "none" }}>
          {questions.map((_, i) => {
            const isCur = i === currentIndex;
            const isDone = answers[i] !== undefined;
            const isCorrect = isDone && answers[i] === questions[i]?.correct_option;
            return (
              <div key={i} onClick={() => { setCurrentIndex(i); setTimeout(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }, 0); }} style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, border: isCur ? `2px solid ${T.indigo}` : `1.5px solid ${isDone ? (isCorrect ? T.greenBorder : T.redBorder) : T.border}`, background: isDone ? (isCorrect ? T.greenBg : T.redBg) : isCur ? "transparent" : T.surface, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: isCur ? T.indigo : isDone ? (isCorrect ? T.green : T.red) : T.textTer }}>{i + 1}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scrollable content */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "14px 14px 100px", overscrollBehavior: "none", WebkitOverflowScrolling: "touch" as any }}>

        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 18, padding: "20px 18px", marginBottom: 12, boxShadow: shadow.md }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12, gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
              {isPYQ ? (
                <div style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#FFF3E0", border: "1px solid #FFD180", borderRadius: 8, padding: "3px 10px" }}>
                  <span style={{ color: "#E65100", fontSize: 10, fontWeight: 800 }}>⭐ PYQ</span>
                </div>
              ) : isPack ? (
                <div style={{ display: "inline-flex", alignItems: "center", gap: 4, background: T.indigoLight, border: `1px solid ${T.indigoMid}`, borderRadius: 8, padding: "3px 10px" }}>
                  <span style={{ color: T.indigo, fontSize: 10, fontWeight: 800 }}>🎯 EXPERT</span>
                </div>
              ) : (
                <div style={{ display: "inline-flex", alignItems: "center", gap: 5, background: T.indigoLight, borderRadius: 8, padding: "3px 10px" }}>
                  <div style={{ width: 5, height: 5, borderRadius: "50%", background: T.indigo }} />
                  <span style={{ color: T.indigo, fontSize: 10, fontWeight: 800, letterSpacing: 0.7 }}>{subject.toUpperCase()}</span>
                </div>
              )}
              {q.difficulty && (() => {
                const map = { easy: { label: "Moderate", bg: "#E8F5E9", border: "#A5D6A7", color: "#2E7D32" }, medium: { label: "Difficult", bg: "#FFF8E1", border: "#FFE082", color: "#F57F17" }, hard: { label: "Very Hard", bg: "#FDECEC", border: "#F5BFBB", color: "#C0392B" } };
                const d = map[q.difficulty];
                return d ? <div style={{ display: "inline-flex", alignItems: "center", background: d.bg, border: `1px solid ${d.border}`, borderRadius: 8, padding: "3px 10px" }}><span style={{ color: d.color, fontSize: 10, fontWeight: 800 }}>{d.label}</span></div> : null;
              })()}
            </div>
            <button onClick={() => { setFlagOpen(true); setFlagReason(null); setFlagSubmitted(false); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, background: "#FFF3E0", border: "1px solid #FFD180", borderRadius: 10, padding: "6px 10px", cursor: "pointer", flexShrink: 0 }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 2v12M3 2h8l-2 3.5L11 9H3" stroke="#E65100" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span style={{ fontSize: 9, fontWeight: 800, color: "#E65100", letterSpacing: 0.3 }}>{lang === "ta" ? "புகார்" : "Report"}</span>
            </button>
          </div>
          <QuestionText text={q.question} lang={lang} />
      <QuestionImage src={questionImages[q.id]} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {options.map((optText, i) => {
            const isCorrect = optText === q.correct_option;
            const isSelected = optText === selected;
            let st: "correct" | "wrong" | "idle" = "idle";
            if (revealed) { if (isCorrect) st = "correct"; else if (isSelected) st = "wrong"; }
            const s = { correct: { bg: T.greenBg, border: T.greenBorder, text: T.green, badgeBg: T.green }, wrong: { bg: T.redBg, border: T.redBorder, text: T.red, badgeBg: T.red }, idle: { bg: T.surface, border: T.border, text: T.text, badgeBg: T.bg } }[st];
            return (
              <button key={i} onClick={() => handleSelect(optText)} style={{ width: "100%", background: s.bg, border: `1.5px solid ${s.border}`, borderRadius: 13, padding: "13px 14px", display: "flex", alignItems: "center", gap: 12, cursor: revealed ? "default" : "pointer", textAlign: "left", minHeight: 54, boxShadow: st === "correct" ? "0 2px 12px rgba(5,122,85,0.12)" : st === "wrong" ? "0 2px 12px rgba(192,57,43,0.1)" : shadow.sm, transition: "all 0.22s ease" }}>
                <div style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, background: st !== "idle" ? s.badgeBg : T.surface, border: st === "idle" ? `1.5px solid ${T.border}` : "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {st === "correct" ? <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 6.5L5 9.5L11 3.5" stroke="white" strokeWidth="2" strokeLinecap="round" /></svg>
                    : st === "wrong" ? <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 2L10 10M10 2L2 10" stroke="white" strokeWidth="2" strokeLinecap="round" /></svg>
                    : <span style={{ fontSize: 11, fontWeight: 700, color: T.textSec }}>{labels[i]}</span>}
                </div>
                <span style={{ fontSize: 16, fontWeight: st !== "idle" ? 600 : 500, color: s.text, lineHeight: 1.5, flex: 1 }}>{optText}</span>
              </button>
            );
          })}
        </div>

        {revealed && q.explanation && (
          <div style={{ marginTop: 12, background: T.indigoLight, border: `1.5px solid ${T.indigoMid}`, borderRadius: 13, padding: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 16 }}>💡</span>
              <span style={{ fontSize: 13, fontWeight: 800, color: T.indigo }}>{lang === "ta" ? "விளக்கம்" : "EXPLANATION"}</span>
            </div>
            <p style={{ fontSize: 14, color: T.text, lineHeight: 1.6, fontWeight: 500 }}>{q.explanation}</p>
          </div>
        )}
      </div>

      {/* Next button */}
      <div style={{ padding: "12px 14px", background: T.bg, borderTop: `1px solid ${T.border}`, flexShrink: 0 }}>
        <button onClick={handleNext} disabled={!revealed} style={{ width: "100%", maxWidth: 480, margin: "0 auto", display: "flex", background: revealed ? `linear-gradient(135deg, ${T.indigo}, #5062B8)` : T.border, border: "none", borderRadius: 14, padding: "15px 20px", color: revealed ? "#fff" : T.textTer, fontSize: 15, fontWeight: 700, cursor: revealed ? "pointer" : "not-allowed", alignItems: "center", justifyContent: "center", gap: 7, boxShadow: revealed ? shadow.indigo : "none", transition: "all 0.2s ease", minHeight: 52 }}>
          {revealed
            ? (currentIndex + 1 >= total ? (lang === "ta" ? "முடிவுகளைக் காண்" : "See Results") : (lang === "ta" ? "அடுத்த வினா" : "Next Question"))
            : (lang === "ta" ? "விடையை தேர்வு செய்யுங்கள்" : "Select an answer")}
          {revealed && <svg width="17" height="17" viewBox="0 0 17 17" fill="none"><path d="M4 8.5H13M13 8.5L9 4.5M13 8.5L9 12.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" /></svg>}
        </button>
      </div>

      {/* Flag bottom sheet */}
      {flagOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 50, display: "flex", alignItems: "flex-end" }} onClick={() => setFlagOpen(false)}>
          <div style={{ background: T.surface, borderRadius: "20px 20px 0 0", width: "100%", padding: "16px 20px 40px", maxHeight: "80dvh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: T.border, margin: "0 auto 16px" }} />
            {flagSubmitted ? (
              <div style={{ textAlign: "center", padding: "24px 0" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>✅</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: T.text }}>{lang === "ta" ? "புகார் பதிவு செய்யப்பட்டது" : "Report submitted"}</div>
                <div style={{ fontSize: 13, color: T.textSec, marginTop: 4 }}>{lang === "ta" ? "நன்றி!" : "Thank you!"}</div>
              </div>
            ) : (
              <>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: T.text }}>{lang === "ta" ? "கேள்வி புகாரளி" : "Report this question"}</div>
                  <div style={{ fontSize: 12, color: T.textSec, marginTop: 2 }}>{lang === "ta" ? "காரணத்தைத் தேர்வு செய்யுங்கள்" : "Select a reason"}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 2, marginBottom: 20 }}>
                  {reportReasons[lang].map((reason, i) => (
                    <button key={i} onClick={() => setFlagReason(reason)} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 4px", background: "transparent", border: "none", borderBottom: `1px solid ${T.border}`, cursor: "pointer", textAlign: "left" }}>
                      <div style={{ width: 20, height: 20, borderRadius: "50%", border: `2px solid ${flagReason === reason ? T.indigo : T.border}`, background: flagReason === reason ? T.indigo : "transparent", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {flagReason === reason && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#fff" }} />}
                      </div>
                      <span style={{ fontSize: 14, color: T.text, fontWeight: 500 }}>{reason}</span>
                    </button>
                  ))}
                </div>
                <button onClick={handleFlagSubmit} disabled={!flagReason} style={{ width: "100%", background: flagReason ? `linear-gradient(135deg, ${T.indigo}, #5062B8)` : T.border, border: "none", borderRadius: 14, padding: "14px", color: flagReason ? "#fff" : T.textTer, fontSize: 14, fontWeight: 700, cursor: flagReason ? "pointer" : "not-allowed", marginBottom: 12 }}>
                  {lang === "ta" ? "புகாரை சமர்ப்பி" : "Submit Report"}
                </button>
                <button onClick={() => setFlagOpen(false)} style={{ width: "100%", background: "transparent", border: "none", color: T.textSec, fontSize: 14, cursor: "pointer", padding: "8px" }}>
                  {lang === "ta" ? "ரத்துசெய்" : "Cancel"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
