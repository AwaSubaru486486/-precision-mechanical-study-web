import { useState } from "react";
import { exampleBeam } from "../../experiments/mechanics";

export type Pivot = "A" | "B";

export function BeamEquation({position, pivot, setPivot, reaction}: {
  position:number; pivot:Pivot; setPivot:(point:Pivot)=>void; reaction:number;
}) {
  const [marked,mark] = useState("");
  const { spanMeters, loadNewtons } = exampleBeam;
  const a = pivot === "A";
  function variable(id:string,label:string,content:React.ReactNode) {
    return <button className="beam-symbol" data-part={id} aria-label={label} aria-pressed={marked === id}
      onClick={()=>mark(marked===id?"":id)}>{content}</button>;
  }
  return <div className="beam-solve" onKeyDown={e=>{if(e.key==="Escape")mark("")}}>
    <div role="group" aria-label="取矩点">
      {(["A","B"] as const).map(p=><button key={p} aria-pressed={p===pivot}
        onClick={()=>{setPivot(p);mark("");}}>对 {p} 取矩</button>)}
    </div>
    <div className="beam-terms">
      <div>{variable("reaction","所求反力",a?"Bᵧ":"Aᵧ")} = {variable("force","集中力 P","P")} · {variable("arm","载荷力臂",a?"x":"(L − x)")} / {variable("span","梁长 L","L")}</div>
      <span>{loadNewtons} × {(a?position:spanMeters-position).toFixed(1)} ÷ {spanMeters} = <b>{Math.round(reaction)} N</b></span>
    </div>
    <p>{pivot} 点反力通过取矩点，力臂为零。<span>点公式里的符号看对应位置。</span></p>
  </div>;
}
