import { useRef, type PointerEvent } from "react";
import { ArrowUpRight, ScanLine } from "lucide-react";
import { designs, lookup } from "../chapters";

export function ChapterPlate({ chapter, ink = false,preview }: { chapter: string; ink?: boolean;preview?:string }) {
  const plan = designs.get(chapter)?.plan;
  const prefix = "read/" + chapter + "/";
  const area = preview?.startsWith(prefix) ? lookup(plan?.regions, preview.slice(prefix.length)) : undefined;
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
      <img src={plan.ink} width="960" height="590" alt="" draggable="false" loading="lazy"/>
      <img src={plan.solid} ref={solid} style={{clipPath:ink?"inset(0 100% 0 0)":"inset(0)"}} width="960" height="590" alt="" draggable="false" loading="lazy"/>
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
