import { beamReactions, exampleBeam } from "../mechanics";
import { useEffect, useRef } from "react";
import type { Plan } from "./plans";
import beam from "../plates/beam.webp";
import stage from "../plates/stage.webp";

const shots = import.meta.glob<string>("../plates/orbit/*.webp", { eager:true, import:"default" });
const photo={beam,stage};
const clamp=(x:number)=>Math.min(1,Math.max(x,0));
const ink="var(--ink)", blue="var(--board)", red="var(--vermilion)";
function Definitions() {
  return <defs>
    {[red,ink,blue].map((fill,i)=><marker id={"ptr"+i} key={i} refX="5.75" refY="3" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0L6 3L0 6Z" fill={fill} stroke="none"/>
    </marker>)}
  </defs>;
}

function Label({x,y,toX,toY,factor,children,color=ink}: {x:number;y:number;toX:number;toY:number;factor:number;children:string;color?:string}) {
  return <text className="flying-label" fill={color} textAnchor="middle"
    x={x+(toX-x)*factor} y={y+(toY-y)*factor}>{children}</text>;
}

// Projected pin locations in plates.py, in 720 × 440 screen units.
const left=360-3.44*720/9.5, right=720-left;
const { loadPositionMeters, spanMeters, loadNewtons } = exampleBeam;
const reactions = beamReactions(exampleBeam, loadPositionMeters);
const force = left + (right-left)*reactions.fraction;
function Loads({t}: {t:number}) {
  const a=clamp(t-1), b=clamp(t-2), c=clamp((t-3.1)*1.2), d=clamp((t-4.1)*1.15);
  return <>
    <g opacity={clamp((t-.7)*3.34)*(1-a)}>
      <g stroke={ink} strokeWidth="1.5" fill="none">
        <path d="M100 198V97H180M620 198V97H540"/>
        <circle cx="100" cy="198" r="30"/><circle cx="620" cy="198" r="30"/>
      </g>
      <text x="82" y="79">固定铰</text><text x="545" y="79">滚支</text>
    </g>
    <g opacity={a}>
      <path d="M76 199H644" stroke={blue} strokeWidth="17"/>
      <path d="M99 182V135M273 182V135M621 182V135M99 145H621" stroke={ink} strokeWidth="1.4" fill="none"/>
      <text x="153" y="130">{loadPositionMeters} m</text><text x="418" y="130">{spanMeters-loadPositionMeters} m</text>
      <path d={'M'+force+' 48v136'} stroke={red} strokeWidth="5" markerEnd="url(#ptr0)"/>
      <circle cx={force} cy="199" r="10" fill={red} stroke="var(--on-solid, white)" strokeWidth="3"/>
      <text x={force+20} y="81" fill="var(--force-label, #b5330d)">{loadNewtons} N</text>
      {[left,right].map((x,i)=><g key={x}>
        <circle cx={x} cy="199" r="8" fill="var(--on-solid, white)" stroke={ink} strokeWidth="3"/>
        <text x={x+(i?35:-55)} y="207">{i?"B":"A"}</text>
        <g opacity={b}>
          <path d={'M'+x+' '+(211+138*(i?reactions.right:reactions.left)/loadNewtons*b)+'V211'} stroke={ink} strokeWidth="4.5" markerEnd="url(#ptr1)"/>
        </g>
      </g>)}
      <g opacity={b}>
        <text x="125" y="260">{t<4.55?"Aᵧ":reactions.left+" N"}</text>
        <Label x={540} y={258} toX={175} toY={378} factor={c*(1-d)}>{t<4.55?"Bᵧ":reactions.right+" N"}</Label>
        <Label x={306} y={48} toX={388} toY={378} factor={c*(1-d)} color="var(--force-label, #b5330d)">P</Label>
      </g>
      <circle cx={left} cy="199" r={19+c*7} fill="none" stroke={red} strokeWidth="3" strokeDasharray="4 5" opacity={c}/>
      <g opacity={c*(1-d)}>
        <text className="math-line" x="205" y="378">× {spanMeters} m  −</text>
        <text className="math-line" x="416" y="378">× {loadPositionMeters} m = 0</text>
      </g>
      <text opacity={d} textAnchor="middle" className="math-line" x="360" y="385">{reactions.left} N + {reactions.right} N = {loadNewtons} N</text>
    </g>
  </>;
}

