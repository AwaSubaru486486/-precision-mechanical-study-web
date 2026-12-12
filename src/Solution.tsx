import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Blocks } from "./Blocks";
import { assetUrl, type ContentBlock } from "./data";
import { plateFor, PlateOverlay } from "./solutionPlates";
import "./solution.css";

export type GuideState = {step:number; original:boolean};
type Figure = Extract<ContentBlock,{type:"figure"}>;

export function Solution({figure, items, state, set}: {
  figure?: Figure; items: ContentBlock[]; state?:GuideState; set:(state?:GuideState)=>void;
}) {
  const plan = figure && plateFor(figure.asset);
  const bar = useRef<HTMLDivElement>(null);
  const step = state?.step ?? 0;
  if(!figure || !plan || plan.steps.some(s=>s.start>=items.length)) {
    return <details><summary>查看分步解析</summary><Blocks items={items}/></details>;
  }
  function visit(next:number) {
    set({step:next,original:false});
    const row = bar.current?.parentElement?.querySelectorAll<HTMLElement>(".solution-row")[next];
    if(!bar.current || !row) return;
    const b = bar.current.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    if(r.top<b.bottom || r.bottom>innerHeight-16) {
      const offset = Math.max(b.height+16,Math.min(b.bottom+8,innerHeight*.46));
      window.scrollBy({top:r.top-offset,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"});
    }
  }
  return <details className="solution-guide" onToggle={e=>set(e.currentTarget.open?{step:0,original:false}:undefined)}>
    <summary>查看分步解析</summary>
    <div className="solution-paper">
      <div className="solution-bar" ref={bar}>
        <div className="solution-mobile">
          <img src={assetUrl(figure.asset)} alt={figure.alt}/>
          {state && !state.original && <PlateOverlay guide={plan} index={step}/>}
        </div>
        <div className="solution-nav">
          <button disabled={!step} aria-label="上一步图解" onClick={()=>visit(step-1)}><ChevronLeft size={17}/></button>
          <span aria-live="polite">{step+1} / {plan.steps.length}</span>
          <button disabled={step+1===plan.steps.length} aria-label="下一步图解" onClick={()=>visit(step+1)}><ChevronRight size={17}/></button>
          <button aria-pressed={state?.original ?? false} onClick={()=>set({step,original:!state?.original})}>{state?.original?"恢复辅助线":"对照原图"}</button>
        </div>
      </div>
      {plan.steps.map(({title,start},i)=><div className="solution-row" key={start} data-active={step===i||undefined}>
        <button onClick={()=>visit(i)} aria-pressed={step===i}><i>0{i+1}</i>{title}</button>
        <Blocks items={items.slice(start,plan.steps[i+1]?.start)}/>
      </div>)}
      <small>箭头表示受力或转动方向，长度不表示大小。</small>
    </div>
  </details>;
}
