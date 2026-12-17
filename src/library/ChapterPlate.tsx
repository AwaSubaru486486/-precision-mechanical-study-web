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
  const begin=useRef<{x:number; left:number; width:number; track:number; from:number} | null>(null);
  const dragged=useRef(false);
  const cut=useRef(ink?0:100);
  if (!plan) return null;
  const {model,name}=plan;
  const show=(value:number)=>{
    const indicator=seam.current!;
    const start=begin.current;
    // While dragging, move only the hairline and the registered clip. Commit
    // its percentage on release so the next resize retains the same cut.
    if (start) indicator.style.transform=`translateX(${(value-start.from)*start.track/100}px)`;
    else indicator.style.left=value+"%";
    if ((cut.current>=50)!==(value>=50)) label.current!.textContent=value>=50?"看线稿":"看实物";
    cut.current=value;
    solid.current!.style.clipPath="inset(0 "+(100-value)+"% 0 0)";
    indicator.style.opacity=value>0 && value<100?"1":"0";
  };
  const gestures={
    onPointerDown(e:PointerEvent<HTMLElement>){
      if(!e.isPrimary || e.button!==0) return;
      const {left,width}=e.currentTarget.getBoundingClientRect();
      begin.current={x:e.clientX,left,width,track:seam.current!.parentElement!.clientWidth,from:cut.current};
      dragged.current=false;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e:PointerEvent<HTMLElement>){
      const start=begin.current;
      if(!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
      if(!dragged.current && Math.abs(e.clientX-start.x)<5) return;
      dragged.current=true;
      show(Math.max(0,Math.min(100,100*(e.clientX-start.left)/start.width)));
    },
    onLostPointerCapture(){
      begin.current=null;
      const indicator=seam.current!;
      indicator.style.left=cut.current+"%";
      indicator.style.transform="";
    },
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
        <span aria-hidden="true" className="cut-track"><i ref={seam} style={{left:ink?"0%":"100%",opacity:0}}/></span>
        <ScanLine size={16}/><span ref={label}>{ink?"看实物":"看线稿"}</span>
      </button>
    </div>
  </div>;
}
