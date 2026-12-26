import type { Metadata } from "next";
import BossBattle from "@/components/boss/BossBattle";

const URL = "https://mcqpalagu.in/current-affairs/boss-battle";
const title = "Daily Boss Battle | TNPSC Current Affairs Quiz Game";
const description = "Fight today's Asura with 10 TNPSC current affairs questions. Pick a warrior, keep your combo and climb the weekly leaderboard. Free, in Tamil and English.";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: URL,
    languages: {
      en: "https://mcqpalagu.in/current-affairs/boss-battle",
      ta: "https://mcqpalagu.in/current-affairs/boss-battle-tamil",
    },
  },
  openGraph: { title, description, url: URL, images: [{ url: "/boss/share.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title, description, images: ["/boss/share.jpg"] },
};

export default function BossBattlePage() {
  return <BossBattle lang="en" />;
}
