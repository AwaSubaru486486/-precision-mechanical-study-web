import { useId, useState, type ReactNode } from "react";
import { ArrowUpRight, Eye, EyeOff } from "lucide-react";
import { exercisePath } from "../course/courseIndex";
import { Equation, InlineMath } from "../reading/InlineMath";
import type { ChapterData, ContentBlock } from "../course/data";

function RecallToggle({active, set, label}: {active:boolean; set:(next:boolean)=>void; label:string}) {
  return <button className="recall-toggle" onClick={()=>set(!active)}>
    {active?<Eye size={16} aria-hidden="true"/>:<EyeOff size={16} aria-hidden="true"/>}{active?"全部显示":label}
  </button>;
}

// Keep the original layout while recalling a column. Each cover opens independently.
export function Recall({children, name}: {children:ReactNode; name:string}) {
  const [open,setOpen]=useState(false);
  const content = useId();
  return <div className="recall-line" data-covered={!open || undefined}>
    <div id={content} aria-hidden={!open}>{children}</div>
    <button aria-label={(open?"重新遮住":"揭开")+name} aria-expanded={open} aria-controls={content} onClick={()=>setOpen(!open)}>
      {open?<EyeOff size={15} aria-hidden="true"/>:<span>点击揭开</span>}
    </button>
  </div>;
}

export function Comparison({block}: {block:Extract<ContentBlock,{type:"comparison"}>}) {
  const [active,set]=useState(false);
  return <section className="concept-comparison" aria-label={block.title}>
    <header><h3>{block.title}</h3><RecallToggle active={active} set={set} label="遮住右栏"/></header>
    <table>
      <thead><tr>{block.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{block.rows.map(([term, meaning]) => <tr key={term}>
        <th scope="row"><InlineMath text={term}/></th>
        <td>{active ? <Recall name={term}><InlineMath text={meaning}/></Recall> : <InlineMath text={meaning}/>}</td>
      </tr>)}</tbody>
    </table>
  </section>;
}

type Review = NonNullable<ChapterData["review"]>;

export function Formulas({items}: {items: NonNullable<Review["formulas"]>}) {
  const [active, set] = useState(false);
  return <section>
    <header className="formula-title"><h2>公式与适用条件</h2>
      <RecallToggle active={active} set={set} label="遮住公式"/>
    </header>
    <div className="review-formulas">{items.map(({ name, tex, conditions }) => {
      const expression = <Equation tex={tex}/>;
      return <div key={name}>
        <div><h3>{name}</h3><p><InlineMath text={conditions}/></p></div>
        {active ? <Recall name={name}>{expression}</Recall> : expression}
      </div>;
    })}</div>
  </section>;
}

export function Practice({ chapter }: { chapter: ChapterData }) {
  const groups = chapter.review?.practice;
  if (!groups) return null;
  const numbers = new Map(chapter.questions.map(q => [q.id, q.number]));
  return <section>
    <h2>按题型练习</h2>
    {groups.map(group => <div className="review-method" key={group.title}>
      <h3>{group.title}</h3>
      <p><InlineMath text={group.method}/></p>
      <div>{group.questionIds.map(id => <a key={id} href={"#" + exercisePath(chapter.id,id)}>
        习题 {numbers.get(id)}<ArrowUpRight size={15}/>
      </a>)}</div>
    </div>)}
  </section>;
}

export function ReviewChecks({items}: {items: Review["checks"]}) {
  return <>{items.map(check => <details key={check.prompt}>
    <summary><InlineMath text={check.prompt}/></summary>
    <p><InlineMath text={check.answer}/></p>
  </details>)}</>;
}
