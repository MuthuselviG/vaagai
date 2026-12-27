"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { T, shadow } from "@/lib/tokens";

const COPY = {
  en: { nav: "Question pages", prev: "Previous", next: "Next", page: (n: number) => `Page ${n}`, of: (n: number, t: number) => `Page ${n} of ${t}` },
  ta: { nav: "வினா பக்கங்கள்", prev: "முந்தைய", next: "அடுத்து", page: (n: number) => `பக்கம் ${n}`, of: (n: number, t: number) => `பக்கம் ${n} / ${t}` },
};

/** First, last and the pages around the current one; null marks a gap. */
export function pageNumbers(current: number, total: number): (number | null)[] {
  const start = Math.max(1, Math.min(current - 1, total - 4));
  const end = Math.min(total, Math.max(current + 1, 5));
  const shown = new Set([1, total]);
  for (let n = start; n <= end; n++) shown.add(n);
  const sorted = [...shown].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1] > 1 ? [null, n] : [n]));
}

/**
 * Shows one page of a long question list at a time, on a single URL.
 * Every page is in the HTML (only hidden), so search engines get the full text.
 * A #q51 link opens the page that holds question 51.
 */
export default function QuestionPager({ id, pages, pageSize, lang }: { id: string; pages: ReactNode[]; pageSize: number; lang: "en" | "ta" }) {
  const c = COPY[lang];
  const total = pages.length;
  const storageKey = `mcqpalagu_page_${id}`;
  const [page, setPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);
  const scrollTo = useRef<string | null>(null);

  useEffect(() => {
    const openFromHash = () => {
      const q = Number(/^#q(\d+)$/.exec(window.location.hash)?.[1]);
      if (!q || q > total * pageSize) return false;
      scrollTo.current = `q${q}`;
      setPage(Math.ceil(q / pageSize));
      // Already on that page: the effect below won't run, so scroll here.
      requestAnimationFrame(() => document.getElementById(`q${q}`)?.scrollIntoView());
      return true;
    };
    if (!openFromHash()) {
      // Coming back from a test or a refresh: reopen the page they were on.
      try {
        const saved = Number(sessionStorage.getItem(storageKey));
        if (saved > 1 && saved <= total) setPage(saved);
      } catch { /* storage blocked */ }
    }
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [pageSize, storageKey, total]);

  useEffect(() => {
    if (!scrollTo.current) return;
    const target = scrollTo.current === "top" ? topRef.current : document.getElementById(scrollTo.current);
    scrollTo.current = null;
    target?.scrollIntoView();
  }, [page]);

  function go(n: number) {
    if (n < 1 || n > total || n === page) return;
    scrollTo.current = "top";
    setPage(n);
    topRef.current?.focus({ preventScroll: true });
    try { sessionStorage.setItem(storageKey, String(n)); } catch { /* storage blocked */ }
    // Drop an old #q51 so the same link works again and a refresh keeps this page.
    if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }

  const step = (disabled: boolean, primary: boolean) => ({
    flex: 1, minHeight: 48, borderRadius: 12, fontSize: 15, fontWeight: 700, fontFamily: "inherit",
    cursor: disabled ? "default" : "pointer",
    border: `1.5px solid ${disabled ? T.border : T.indigo}`,
    background: disabled ? T.bg : primary ? T.indigo : T.surface,
    color: disabled ? T.textTer : primary ? "white" : T.indigo,
  } as const);

  return (
    <div ref={topRef} tabIndex={-1} style={{ outline: "none", scrollMarginTop: 12 }}>
      {pages.map((content, i) => (
        <div key={i} hidden={i + 1 !== page}>{content}</div>
      ))}

      {total > 1 && (
        <nav aria-label={c.nav} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16, padding: 14, marginTop: 14, boxShadow: shadow.sm }}>
          <div aria-live="polite" style={{ textAlign: "center", fontSize: 13, fontWeight: 600, color: T.textSec, marginBottom: 10 }}>{c.of(page, total)}</div>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" disabled={page === 1} onClick={() => go(page - 1)} style={step(page === 1, false)}>← {c.prev}</button>
            <button type="button" disabled={page === total} onClick={() => go(page + 1)} style={step(page === total, true)}>{c.next} →</button>
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 4, marginTop: 10 }}>
            {pageNumbers(page, total).map((n, i) => n === null ? (
              <span key={`gap-${i}`} aria-hidden="true" style={{ alignSelf: "center", color: T.textTer }}>…</span>
            ) : (
              <button key={n} type="button" aria-label={c.page(n)} aria-current={n === page ? "page" : undefined} onClick={() => go(n)}
                style={{ flex: "0 1 40px", height: 40, padding: 0, borderRadius: 10, border: "none", fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer", background: n === page ? T.indigoLight : "transparent", color: n === page ? T.indigo : T.textSec }}>
                {n}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
