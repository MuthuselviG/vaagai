import { cache } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SolvedPackPage, { type SolvedPackCopy } from "@/components/SolvedPackPage";
import { fetchReadingPacks, fetchSolvedPackQuestions, type ReadingPack } from "@/lib/supabase";
import { OWN_READING_PAGE } from "@/lib/packTests";

// The one page behind every expert pack added since AUTO_PAGE_FROM. A new pack
// needs only its database rows. Folders with a fixed name (current-affairs,
// er-thangamuthu, ...) still win over this route.
type Params = { params: Promise<{ creator: string; pack: string }> };

const decode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

const findPack = cache(async (creator: string, slug: string): Promise<ReadingPack | null> => {
  const path = `/tnpsc-study-materials/${decode(creator)}/${decode(slug)}`;
  const packs = await fetchReadingPacks();
  return packs.find((p) => !OWN_READING_PAGE[p.id] && decode(p.path) === path) ?? null;
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { creator, pack: slug } = await params;
  const pack = await findPack(creator, slug);
  if (!pack) return { title: "Not found", robots: { index: false } };
  const url = `https://mcqpalagu.in${pack.path}`;
  const title = `${pack.name} — ${pack.question_count} Solved Questions | ${pack.creator.name} | TNPSC`;
  const description = pack.description ?? `${pack.question_count} solved ${pack.subject ?? "TNPSC"} questions by ${pack.creator.name}, with answers and explanations. Read free or take them as a test.`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

const EXAMS: Record<string, { en: string; ta: string }> = {
  group1: { en: "Group 1", ta: "குரூப் 1" }, group2: { en: "Group 2", ta: "குரூப் 2" }, group4: { en: "Group 4", ta: "குரூப் 4" },
  tet: { en: "TET", ta: "TET" }, tnusrb: { en: "TNUSRB", ta: "TNUSRB" },
};

function copyFor(pack: ReadingPack, lang: "en" | "ta"): SolvedPackCopy {
  const ta = lang === "ta";
  const exams = (pack.exams ?? []).map((e) => EXAMS[e]?.[lang] ?? e).join(", ");
  const name = <b style={{ color: "#FFD24D" }}>{pack.creator.name}</b>;
  return {
    eyebrow: pack.subject ?? "TNPSC",
    title: ta ? `${pack.name} — வினாக்கள் & விளக்கங்கள்` : `${pack.name} — Questions with Solutions`,
    credit: <>{ta ? "வழங்குபவர்: " : "By "}{name}{exams ? ` · ${exams}` : ""}</>,
    intro: (
      <>
        {pack.description && <p style={{ margin: "0 0 8px" }}>{pack.description}</p>}
        <p style={{ margin: 0 }}>
          {ta
            ? "ஒவ்வொரு வினாவுக்கும் சரியான விடையும் விளக்கமும் கீழே உள்ளன. படித்து முடித்ததும் தேர்வாக எழுதிப் பாருங்கள்."
            : "Every question below has its correct answer and explanation. When you're ready, take them as a test."}
        </p>
      </>
    ),
    related: [
      { href: `/experts/${pack.creator.slug}`, icon: "🎓", title: pack.creator.name, sub: ta ? "இவரின் மற்ற தொகுப்புகள்" : "More packs from this expert" },
      { href: "/current-affairs", icon: "📰", title: ta ? "தினசரி நடப்பு நிகழ்வுகள்" : "Daily Current Affairs", sub: ta ? "தினமும் புதுப்பிக்கப்படும் MCQ" : "Daily updated MCQs" },
      { href: "/tnpsc-study-materials", icon: "📚", title: ta ? "TNPSC படிப்பு பொருட்கள்" : "TNPSC Study Materials hub", sub: ta ? "குறிப்புகள், நடப்பு நிகழ்வுகள் மற்றும் பல" : "Notes, current affairs & more" },
    ],
  };
}

export default async function PackReadingPage({ params }: Params) {
  const { creator, pack: slug } = await params;
  const cookieStore = await cookies();
  const lang = (cookieStore.get("mcqpalagu_lang")?.value === "en" ? "en" : "ta") as "en" | "ta";
  const pack = await findPack(creator, slug);
  if (!pack) notFound();

  // Some packs exist in one language only; show that one instead of nothing.
  let questions = await fetchSolvedPackQuestions(pack.id, lang);
  if (questions.length === 0) questions = await fetchSolvedPackQuestions(pack.id, lang === "ta" ? "en" : "ta");
  console.log("[pack-reading-page]", pack.path, "lang:", lang, "questions:", questions.length);
  if (questions.length === 0) notFound();

  return <SolvedPackPage pack={pack} creator={pack.creator} path={pack.path} lang={lang} questions={questions} copy={copyFor(pack, lang)} />;
}
