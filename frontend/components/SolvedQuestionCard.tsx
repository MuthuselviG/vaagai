import { T, shadow } from "@/lib/tokens";
import type { Question } from "@/lib/supabase";

const LABELS = {
  en: { answer: "Answer", explanation: "Explanation" },
  ta: { answer: "விடை", explanation: "விளக்கம்" },
};

// Classes instead of inline styles: a page can hold 150 of these cards, and
// repeating the styles on each one more than doubles the page's size.
const css = `
.sq{background:${T.surface};border:1px solid ${T.border};border-radius:16px;padding:18px;margin-bottom:14px;box-shadow:${shadow.sm};overflow-wrap:anywhere;font-size:15px;line-height:1.5}
.sq-q{display:flex;gap:10px;align-items:flex-start;margin-bottom:14px}
.sq-q b{flex-shrink:0;min-width:30px;height:30px;padding:0 4px;box-sizing:border-box;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;color:${T.indigo};background:${T.indigoLight}}
.sq-q p{flex:1;min-width:0;margin:0;font-weight:600;color:${T.text};line-height:1.55}
.sq ol{list-style:none;margin:0 0 14px;padding:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:7px}
.sq li{display:flex;align-items:flex-start;gap:7px;background:${T.bg};border:1px solid ${T.border};border-radius:9px;padding:9px 10px;font-size:14px;line-height:1.4;color:${T.textSec}}
.sq li i{flex-shrink:0;width:20px;height:20px;border-radius:50%;margin-top:1px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:10px;font-weight:700;background:${T.indigoLight};color:${T.indigo}}
.sq li span{min-width:0}
.sq li.ok{background:${T.greenBg};border-color:${T.greenBorder};color:${T.green}}
.sq li.ok i{background:${T.green};color:white}
.sq-a,.sq-e{border-radius:10px;padding:10px 14px}
.sq-a{background:${T.greenBg};border:1px solid ${T.greenBorder};color:${T.green};font-weight:700}
.sq-e{background:${T.indigoLight};border:1px solid ${T.indigoMid};color:${T.textSec};font-size:14px;line-height:1.55;margin-top:10px}
.sq small{display:block;font-size:12px;font-weight:700;margin-bottom:3px}
.sq-e small{color:${T.indigo}}
`;

/** Put once on any page that shows SolvedQuestionCard. */
export function SolvedQuestionStyles() {
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

export default function SolvedQuestionCard({ q, num, lang }: { q: Question; num: number; lang: "en" | "ta" }) {
  const c = LABELS[lang];
  const options = q.options as string[];
  const correctIndex = options.indexOf(q.correct_option);
  const letter = (i: number) => String.fromCharCode(65 + i);

  return (
    <article id={`q${num}`} className="sq">
      <div className="sq-q"><b>{num}</b><p>{q.question}</p></div>
      <ol>
        {options.map((opt, i) => (
          <li key={i} className={i === correctIndex ? "ok" : undefined}><i>{letter(i)}</i><span>{opt}</span></li>
        ))}
      </ol>
      <div className="sq-a"><small>{`✅ ${c.answer}${correctIndex >= 0 ? ` · ${letter(correctIndex)}` : ""}`}</small>{q.correct_option}</div>
      {q.explanation && <div className="sq-e"><small>{`📖 ${c.explanation}`}</small>{q.explanation}</div>}
    </article>
  );
}