function Travel({t}:{t:number}) {
  const a=clamp(t-1), b=clamp(t-2), c=clamp(t-3), d=clamp(t-4);
  return <>
    <g opacity={clamp((t-.7)*3.34)*(1-a)}>
      <path d="M351 158V96H296M632 205V122H609" stroke={ink} fill="none" strokeWidth="2"/>
      <text x="240" y="80">工作台</text><text x="551" y="101">手轮</text>
    </g>
    <g opacity={a*(1-c)}>
      <path d="M58 272H614" stroke={ink} strokeWidth="6"/>
      <path d="M79 224H656" stroke={blue} strokeWidth="16"/>
      <path d="M128 224H584" stroke="var(--on-solid, white)" strokeDasharray="4 12" strokeDashoffset={-b*128} strokeWidth="14"/>
      <rect x="607" y="181" width="63" height="86" fill={ink}/>
      <path d="M616 155C695 118 717 285 659 295" stroke={red} strokeWidth="4" markerEnd="url(#ptr0)" fill="none"/>
      <g transform={'translate('+(-96+128*b)+' 0)'}>
        <rect x="254" y="129" width="204" height="51" fill={blue}/>
        <rect x="320" y="180" width="72" height="79" fill="var(--gold)"/>
        <path d="M292 99h127" stroke={red} strokeWidth="4" markerEnd="url(#ptr0)"/>
        <text x="320" y="72">进给</text>
      </g>
      <text x="360" y="361" className="math-line" textAnchor="middle">位移 = 转数 × 导程</text>
    </g>
    <g opacity={c}>
      <path d="M65 250H655M488 92V276" stroke={ink} strokeWidth="2" strokeDasharray="8 4"/>
      {Array.from({length:19},(_,i)=><path key={i} strokeWidth="2" stroke={ink} d={'M'+(68+30*i)+' 249v-'+(i%2===0?28:14)}/>)}
      <path d="M247 249V123" stroke={red} strokeWidth="4"/>
      <path d="M488 192H250" stroke={red} fill="none" markerEnd="url(#ptr0)" strokeWidth="4"/>
      <text x="247" y="109" textAnchor="middle" fill="var(--force-label, #b5330d)">实测 9.992</text><text x="488" y="70" textAnchor="middle">指令 10.000</text>
      <text x="360" y="300" textAnchor="middle">局部放大 · 单位 mm</text>
      <text opacity={d} className="math-line" x="360" y="390" textAnchor="middle">Δ = −0.008 mm = −8 μm</text>
    </g>
  </>;
}

export function Projection({plan,t}: {plan:Plan;t:number}) {
  const model=plan.model;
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
    cache.set(0,photo[model]);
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
  },[path,model]);
  useEffect(()=>{
    const i=Math.round(clamp(t*1.32)*20);
    requested.current=i;
    const cache=ready.current;
    let best=0;
    for(const key of cache.keys()) if(Math.abs(key-i)<Math.abs(best-i)) best=key;
    if (image.current && cache.get(best) && image.current.src!==cache.get(best)) image.current.src=cache.get(best)!;
  },[t]);
  return <div className="projection" style={{viewTransitionName:"specimen-"+model}}>
    <img ref={image} src={photo[model]} style={{opacity:1-clamp((t-.74)/.26)}} alt={plan.name+"三维模型"}/>
    <img src={shots[path+"line.webp"]} alt="" style={{opacity:clamp((t-.68)/.32)*(1-clamp((t-1.15)/.85))}}/>
    <svg viewBox="0 0 720 440" role="img" aria-label={plan.frames[Math.round(t)][1]}>
      <Definitions/>
      {model==="beam"?<Loads t={t}/>:<Travel t={t}/>}
    </svg>
  </div>;
}
