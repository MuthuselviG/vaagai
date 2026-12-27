import Link from "next/link";
import { T, shadow } from "@/lib/tokens";
import { fetchReadingPacks, type ReadingPack } from "@/lib/supabase";
import { OWN_READING_PAGE } from "@/lib/packTests";

const SHOWN = 5;

function PackCard({ pack, lang }: { pack: ReadingPack; lang: "en" | "ta" }) {
  const ta = lang === "ta";
  return (
    <Link href={pack.path} style={{ display: "block", background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16, padding: "14px 16px", textDecoration: "none", marginBottom: 4, boxShadow: shadow.sm }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
        <span style={{ fontFamily: "serif", fontSize: 15, fontWeight: 700, color: T.text }}>{pack.name}</span>
        <span style={{ flexShrink: 0, fontSize: 11, fontWeight: 700, color: T.indigo, background: T.indigoLight, border: `1px solid ${T.indigoMid}`, padding: "3px 10px", borderRadius: 20 }}>{pack.question_count} Qs</span>
      </div>
      <p style={{ fontSize: 13, color: T.textSec, margin: "0 0 8px", lineHeight: 1.45 }}>
        {ta ? `${pack.creator.name} வழங்கும் வினாக்கள், விடைகள் & விளக்கங்களுடன்.` : `Solved questions by ${pack.creator.name}, with explanations.`}
      </p>
      <span style={{ fontSize: 13, fontWeight: 700, color: T.indigo }}>{ta ? "பார்க்க & பயிற்சி →" : "View & Practice →"}</span>
    </Link>
  );
}

/** Study hub: a card for every pack on the shared page. The newest show; older ones fold away but stay linked. */
export default async function AutoPackCards({ lang }: { lang: "en" | "ta" }) {
  const packs = (await fetchReadingPacks().catch(() => [])).filter((p) => !OWN_READING_PAGE[p.id]);
  const older = packs.slice(SHOWN);
  return (
    <>
      {packs.slice(0, SHOWN).map((p) => <PackCard key={p.id} pack={p} lang={lang} />)}
      {older.length > 0 && (
        <details style={{ marginBottom: 4 }}>
          <summary style={{ cursor: "pointer", padding: "12px 4px", fontSize: 14, fontWeight: 700, color: T.indigo }}>
            {lang === "ta" ? `மேலும் ${older.length} தொகுப்புகள்` : `${older.length} more packs`}
          </summary>
          {older.map((p) => <PackCard key={p.id} pack={p} lang={lang} />)}
        </details>
      )}
    </>
  );
}
