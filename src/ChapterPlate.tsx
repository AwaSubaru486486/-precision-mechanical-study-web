import { useRef, type PointerEvent } from "react";
import { ArrowUpRight, ScanLine } from "lucide-react";
import stage from "./plates/stage.webp";
import stageInk from "./plates/stage-ink.webp";
import beam from "./plates/beam.webp";
import beamInk from "./plates/beam-ink.webp";
import { planFor } from "./studio/plans";

// Calibrated against both 960 × 590 chapter renders. The labels stay out of
// the metalwork while the selected outline follows the same image transform.
const regions: Record<string,[string,string,number,number]> = {
  "read/introduction/purpose":["手轮输入","M395 160a32 35 0 1 0 64 0a32 35 0 1 0-64 0",421,123],
  "read/introduction/requirements":["导向轴","M72 110L145 125V145L72 130ZM280 153L349 167V187L280 173Z",326,163],
  "read/introduction/process":["移动平台","M115 97L187 38 367 78 293 135 293 155 115 118Z",217,48],
  "read/statics/rigid-body":["梁身","M44 55L65 34 438 118 419 141 417 196 46 112Z",213,67],
  "read/statics/force-properties":["载荷作用点","M149 74a12 12 0 1 0 24 0a12 12 0 1 0-24 0",161,74],
  "read/statics/force-system":["取矩参考点","M43 90a23 23 0 1 0 46 0a23 23 0 1 0-46 0",66,90],
  "read/statics/free-body":["右侧滚支","M350 197L401 209 413 143 443 151 438 205 404 239 350 226Z",392,162],
  "read/statics/equilibrium":["两端支座","M31 125V86L53 61 91 68 94 135 63 158 31 150ZM352 197L367 142 408 142 443 155 438 205 405 240 350 226Z",387,151],
  "read/statics/friction":["滚子接触处","M344 217L389 234 444 199 457 218 403 251 336 233Z",399,228],
};

export function ChapterPlate({ chapter, ink = false,preview }: { chapter: string; ink?: boolean;preview?:string }) {
  const area = preview?.startsWith("read/"+chapter+"/") ? regions[preview] : undefined;
  const plan=planFor(chapter);
  const solid=useRef<HTMLImageElement>(null);
  const seam=useRef<HTMLElement>(null);
  const label=useRef<HTMLSpanElement>(null);
  const begin=useRef<number | null>(null);
  const dragged=useRef(false);
  const cut=useRef(ink?0:100);
  if (!plan) return null;
  const {model,name}=plan;
  const show=(value:number)=>{
    cut.current=value;
    solid.current!.style.clipPath="inset(0 "+(100-value)+"% 0 0)";
    const indicator=seam.current!;
    indicator.style.left=value+"%";
    indicator.style.opacity=value>0 && value<100?"1":"0";
    label.current!.textContent=value>=50?"看线稿":"看实物";
  };
  const gestures={
    onPointerDown(e:PointerEvent<HTMLElement>){
      if(!e.isPrimary || e.button!==0) return;
      begin.current=e.clientX;
      dragged.current=false;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e:PointerEvent<HTMLElement>){
      if(begin.current===null || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
      if(!dragged.current && Math.abs(e.clientX-begin.current)<5) return;
      dragged.current=true;
      const box=e.currentTarget.getBoundingClientRect();
      show(Math.max(0,Math.min(100,100*(e.clientX-box.left)/box.width)));
    },
    onLostPointerCapture(){begin.current=null;},
  };
  return <div className="plate">
    <a className="plate-art" href={"#lab/"+chapter} draggable={false} aria-label={"演示"+name+"，"+plan.subtitle}
      style={{viewTransitionName:"specimen-"+model}} {...gestures}
      onClick={e=>{if(e.detail && dragged.current)e.preventDefault();}}>
      <img src={model==="stage"?stageInk:beamInk} width="960" height="590" alt="" draggable="false" loading="lazy"/>
      <img src={model==="stage"?stage:beam} ref={solid} style={{clipPath:ink?"inset(0 100% 0 0)":"inset(0)"}} width="960" height="590" alt="" draggable="false" loading="lazy"/>
      {area && <svg className="plate-hint" key={preview} aria-hidden="true" viewBox="0 0 480 295">
        <path className="hint-area" d={area[1]}/>
        <path d={"M"+area[2]+" "+area[3]+"L324 25H349"}/>
        <circle cx={area[2]} cy={area[3]} r="5"/>
        <rect x="349" y="10" width="120" height="30" rx="5"/>
        <text x="409" y="31" textAnchor="middle">{area[0]}</text>
      </svg>}
    </a>
    <div className="plate-label">
      <a href={"#lab/"+chapter}>{name}演示<ArrowUpRight size={17}/></a>
      <button aria-label={name+"，切换实物与线稿"} {...gestures}
        onClick={e=>{if (!e.detail || !dragged.current) show(cut.current>=50?0:100);}}>
        <span aria-hidden="true" className="cut-track"><i ref={seam} style={{left:cut.current+"%",opacity:0}}/></span>
        <ScanLine size={16}/><span ref={label}>{ink?"看实物":"看线稿"}</span>
      </button>
    </div>
  </div>;
}
