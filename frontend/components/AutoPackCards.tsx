import { T } from "@/lib/tokens";
import StudyPackCard, { CARD_COLORS, packInitials } from "@/components/StudyPackCard";
import type { ReadingPack } from "@/lib/supabase";
import { OWN_READING_PAGE } from "@/lib/packTests";

const SHOWN = 5;

/** Study hub: a card for every pack on the shared page. The newest show; older ones fold away but stay linked. */
export default function AutoPackCards({ packs: all, lang }: { packs: ReadingPack[]; lang: "en" | "ta" }) {
  const packs = all.filter((p) => !OWN_READING_PAGE[p.id]);
  const older = packs.slice(SHOWN);
  const card = (p: ReadingPack, i: number) => (
    <StudyPackCard key={p.id} href={p.path} color={CARD_COLORS[i % CARD_COLORS.length]} initials={packInitials(p.creator.name)}
      title={p.name} by={p.creator.name} count={lang === "ta" ? `${p.question_count} வினாக்கள்` : `${p.question_count} Qs`} lang={lang} />
  );
  return (
    <>
      {packs.slice(0, SHOWN).map(card)}
      {older.length > 0 && (
        <details style={{ marginBottom: 4 }}>
          <summary style={{ cursor: "pointer", padding: "12px 4px", fontSize: 14, fontWeight: 700, color: T.indigo }}>
            {lang === "ta" ? `மேலும் ${older.length} தொகுப்புகள்` : `${older.length} more packs`}
          </summary>
          {older.map((p, i) => card(p, SHOWN + i))}
        </details>
      )}
    </>
  );
}
