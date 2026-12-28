import StudyPackCard, { CARD_COLORS, packInitials } from "@/components/StudyPackCard";
import type { ReadingPack } from "@/lib/supabase";
import { OWN_READING_PAGE } from "@/lib/packTests";

/** Study hub: a card for every pack on the shared page, newest first. */
export default function AutoPackCards({ packs: all, lang }: { packs: ReadingPack[]; lang: "en" | "ta" }) {
  const packs = all.filter((p) => !OWN_READING_PAGE[p.id]);
  return (
    <>
      {packs.map((p, i) => (
        <StudyPackCard key={p.id} href={p.path} color={CARD_COLORS[i % CARD_COLORS.length]} initials={packInitials(p.creator.name)}
          title={p.name} by={p.creator.name} count={lang === "ta" ? `${p.question_count} வினாக்கள்` : `${p.question_count} Qs`} lang={lang} />
      ))}
    </>
  );
}
