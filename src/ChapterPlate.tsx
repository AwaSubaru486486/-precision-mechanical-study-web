import { useRef, type PointerEvent } from "react";
import { ArrowUpRight, ScanLine } from "lucide-react";
import stage from "./plates/stage.webp";
import stageInk from "./plates/stage-ink.webp";
import beam from "./plates/beam.webp";
import beamInk from "./plates/beam-ink.webp";
import { planFor } from "./studio/plans";

export function ChapterPlate({ chapter, ink = false }: { chapter: string; ink?: boolean }) {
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
