import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import { BATTLE_PATH, type Lang } from "@/lib/bossBattle";
import { T } from "@/lib/tokens";

// Palace colours, used only where the game is promoted.
const P = { maroon: "#3B0F14", gold: "#E9B949", ivory: "#FFF6E0", sand: "#F2D9A6" } as const;

const frame: CSSProperties = {
  width: "100%", boxSizing: "border-box", borderRadius: 20, overflow: "hidden",
  background: P.maroon, border: `2px solid ${P.gold}`, textDecoration: "none", color: P.ivory,
};
const button: CSSProperties = {
  display: "flex", alignItems: "center", justifyContent: "center", minHeight: 46, borderRadius: 12,
  background: P.gold, color: P.maroon, fontSize: 17, fontWeight: 800,
};

const ASURA = { ta: "தங்கக் கதாயுதத்துடன் அரியணையில் அமர்ந்திருக்கும் அசுரன்", en: "The Asura on his throne with a golden mace" };

/** Home page: the big hero. */
export function BossBattleHero({ lang }: { lang: Lang }) {
  const ta = lang === "ta";
  return (
    <Link href={BATTLE_PATH[lang]} className="boss-card boss-glow" style={{ ...frame, marginBottom: 12, textAlign: "center" }}>
      <span className="boss-pic" style={{ height: 230 }}>
        <Image src="/boss/asura.webp" alt={ASURA[lang]} fill priority sizes="(max-width: 767px) 100vw, 460px" style={{ objectFit: "cover", objectPosition: "50% 25%" }} />
        <span style={{ position: "absolute", top: 10, left: 10, background: P.gold, color: P.maroon, fontSize: 12, fontWeight: 800, borderRadius: 12, padding: "4px 10px" }}>
          {ta ? "புதிது · இன்றைய அசுரன்" : "New · Today's Asura"}
        </span>
      </span>
      <span className="boss-text" style={{ display: "flex", flexDirection: "column", gap: 6, padding: "10px 14px 14px" }}>
        <span style={{ fontSize: 22, fontWeight: 800 }}>{ta ? "அரண்மனைப் போர்" : "Palace Battle"}</span>
        <span style={{ fontSize: 13, color: P.sand }}>{ta ? "10 நடப்பு நிகழ்வு கேள்விகள் · 3 உயிர்கள்" : "10 current affairs questions · 3 lives"}</span>
        <span style={button}>{ta ? "போருக்கு வா" : "Enter the battle"}</span>
      </span>
    </Link>
  );
}

/** Current affairs page: the three warriors. */
export function BossBattleBanner({ lang }: { lang: Lang }) {
  const ta = lang === "ta";
  return (
    <Link href={BATTLE_PATH[lang]} className="boss-card" style={{ ...frame, marginBottom: 12 }}>
      <span className="boss-pic" style={{ height: 186 }}>
        <Image src="/boss/warriors.webp" alt={ta ? "அருள்மொழி, வந்தியத்தேவன், குந்தவை" : "Arulmozhi, Vandiyathevan and Kundavai"} fill sizes="(max-width: 767px) 100vw, 460px" style={{ objectFit: "cover", objectPosition: "50% 20%" }} />
      </span>
      <span className="boss-text" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 14px" }}>
        <span style={{ fontSize: 15, fontWeight: 800 }}>{ta ? "உன் வீரரைத் தேர்ந்தெடு" : "Choose your warrior"}</span>
        <span style={{ ...button, fontSize: 15, padding: "0 16px", whiteSpace: "nowrap" }}>{ta ? "போர் →" : "Battle →"}</span>
      </span>
    </Link>
  );
}

/** Shown on the score page right after a daily current affairs quiz. */
export function BossBattleChallenge({ lang }: { lang: Lang }) {
  const ta = lang === "ta";
  return (
    <div className="boss-card" style={{ ...frame, flexShrink: 0, textAlign: "center" }}>
      <div className="boss-pic" style={{ height: 260 }}>
        <Image src="/boss/asura.webp" alt={ASURA[lang]} fill sizes="(max-width: 767px) 100vw, 460px" style={{ objectFit: "cover", objectPosition: "50% 25%" }} />
      </div>
      <div className="boss-text" style={{ display: "flex", flexDirection: "column", gap: 10, padding: 14 }}>
        <div style={{ fontSize: 20, fontWeight: 800 }}>{ta ? "அசுரன் சவால் விடுகிறான்!" : "The Asura challenges you!"}</div>
        <div style={{ fontSize: 13, color: P.sand }}>{ta ? "அடுத்து அவனை வெல்ல முடியுமா?" : "Can you beat him next?"}</div>
        <Link href={BATTLE_PATH[lang]} style={{ ...button, textDecoration: "none" }}>{ta ? "சவாலை ஏற்கிறேன்" : "I accept"}</Link>
      </div>
    </div>
  );
}

/** Small internal link for the study hub and the monthly/unit pages. */
export function BossBattleLink({ lang }: { lang: Lang }) {
  const ta = lang === "ta";
  return (
    <div className="no-print" style={{ padding: "16px 20px 0" }}>
      <Link href={BATTLE_PATH[lang]} style={{ display: "flex", alignItems: "center", gap: 12, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 10, textDecoration: "none" }}>
        <Image src="/boss/asura.webp" alt="" width={56} height={56} style={{ borderRadius: 10, objectFit: "cover", objectPosition: "50% 25%", flexShrink: 0 }} />
        <span style={{ flex: 1 }}>
          <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: T.text }}>{ta ? "அரண்மனைப் போர்" : "Palace Battle"}</span>
          <span style={{ display: "block", fontSize: 13, color: T.textSec }}>{ta ? "இன்றைய நடப்பு நிகழ்வுகளால் அசுரனை வெல்" : "Beat the Asura with today's current affairs"}</span>
        </span>
        <span aria-hidden="true" style={{ color: T.indigo, fontWeight: 700 }}>→</span>
      </Link>
    </div>
  );
}
