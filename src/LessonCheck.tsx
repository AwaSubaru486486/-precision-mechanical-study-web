import { useId, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { InlineMath } from "./InlineMath";
import type { ChapterData } from "./data";

type CheckData = NonNullable<ChapterData["sections"][number]["learning"]>["check"];
export function LessonCheck({ check, answer }: { check: CheckData; answer:(correct:boolean)=>void }) {
  const [choice, setChoice] = useState<number | null>(null);
  const feedback = useId();
  return (
    <section className="lesson-check" aria-label="检验理解">
      <h2>检验理解</h2>
      <p><InlineMath text={check.question} /></p>
      <div className="check-options">
        {check.options.map((option, index) => (
          <button key={option} type="button" aria-pressed={choice === index}
            onClick={() => {setChoice(index); answer(index===check.correct);}} aria-describedby={choice === index ? feedback : undefined}
            className={choice === index ? (index === check.correct ? "correct" : "reconsider") : ""}>
            <span>{String.fromCharCode(65 + index)}</span><span><InlineMath text={option} /></span>
            {choice === index && index === check.correct && <Check size={19} />}
          </button>
        ))}
      </div>
      <div id={feedback} aria-live="polite">
        {choice !== null && <div className="check-feedback">
          <strong>{choice === check.correct ? "理解正确" : "再想一想"}</strong>
          <p><InlineMath text={check.explanation} /></p>
          <button className="check-reset" onClick={() => setChoice(null)}><RotateCcw size={15} />重新思考</button>
        </div>}
      </div>
    </section>
  );
}
