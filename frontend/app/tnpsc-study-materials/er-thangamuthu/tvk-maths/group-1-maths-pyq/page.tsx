import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SolvedPackPage, { type SolvedPackCopy } from "@/components/SolvedPackPage";
import { fetchSolvedPackQuestions } from "@/lib/supabase";
import { TVK_GROUP1_MATHS_PACK_ID, TVK_GROUP1_MATHS_PATH } from "@/lib/packTests";

// Same layout as every other pack (SolvedPackPage); only the address and the texts are its own.
const PAGE_URL = `https://mcqpalagu.in${TVK_GROUP1_MATHS_PATH}`;
const PACK = { id: TVK_GROUP1_MATHS_PACK_ID, name: "Group 1 Maths PYQ", created_at: "2026-12-27T10:45:14Z" };
const CREATOR = { name: "Er Thangamuthu (TVK)", slug: "er-thangamuthu-tvk" };

export const metadata: Metadata = {
  title: "TNPSC Group 1 Maths PYQ — 150 Solved Questions | Er. Thangamuthu (TVK)",
  description:
    "TNPSC Group 1 maths previous year questions from Er. Thangamuthu (TVK), solved in Tamil & English: percentage, interest, HCF & LCM, mensuration, time & work, reasoning. Read free or take 3 tests of 50.",
  alternates: { canonical: PAGE_URL },
};

const COPY: Record<"en" | "ta", SolvedPackCopy> = {
  en: {
    eyebrow: "TVK Maths · Group 1 PYQ",
    title: "TNPSC Group 1 Maths PYQ — Questions with Solutions",
    credit: <>By <b style={{ color: "#FFD24D" }}>Er. Thangamuthu (TVK)</b> · TNPSC Group 1 / 2 / 4</>,
    intro:
      "Group 1 maths previous year questions covering percentage, simple and compound interest, HCF and LCM, ratio, time and work, mensuration, statistics, probability and reasoning. Every question has the correct answer and a short worked solution. The maths also suits Group 2 and Group 4 preparation.",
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
    intro:
      "சதவீதம், தனிவட்டி, கூட்டுவட்டி, மீ.பொ.வ, மீ.பொ.ம, விகிதம், நேரமும் வேலையும், அளவியல், புள்ளியியல், நிகழ்தகவு மற்றும் காரணவியல் தலைப்புகளில் குரூப் 1 முந்தைய ஆண்டு கணித வினாக்கள். ஒவ்வொரு வினாவுக்கும் சரியான விடையும் சுருக்கமான விளக்கமும் உள்ளன. குரூப் 2, குரூப் 4 தயாரிப்புக்கும் இது உதவும்.",
    related: [
      { href: "/tnpsc-study-materials/er-thangamuthu/tvk-maths/test-01", icon: "🧮", title: "TVK Maths Test 01", sub: "மேலும் 50 வினாக்கள் விளக்கங்களுடன்" },
      { href: "/subjects", icon: "📋", title: "TNPSC குரூப் 4 PYQ பயிற்சி", sub: "முந்தைய ஆண்டு வினாத்தாள்கள்" },
      { href: "/tnpsc-study-materials", icon: "📚", title: "TNPSC படிப்பு பொருட்கள்", sub: "குறிப்புகள், நடப்பு நிகழ்வுகள் மற்றும் பல" },
    ],
  },
};

export default async function TVKGroup1MathsPage() {
  const cookieStore = await cookies();
  const lang = (cookieStore.get("mcqpalagu_lang")?.value === "en" ? "en" : "ta") as "en" | "ta";
  const questions = await fetchSolvedPackQuestions(TVK_GROUP1_MATHS_PACK_ID, lang);
  console.log("[tvk-group1-maths] lang:", lang, "questions:", questions.length);
  if (questions.length === 0) notFound();

  return <SolvedPackPage pack={PACK} creator={CREATOR} path={TVK_GROUP1_MATHS_PATH} lang={lang} questions={questions} copy={COPY[lang]} />;
}
