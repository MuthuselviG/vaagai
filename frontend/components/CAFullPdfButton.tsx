"use client";

import { CSSProperties, ReactNode, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { CA_UNIT_LABELS, CA_UNIT_ORDER, CAQuestion, fetchCAForUnit } from "@/lib/supabase";
import { UNIT_NUMERALS } from "@/lib/caUnits";
import { T } from "@/lib/tokens";
import CAQuestionCard from "./CAQuestionCard";
import PdfDownloadButton from "./PdfDownloadButton";

export const CA_PRINT_ROOT_ID = "ca-print-root";

// Loads the month's full question list only when a download is requested,
// then renders it into the page's print-only container.
export default function CAFullPdfButton({
  month,
  lang,
  style,
  children,
}: {
  month: string;
  lang: "en" | "ta";
  style?: CSSProperties;
  children: ReactNode;
}) {
  const [units, setUnits] = useState<CAQuestion[][] | null>(null);
  const [loading, setLoading] = useState(false);
  const root = units ? document.getElementById(CA_PRINT_ROOT_ID) : null;

  async function loadAll() {
    if (units) return;
    setLoading(true);
    try {
      const all = await Promise.all(CA_UNIT_ORDER.map((slug) => fetchCAForUnit(month, slug, lang)));
      // Must be in the DOM before window.print() runs.
      flushSync(() => setUnits(all));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PdfDownloadButton style={style} beforePrint={loadAll}>
        {loading ? "…" : children}
      </PdfDownloadButton>
      {units && root && createPortal(
        CA_UNIT_ORDER.map((slug, idx) => {
          const label = CA_UNIT_LABELS[slug];
          return (
            <div key={slug}>
              <h2 style={{ fontFamily: "serif", fontSize: 18, fontWeight: 700, color: T.text, margin: "20px 0 12px 0" }}>
                {label.icon} {lang === "ta" ? "அலகு" : "Unit"} {UNIT_NUMERALS[idx]} — {label[lang]}
              </h2>
              {units[idx].map((q, i) => <CAQuestionCard key={q.id} q={q} num={i + 1} lang={lang} variant="hub" />)}
            </div>
          );
        }),
        root,
      )}
    </>
  );
}
