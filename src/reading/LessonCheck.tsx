import { useId, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { InlineMath } from "./InlineMath";
import { MistakeDiagram, useSketch } from "../review/MistakeDiagram";
import type { ChapterData } from "../course/data";

type CheckData = NonNullable<ChapterData["sections"][number]["learning"]>["check"];
export function CheckOptions({check, choice, feedback, choose, locked = false}: {
  check: CheckData; choice: number | null; feedback: string; choose: (index:number) => void; locked?: boolean;
}) {
  return <div className="check-options">
    {check.options.map((option,index) => {
      const selected = choice === index;
      const correct = (selected || locked) && index === check.correct;
      return <button key={option} type="button" aria-pressed={selected} disabled={locked}
        onClick={() => choose(index)} aria-describedby={selected ? feedback : undefined}
        className={correct ? "correct" : selected ? "reconsider" : ""}>
        <span>{String.fromCharCode(65 + index)}</span><span><InlineMath text={option} /></span>
        {correct && <Check size={19} aria-label="正确答案"/>}
      </button>;
    })}
  </div>;
}

export function LessonCheck({ path, check, answer }: { path:string; check: CheckData; answer:(correct:boolean)=>void }) {
  const [choice, setChoice] = useState<number | null>(null);
  const feedback = useId();
  const wrong = choice !== null && choice !== check.correct;
  const sketch = useSketch(wrong ? path : undefined);
  return (
    <section className="lesson-check" aria-label="检验理解">
      <h2>检验理解</h2>
      <p><InlineMath text={check.question} /></p>
      <CheckOptions check={check} choice={choice} feedback={feedback}
        choose={index => { setChoice(index); answer(index === check.correct); }}/>
      <div id={feedback} aria-live="polite">
        {choice !== null && <div className="check-feedback">
          <strong>{choice === check.correct ? "理解正确" : "再想一想"}</strong>
          {wrong && sketch && <MistakeDiagram draw={sketch} option={check.options[choice]}/>}
          <p><InlineMath text={check.explanation} /></p>
          <button className="check-reset" onClick={() => setChoice(null)}><RotateCcw size={15} />重新思考</button>
        </div>}
      </div>
    </section>
  );
}
