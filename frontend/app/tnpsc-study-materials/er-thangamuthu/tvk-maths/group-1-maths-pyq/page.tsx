import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { T, shadow } from "@/lib/tokens";
import HomeLangToggle from "@/components/HomeLangToggle";
import WhatsAppShareButton from "@/components/WhatsAppShareButton";
import SolvedQuestionCard, { SolvedQuestionStyles } from "@/components/SolvedQuestionCard";
import QuestionPager from "@/components/QuestionPager";
import { fetchSolvedPackQuestions } from "@/lib/supabase";
import { TVK_GROUP1_MATHS_PACK_ID, TVK_GROUP1_MATHS_PATH, getPackTests, packPracticeHref } from "@/lib/packTests";

const PAGE_SIZE = 10;
const PAGE_URL = `https://mcqpalagu.in${TVK_GROUP1_MATHS_PATH}`;
const PACK = { id: TVK_GROUP1_MATHS_PACK_ID, name: "Group 1 Maths PYQ", creatorName: "Er Thangamuthu (TVK)" };

export const metadata: Metadata = {
  title: "TNPSC Group 1 Maths PYQ — 150 Solved Questions | Er. Thangamuthu (TVK)",
  description:
    "TNPSC Group 1 maths previous year questions from Er. Thangamuthu (TVK), solved in Tamil & English: percentage, interest, HCF & LCM, mensuration, time & work, reasoning. Read free or take 3 tests of 50.",
  alternates: { canonical: PAGE_URL },
};

const COPY = {
  en: {
    eyebrow: "TVK Maths · Group 1 PYQ",
    title: "TNPSC Group 1 Maths PYQ — Questions with Solutions",
    credit: <>By <b style={{ color: "#FFD24D" }}>Er. Thangamuthu (TVK)</b> · TNPSC Group 1 / 2 / 4</>,
    questions: (n: number) => `${n} questions`,
    tests: (n: number) => `${n} tests`,
    testsHeading: "Take it as a test",
    test: (n: number) => `Test ${n}`,
    range: (a: number, b: number) => `Questions ${a}–${b}`,
    start: "Start test",
    read: "Read solutions",
    introHeading: "About this set",
    introBody:
      "Group 1 maths previous year questions covering percentage, simple and compound interest, HCF and LCM, ratio, time and work, mensuration, statistics, probability and reasoning. Every question has the correct answer and a short worked solution. The maths also suits Group 2 and Group 4 preparation.",
    relatedHeading: "Keep practising",
    related: [
      { href: "/tnpsc-study-materials/er-thangamuthu/tvk-maths/test-01", icon: "🧮", title: "TVK Maths Test 01", sub: "50 more solved questions" },
      { href: "/subjects", icon: "📋", title: "TNPSC Group 4 PYQ Practice", sub: "Previous Year Question Papers" },
      { href: "/tnpsc-study-materials", icon: "📚", title: "TNPSC Study Materials hub", sub: "Notes, current affairs & more" },
    ],
  },
  ta: {
    eyebrow: "TVK Maths · குரூப் 1 PYQ",
    title: "TNPSC குரூப் 1 கணிதம் PYQ — வினாக்கள் & விளக்கங்கள்",
    credit: <>வழங்குபவர்: <b style={{ color: "#FFD24D" }}>Er. தங்கமுத்து (TVK)</b> · TNPSC குரூப் 1 / 2 / 4</>,
    questions: (n: number) => `${n} வினாக்கள்`,
    tests: (n: number) => `${n} தேர்வுகள்`,
    testsHeading: "தேர்வாக எழுதுங்கள்",
    test: (n: number) => `தேர்வு ${n}`,
    range: (a: number, b: number) => `வினா ${a}–${b}`,
    start: "தேர்வைத் தொடங்கு",
    read: "விளக்கங்களைப் படி",
    introHeading: "இந்த தொகுப்பு பற்றி",
    introBody:
      "சதவீதம், தனிவட்டி, கூட்டுவட்டி, மீ.பொ.வ, மீ.பொ.ம, விகிதம், நேரமும் வேலையும், அளவியல், புள்ளியியல், நிகழ்தகவு மற்றும் காரணவியல் தலைப்புகளில் குரூப் 1 முந்தைய ஆண்டு கணித வினாக்கள். ஒவ்வொரு வினாவுக்கும் சரியான விடையும் சுருக்கமான விளக்கமும் உள்ளன. குரூப் 2, குரூப் 4 தயாரிப்புக்கும் இது உதவும்.",
    relatedHeading: "தொடர்ந்து பயிற்சி செய்யுங்கள்",
    related: [
      { href: "/tnpsc-study-materials/er-thangamuthu/tvk-maths/test-01", icon: "🧮", title: "TVK Maths Test 01", sub: "மேலும் 50 வினாக்கள் விளக்கங்களுடன்" },
      { href: "/subjects", icon: "📋", title: "TNPSC குரூப் 4 PYQ பயிற்சி", sub: "முந்தைய ஆண்டு வினாத்தாள்கள்" },
      { href: "/tnpsc-study-materials", icon: "📚", title: "TNPSC படிப்பு பொருட்கள்", sub: "குறிப்புகள், நடப்பு நிகழ்வுகள் மற்றும் பல" },
    ],
  },
};

const card = { background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16 } as const;
const chip = { background: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.22)", padding: "6px 12px", borderRadius: 10, fontSize: 13, fontWeight: 600 } as const;

