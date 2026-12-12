import { useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { InlineMath } from "./InlineMath";
import type { ContentBlock } from "./data";

function RecallToggle({active, set, label}: {active:boolean; set:(next:boolean)=>void; label:string}) {
  return <button className="recall-toggle" aria-pressed={active} onClick={()=>set(!active)}>
    {active?<Eye size={16}/>:<EyeOff size={16}/>}{active?"全部显示":label}
  </button>;
}

// Keep the original layout while recalling a column. Each cover opens independently.
export function Recall({children, name}: {children:ReactNode; name:string}) {
  const [open,setOpen]=useState(false);
  return <div className="recall-line" data-covered={!open || undefined}>
    <div aria-hidden={!open}>{children}</div>
    <button aria-label={(open?"重新遮住":"揭开")+name} aria-expanded={open} onClick={()=>setOpen(!open)}>
      {open?<EyeOff size={15}/>:<span>点击揭开</span>}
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

export function Formulas({items}: {items:{name:string; expression:ReactNode; conditions:ReactNode}[]}) {
  const [active,set]=useState(false);
  return <section>
    <header className="formula-title"><h2>公式与适用条件</h2>
      <RecallToggle active={active} set={set} label="遮住公式"/>
    </header>
    <div className="review-formulas">{items.map(item => (
      <div key={item.name}><div><h3>{item.name}</h3><p>{item.conditions}</p></div>
        {active ? <Recall name={item.name}>{item.expression}</Recall> : item.expression}
      </div>
    ))}</div>
  </section>;
}
