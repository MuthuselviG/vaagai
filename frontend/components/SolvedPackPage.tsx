import type { ReactNode } from "react";
import Link from "next/link";
import { T, shadow } from "@/lib/tokens";
import HomeLangToggle from "@/components/HomeLangToggle";
import WhatsAppShareButton from "@/components/WhatsAppShareButton";
import SolvedQuestionCard, { SolvedQuestionStyles } from "@/components/SolvedQuestionCard";
import QuestionPager from "@/components/QuestionPager";
import { READING_PAGE_SIZE, getPackTests, packPracticeHref } from "@/lib/packTests";
import type { Question } from "@/lib/supabase";

type RelatedLink = { href: string; icon: string; title: string; sub: string };
export type SolvedPackCopy = { eyebrow: string; title: string; credit: ReactNode; intro: ReactNode; related: RelatedLink[] };

const UI = {
  en: {
    questions: (n: number) => `${n} questions`,
    tests: (n: number) => `${n} tests`,
    testsHeading: "Take it as a test",
    test: (n: number) => `Test ${n}`,
    range: (a: number, b: number) => `Questions ${a}–${b}`,
    start: "Start test",
    read: "Read solutions",
    introHeading: "About this set",
    relatedHeading: "Keep practising",
  },
  ta: {
    questions: (n: number) => `${n} வினாக்கள்`,
    tests: (n: number) => `${n} தேர்வுகள்`,
    testsHeading: "தேர்வாக எழுதுங்கள்",
    test: (n: number) => `தேர்வு ${n}`,
    range: (a: number, b: number) => `வினா ${a}–${b}`,
    start: "தேர்வைத் தொடங்கு",
    read: "விளக்கங்களைப் படி",
    introHeading: "இந்த தொகுப்பு பற்றி",
    relatedHeading: "தொடர்ந்து பயிற்சி செய்யுங்கள்",
  },
};

const card = { background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16 } as const;
const chip = { background: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.22)", padding: "6px 12px", borderRadius: 10, fontSize: 13, fontWeight: 600 } as const;
const orange = { background: "linear-gradient(135deg, #F59E0B, #EA7317)", color: "white", borderRadius: 12, fontWeight: 800, textDecoration: "none" } as const;

/** The reading page every expert pack shares: tests on top, then all solutions, ten at a time. */
export default function SolvedPackPage({ pack, creator, path, lang, questions, copy }: {
  pack: { id: string; name: string; created_at: string };
  creator: { name: string; slug: string };
  path: string;
  lang: "en" | "ta";
  questions: Question[];
  copy: SolvedPackCopy;
}) {
  const ui = UI[lang];
  const isTa = lang === "ta";
  const practice = { id: pack.id, name: pack.name, creatorName: creator.name };
  const split = getPackTests(pack.created_at, questions.length);
  const tests = split.length > 0 ? split : [{ number: undefined, from: 1, to: questions.length, offset: 0, limit: questions.length }];
  const testName = (n?: number) => (n ? ui.test(n) : ui.questions(questions.length));
  const h2 = { fontFamily: "serif", fontSize: isTa ? 19 : 18, fontWeight: 700, color: T.indigoDark } as const;

  // The last page of each test ends with its start button.
  const pages = Array.from({ length: Math.ceil(questions.length / READING_PAGE_SIZE) }, (_, i) => {
    const from = i * READING_PAGE_SIZE + 1;
    const to = Math.min(from + READING_PAGE_SIZE - 1, questions.length);
    const test = tests.find((t) => from >= t.from && from <= t.to);
    return (
      <section key={from}>
        <h2 style={{ ...h2, margin: "0 4px 14px" }}>{test?.number ? `${ui.test(test.number)} · ` : ""}{ui.range(from, to)}</h2>
        {questions.slice(from - 1, to).map((q, n) => (
          <SolvedQuestionCard key={q.id} q={q} num={from + n} lang={lang} />
        ))}
        {test?.to === to && (
          <Link href={packPracticeHref(practice, test)} style={{ ...orange, display: "block", textAlign: "center", padding: 14, fontSize: 15 }}>
            {ui.start}: {testName(test.number)} →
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
      { "@type": "ListItem", position: 2, name: creator.name, item: `https://mcqpalagu.in/experts/${creator.slug}` },
      { "@type": "ListItem", position: 3, name: pack.name, item: `https://mcqpalagu.in${path}` },
    ],
  };

  return (
    <>
      {/* Pack and creator names come from users, so "<" is escaped inside the script. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SolvedQuestionStyles />

      <div style={{ background: `linear-gradient(135deg, ${T.indigo} 0%, ${T.indigoDark} 100%)`, color: "white", borderRadius: "0 0 28px 28px", padding: "16px 16px 28px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
          <span style={{ background: "rgba(255,255,255,0.16)", padding: "5px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700 }}>{copy.eyebrow}</span>
          <HomeLangToggle initialLang={lang} />
        </div>
        <h1 style={{ fontFamily: "serif", fontSize: 24, fontWeight: 800, lineHeight: 1.25, margin: "14px 0 6px", overflowWrap: "anywhere" }}>{copy.title}</h1>
        <p style={{ fontSize: isTa ? 14 : 13, opacity: 0.85, margin: "0 0 14px" }}>{copy.credit}</p>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <div style={chip}>{ui.questions(questions.length)}</div>
          {split.length > 0 && <div style={chip}>{ui.tests(split.length)}</div>}
          <WhatsAppShareButton title={copy.title} context={creator.name} style={{ marginLeft: "auto" }} />
        </div>
      </div>

      <div style={{ padding: "0 16px" }}>
        <section style={{ marginTop: 22 }}>
          <h2 style={{ ...h2, margin: "0 0 10px" }}>{ui.testsHeading}</h2>
          {tests.map((t) => (
            <div key={t.from} style={{ ...card, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "12px 14px", marginBottom: 8, boxShadow: shadow.sm }}>
              <div style={{ flex: "1 1 110px" }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: T.text }}>{testName(t.number)}</div>
                <a href={`#q${t.from}`} style={{ fontSize: 13, color: T.indigo, display: "inline-block", padding: "6px 0" }}>{t.number ? `${ui.range(t.from, t.to)} · ` : ""}{ui.read}</a>
              </div>
              <Link href={packPracticeHref(practice, t)} aria-label={`${ui.start}: ${testName(t.number)}`} style={{ ...orange, padding: "12px 16px", fontSize: 14, whiteSpace: "nowrap" }}>
                {ui.start}
              </Link>
            </div>
          ))}
        </section>

        <section style={{ ...card, padding: 18, marginTop: 18 }}>
          <h2 style={{ ...h2, margin: "0 0 8px" }}>{ui.introHeading}</h2>
          <div style={{ fontSize: isTa ? 14 : 13, color: T.textSec, lineHeight: 1.6 }}>{copy.intro}</div>
        </section>

        <div style={{ marginTop: 28 }}>
          <QuestionPager id={pack.id} pages={pages} pageSize={READING_PAGE_SIZE} lang={lang} />
        </div>

        <div style={{ ...card, padding: 18, marginTop: 28, marginBottom: 24 }}>
          <h3 style={{ fontFamily: "serif", fontSize: isTa ? 16 : 15, fontWeight: 700, color: T.indigoDark, margin: "0 0 4px" }}>{ui.relatedHeading}</h3>
          {copy.related.map((link) => (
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