export default async function TVKGroup1MathsPage() {
  const cookieStore = await cookies();
  const lang = (cookieStore.get("mcqpalagu_lang")?.value === "en" ? "en" : "ta") as "en" | "ta";
  const c = COPY[lang];
  const isTa = lang === "ta";

  const questions = await fetchSolvedPackQuestions(TVK_GROUP1_MATHS_PACK_ID, lang);
  console.log("[tvk-group1-maths] lang:", lang, "questions:", questions.length);
  if (questions.length === 0) notFound();
  const tests = getPackTests(TVK_GROUP1_MATHS_PACK_ID, questions.length);

  // Ten questions at a time; the last page of each test ends with its start button.
  const pages = Array.from({ length: Math.ceil(questions.length / PAGE_SIZE) }, (_, i) => {
    const from = i * PAGE_SIZE + 1;
    const to = Math.min(from + PAGE_SIZE - 1, questions.length);
    const test = tests.find((t) => from >= t.from && from <= t.to);
    return (
      <section key={from}>
        <h2 style={{ fontFamily: "serif", fontSize: isTa ? 19 : 18, fontWeight: 700, color: T.indigoDark, margin: "0 4px 14px" }}>
          {test ? `${c.test(test.number)} · ` : ""}{c.range(from, to)}
        </h2>
        {questions.slice(from - 1, to).map((q, n) => (
          <SolvedQuestionCard key={q.id} q={q} num={from + n} lang={lang} />
        ))}
        {test?.to === to && (
          <Link href={packPracticeHref(PACK, test)} style={{ display: "block", textAlign: "center", padding: 14, borderRadius: 12, background: "linear-gradient(135deg, #F59E0B, #EA7317)", color: "white", fontSize: 15, fontWeight: 800, textDecoration: "none" }}>
            {c.start}: {c.test(test.number)} →
          </Link>
        )}
      </section>
    );
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "TNPSC Study Materials", item: "https://mcqpalagu.in/tnpsc-study-materials" },
      { "@type": "ListItem", position: 2, name: "Er. Thangamuthu (TVK)", item: "https://mcqpalagu.in/experts/er-thangamuthu-tvk" },
      { "@type": "ListItem", position: 3, name: "Group 1 Maths PYQ", item: PAGE_URL },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SolvedQuestionStyles />

      <div style={{ background: `linear-gradient(135deg, ${T.indigo} 0%, ${T.indigoDark} 100%)`, color: "white", borderRadius: "0 0 28px 28px", padding: "16px 16px 28px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
          <span style={{ background: "rgba(255,255,255,0.16)", padding: "5px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700 }}>{c.eyebrow}</span>
          <HomeLangToggle initialLang={lang} />
        </div>
        <h1 style={{ fontFamily: "serif", fontSize: 24, fontWeight: 800, lineHeight: 1.25, margin: "14px 0 6px" }}>{c.title}</h1>
        <p style={{ fontSize: isTa ? 14 : 13, opacity: 0.85, margin: "0 0 14px" }}>{c.credit}</p>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <div style={chip}>{c.questions(questions.length)}</div>
          <div style={chip}>{c.tests(tests.length)}</div>
          <WhatsAppShareButton title={c.title} context="Er. Thangamuthu (TVK)" style={{ marginLeft: "auto" }} />
        </div>
      </div>

      <div style={{ padding: "0 16px" }}>
        <section style={{ marginTop: 22 }}>
          <h2 style={{ fontFamily: "serif", fontSize: isTa ? 19 : 18, fontWeight: 700, margin: "0 0 10px", color: T.indigoDark }}>{c.testsHeading}</h2>
          {tests.map((t) => (
            <div key={t.number} style={{ ...card, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "12px 14px", marginBottom: 8, boxShadow: shadow.sm }}>
              <div style={{ flex: "1 1 110px" }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: T.text }}>{c.test(t.number)}</div>
                <a href={`#q${t.from}`} style={{ fontSize: 13, color: T.indigo, display: "inline-block", padding: "6px 0" }}>{c.range(t.from, t.to)} · {c.read}</a>
              </div>
              <Link href={packPracticeHref(PACK, t)} aria-label={`${c.start}: ${c.test(t.number)}`} style={{ background: "linear-gradient(135deg, #F59E0B, #EA7317)", color: "white", borderRadius: 12, padding: "12px 16px", fontSize: 14, fontWeight: 800, textDecoration: "none", whiteSpace: "nowrap" }}>
                {c.start}
              </Link>
            </div>
          ))}
        </section>

        <section style={{ ...card, padding: 18, marginTop: 18 }}>
          <h2 style={{ fontFamily: "serif", fontSize: isTa ? 19 : 18, fontWeight: 700, margin: "0 0 8px", color: T.indigoDark }}>{c.introHeading}</h2>
          <p style={{ fontSize: isTa ? 14 : 13, color: T.textSec, lineHeight: 1.6, margin: 0 }}>{c.introBody}</p>
        </section>

        <div style={{ marginTop: 28 }}>
          <QuestionPager id="tvk-group1-maths" pages={pages} pageSize={PAGE_SIZE} lang={lang} />
        </div>

        <div style={{ ...card, padding: 18, marginTop: 28, marginBottom: 24 }}>
          <h3 style={{ fontFamily: "serif", fontSize: isTa ? 16 : 15, fontWeight: 700, color: T.indigoDark, margin: "0 0 4px" }}>{c.relatedHeading}</h3>
          {c.related.map((link) => (
            <Link key={link.href} href={link.href} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: `1px solid ${T.border}`, textDecoration: "none", color: T.text }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 18 }}>{link.icon}</span>
                <div>
                  <div style={{ fontSize: isTa ? 15 : 14, fontWeight: 600 }}>{link.title}</div>
                  <div style={{ fontSize: 12, color: T.textSec, marginTop: 1 }}>{link.sub}</div>
                </div>
              </div>
              <span style={{ color: T.indigo, fontSize: 18 }}>→</span>
            </Link>
          ))}
        </div>
      </div>

      <div style={{ height: 40 }} />
    </>
  );
}
