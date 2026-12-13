import { useEffect, useRef } from "react";
import type { Scene } from "../chapters";

const shots = import.meta.glob<string>("../plates/orbit/*.webp", { eager:true, import:"default" });
const clamp=(x:number)=>Math.min(1,Math.max(x,0));
const ink="var(--ink)", blue="var(--board)", red="var(--vermilion)";
function Definitions() {
  return <defs>
    {[red,ink,blue].map((fill,i)=><marker id={"ptr"+i} key={i} refX="5.75" refY="3" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0L6 3L0 6Z" fill={fill} stroke="none"/>
    </marker>)}
  </defs>;
}

export function Projection({plan,t}: {plan:Scene;t:number}) {
  const { model, solid, Diagram } = plan;
  const path='../plates/orbit/'+model+'-';
  const image=useRef<HTMLImageElement>(null);
  const requested=useRef(0);
  const ready=useRef(new Map<number,string>());
  useEffect(()=>{
    let disposed=false;
    // Only fetch motion frames for the chapter the reader explicitly opens.
    const stop=matchMedia("(prefers-reduced-motion:reduce)").matches;
    const order=stop?[20]:[20,5,10,15,...Array.from({length:20},(_,i)=>i+1).filter(n=>n%5)];
    const cache=ready.current;
    cache.set(0,solid);
    for (const i of order) {
      const next = new Image();
      next.src=shots[path+String(i).padStart(2,"0")+".webp"];
      next.decode().then(()=>{
        if(disposed) return;
        cache.set(i,next.src);
        if (requested.current===i && image.current) image.current.src=next.src;
      }).catch(()=>{ /* The original plate and registered lines still work independently. */ });
    }
    return ()=>{ disposed=true; cache.clear(); };
  },[path,solid]);
  useEffect(()=>{
    const i=Math.round(clamp(t*1.32)*20);
    requested.current=i;
    const cache=ready.current;
    let best=0;
    for(const key of cache.keys()) if(Math.abs(key-i)<Math.abs(best-i)) best=key;
    if (image.current && cache.get(best) && image.current.src!==cache.get(best)) image.current.src=cache.get(best)!;
  },[t]);
  return <div className="projection" style={{viewTransitionName:"specimen-"+model}}>
    <img ref={image} src={solid} style={{opacity:1-clamp((t-.74)/.26)}} alt={plan.name+"三维模型"}/>
    <img src={shots[path+"line.webp"]} alt="" style={{opacity:clamp((t-.68)/.32)*(1-clamp((t-1.15)/.85))}}/>
    <svg viewBox="0 0 720 440" role="img" aria-label={plan.frames[Math.round(t)][1]}>
      <Definitions/>
      <Diagram t={t}/>
    </svg>
  </div>;
}
