import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Blocks } from "../reading/Blocks";
import { assetUrl, type ContentBlock } from "../course/data";
import { type Guide, type Overlay, PlateOverlay } from "./solutionPlates";
import "./solution.css";

export type GuideState = {step:number; original:boolean; supplement?:boolean};
type Figure = Extract<ContentBlock,{type:"figure"}>;

// A solution figure may have a different viewBox from the question. Resolve
// image and marks together, and fall back to the question if they disagree.
export function solutionView(plan:Guide|undefined, items:ContentBlock[], state?:GuideState) {
  const extra=plan?.supplement;
  const block=extra && items[extra.block];
  const alternate=block?.type==="figure" && block.asset===extra?.asset &&
    extra.steps.length===plan?.steps.length ? block : undefined;
  const guide=state?.supplement && alternate ? extra : plan;
  return {
    alternate,
    overlay:guide && state && !state.original ? {guide,step:state.step} : undefined,
  };
}

export function Solution({figure, plan, items, state, set, alternate, overlay}: {
  figure?: Figure; plan?: Guide; items: ContentBlock[]; state?:GuideState; set:(state?:GuideState)=>void;
  alternate?:Figure; overlay?:Overlay;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const step = state?.step ?? 0;
  if(!figure || !plan || plan.steps[0]?.start !== 0 ||
    plan.steps.some((s,i) => s.start >= items.length || (i > 0 && s.start <= plan.steps[i-1].start))) {
    return <details><summary>查看分步解析</summary><Blocks items={items}/></details>;
  }
  function visit(next:number) {
    set({...state,step:next,original:false});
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
          {overlay && <PlateOverlay guide={overlay.guide} index={step}/>}
        </div>
        <div className="solution-nav">
          <button disabled={!step} aria-label="上一步图解" onClick={()=>visit(step-1)}><ChevronLeft size={17}/></button>
          <span aria-live="polite">{step+1} / {plan.steps.length}</span>
          <button disabled={step+1===plan.steps.length} aria-label="下一步图解" onClick={()=>visit(step+1)}><ChevronRight size={17}/></button>
          {alternate && <button className="solution-swap" onClick={()=>set({step,original:false,supplement:!state?.supplement})}>
            {state?.supplement?"看题图":"看补图"}
          </button>}
          <button aria-pressed={state?.original ?? false} onClick={()=>set({...state,step,original:!state?.original})}>{state?.original?"恢复辅助线":"对照原图"}</button>
        </div>
      </div>
      {plan.steps.map(({title,start},i)=><div className="solution-row" key={start} data-active={step===i||undefined}>
        <button onClick={()=>visit(i)} aria-pressed={step===i}><i>{String(i+1).padStart(2,"0")}</i>{title}</button>
        <Blocks items={items.slice(start,plan.steps[i+1]?.start)}/>
      </div>)}
      {plan.note && <small>{plan.note}</small>}
    </div>
  </details>;
}
