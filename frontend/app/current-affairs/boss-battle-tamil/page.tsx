import type { Metadata } from "next";
import BossBattle from "@/components/boss/BossBattle";

const URL = "https://mcqpalagu.in/current-affairs/boss-battle-tamil";
const title = "அரண்மனைப் போர் | TNPSC நடப்பு நிகழ்வுகள் வினாடி வினா";
const description = "10 TNPSC நடப்பு நிகழ்வு கேள்விகளால் இன்றைய அசுரனை வெல்லுங்கள். வீரரைத் தேர்ந்தெடுத்து, வாராந்திரத் தரவரிசையில் முன்னேறுங்கள். இலவசம்.";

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

export default function BossBattleTamilPage() {
  return <BossBattle lang="ta" />;
}
