import Link from "next/link";
import { T } from "@/lib/tokens";

export const CARD_COLORS = [T.indigo, T.green, "#B45309", "#7C3AED", "#0E7490"];

/** A study hub card that looks pressable: initials block, raised bottom edge and a solid button. The whole card is the link. */
export default function StudyPackCard({ href, color, initials, title, by, count, lang }: {
  href: string; color: string; initials: string; title: string; by: string; count: string; lang: "en" | "ta";
}) {
  return (
    <Link href={href} style={{ display: "flex", alignItems: "center", gap: 12, background: T.surface, border: `1.5px solid ${color}55`, borderBottom: `4px solid ${color}`, borderRadius: 16, padding: 12, textDecoration: "none", marginBottom: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}>
      <span aria-hidden="true" style={{ flexShrink: 0, width: 46, height: 46, borderRadius: 13, background: color, color: "white", fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{initials}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontFamily: "serif", fontSize: 15, fontWeight: 700, color: T.text, lineHeight: 1.3 }}>{title}</span>
        <span style={{ display: "block", fontSize: 12, color: T.textSec, marginTop: 3 }}>
          {by} · <b style={{ color }}>{count}</b>
        </span>
      </span>
      <span style={{ flexShrink: 0, background: color, color: "white", fontSize: 13, fontWeight: 700, borderRadius: 20, padding: "9px 13px" }}>{lang === "ta" ? "படி →" : "Read →"}</span>
    </Link>
  );
}

/** "Er Thangamuthu (TVK)" gives TVK; otherwise the first letter of the first two words. */
export function packInitials(name: string): string {
  const short = name.match(/\(([^)]{1,4})\)/)?.[1];
  if (short) return short;
  const seg = new Intl.Segmenter();
  return name.split(/\s+/).slice(0, 2).map((w) => [...seg.segment(w)][0]?.segment ?? "").join("").toUpperCase();
}
