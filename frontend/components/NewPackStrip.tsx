import Link from "next/link";
import { T } from "@/lib/tokens";
import { fetchReadingPacks } from "@/lib/supabase";

/** Home page: one slim line under the Palace Battle hero, always showing the newest pack. */
export default async function NewPackStrip({ lang }: { lang: "en" | "ta" }) {
  const [pack] = await fetchReadingPacks(1).catch(() => []);
  if (!pack) return null;
  const ta = lang === "ta";
  return (
    <Link href={pack.path} style={{ width: "100%", boxSizing: "border-box", display: "flex", alignItems: "center", gap: 8, background: T.surface, border: `1px solid ${T.indigoMid}`, borderRadius: 12, padding: "10px 12px", marginBottom: 12, minHeight: 44, textDecoration: "none", textAlign: "left" }}>
      <span style={{ flexShrink: 0, background: T.indigo, color: "white", fontSize: 11, fontWeight: 800, borderRadius: 8, padding: "3px 8px" }}>{ta ? "புதிது" : "New"}</span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 700, color: T.text, lineHeight: 1.35 }}>
        {pack.name} <span style={{ fontWeight: 600, color: T.textSec }}>· {ta ? `${pack.question_count} விடைகளுடன்` : `${pack.question_count} solved`}</span>
      </span>
      <span aria-hidden="true" style={{ color: T.indigo, fontWeight: 700 }}>→</span>
    </Link>
  );
}
