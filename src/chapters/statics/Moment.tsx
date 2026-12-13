import { Digits } from "../../experiments/Digits";
import { useRef, useState, type PointerEvent } from "react";
import { RotateCcw, ChevronDown } from "lucide-react";
import "./moment.css";

const symbols = {
  M:"力矩描述转动趋势。取逆时针为正，图中向下的力在 O 右侧，产生顺时针力矩。",
  F:"F 是力的大小。竖直拖动箭尾，力臂不变，力矩的大小随力成正比变化。",
  d:"d 是矩心到力的作用线的垂距。横拖作用点，直到作用线穿过 O，看看力矩还剩多少。",
};
type Part = keyof typeof symbols;
const signed=(tenths:number) => (tenths<0?"−":tenths>0?"+":"")+Math.abs(tenths/10).toFixed(1);

// With 10 N and 1 cm detents, all moments are integer tenths of N·m.
export function Moment() {
  const [part,select]=useState<Part>("d");
  const [force,setForce]=useState(40);
  const [cm,setCm]=useState(30);
  const svg=useRef<SVGSVGElement>(null);
  const moment=-force*cm/10;
  const x=82+cm*8;
  const y=160-force*1.15;
  const arm=(cm/100).toFixed(2);
  const negativeForce=<Digits columns={4}>{"−"+force}</Digits>;
  const torque=<Digits columns={5}>{signed(moment)}</Digits>;
  const total=<Digits columns={5}>{signed(moment+50)}</Digits>;
  function move(e:PointerEvent<SVGGElement>, which:"F"|"d"){
    if(!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const matrix=svg.current?.getScreenCTM();
    if (!matrix) return;
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    if(which==="F") setForce(Math.min(100,Math.max(10,Math.round((160-pt.y)/11.5)*10)));
    else setCm(Math.min(50, Math.max(0,Math.round((pt.x-82)/8))));
  }
  function drag(which:"F"|"d"){
    return {
      onPointerDown(e:PointerEvent<SVGGElement>){
        if(e.isPrimary && e.button===0) {
          e.currentTarget.setPointerCapture(e.pointerId);
          select(which);
        }
      },
      onPointerMove(e:PointerEvent<SVGGElement>){move(e,which);},
    };
  }
  function symbol(n:Part){
    return <button aria-pressed={n===part} aria-label={{F:"力 F",M:"力矩 M",d:"力臂 d"}[n]} onClick={()=>select(n)}>{n}</button>;
  }
  return <section className="moment" data-part={part} aria-label="力矩实验">
    <header><h3>改变力，还是改变力臂？</h3>
      <button onClick={()=>{setForce(40);setCm(30);select("d");}}><RotateCcw size={15}/>复位</button>
    </header>
    <div className="moment-focus">
      <div className="moment-formula">|{symbol("M")}| = {symbol("F")}·{symbol("d")}</div>
      <output aria-label="对 O 的力矩"><small>M<sub>O</sub> = </small>{torque}<small> N·m</small></output>
    </div>
    <svg ref={svg} viewBox="0 0 560 278" role="img" aria-label={"力 "+force+" 牛，力臂 "+cm+" 厘米，关于 O 的力矩为 "+moment/10+" 牛米"}>
      <path d="M82 33V249M82 175H488" stroke="currentColor" strokeDasharray="9 5 2 5"/>
      <rect x="60" y="164" width="435" height="26" rx="3" fill="var(--board)"/>
      {Array.from({length:51},(_,i)=><path key={i} d={'M'+(82+8*i)+' 190v-'+(i%5?6:15)} stroke="var(--on-solid, white)"/>)}
      <circle cx="82" cy="177" r="12" stroke="var(--ink)" strokeWidth="3" fill="var(--paper)"/>
      <text x="51" y="219" style={{font:"italic 25px var(--serif)"}}>O</text>
      <g className="rotor" opacity={moment===0?0:1}>
        <path d="M38 205A52 52 0 0 1 59 130" fill="none" stroke="currentColor" strokeWidth="4"/>
        <path d="M48 125L71 124L55 142Z" fill="currentColor"/>
      </g>
      <g className="moment-d">
        <path d={'M82 221V245M82 234H'+x+'M'+x+' 208V245'} stroke="currentColor" strokeWidth="2"/>
        <text x="282" y="269" textAnchor="middle">d = {arm} m</text>
      </g>
      <text x="215" y="22" className="moment-F">F = <tspan x="311" textAnchor="end">{force}</tspan><tspan x="311"> N</tspan></text>
      <g transform={'translate('+x+' 0)'}>
        <path d="M0 31V235" stroke="var(--vermilion)" strokeWidth="1.5" strokeDasharray="4 4"/>
        <g {...drag("F")} className="moment-F">
          <path d={'M0 '+y+'V153'} stroke="currentColor" strokeWidth="5"/>
          <path d="M-10 146L0 164L10 146Z" fill="currentColor"/>
          <circle cy={y} r="9" fill="var(--paper)" stroke="currentColor" strokeWidth="4"/>
          <circle cy={y} r="33" fill="transparent"/>
        </g>
        <g {...drag("d")} className="moment-handle">
          <circle cy="177" r="14" fill="var(--vermilion)" stroke="var(--on-solid, #fff)" strokeWidth="3"/>
          <path d="M-3 172v10M3 172v10" stroke="var(--on-solid, white)" strokeWidth="2"/>
          <rect x="-34" y="157" width="68" height="60" fill="transparent"/>
        </g>
      </g>
    </svg>
    <div className="moment-dials">
      <label className="dial">力 F<input aria-label="力的大小" type="range" min="10" max="100" step="10" value={force}
        onFocus={()=>select("F")} onChange={e=>{select("F");setForce(e.target.valueAsNumber);}}/></label>
      <label className="dial">力臂 d<input aria-label="力臂厘米数" type="range" min="0" max="50" value={cm}
        onFocus={()=>select("d")} onChange={e=>{select("d");setCm(e.target.valueAsNumber);}}/></label>
    </div>
    <p key={part}>{!moment && part==="M"?"力的作用线穿过 O，垂距为零。此时力仍存在，对 O 的力矩却为零。":symbols[part]}</p>
    <details><summary>再加一个逆时针的 5 N·m 力偶<ChevronDown size={18}/></summary>
      <ol>
        <li>先算力对 O 的矩，向下的分力取负。<b>{negativeForce} × {arm} = {torque} N·m</b></li>
        <li>再加已有力偶，力偶矩无需再乘力臂。<b>{torque} + 5 = {total} N·m</b></li>
        <li>让等效的向下合力产生同样的总矩，向右为正。<b>x = {total} ÷ ({negativeForce}) <Digits columns={1}>{50000%force===0?"=":"≈"}</Digits> <span className="distance"><Digits columns={7}>{Number((-(moment+50)/(force*10)).toFixed(4))}</Digits> m</span></b>
          {moment+50===0?"合力的作用线穿过 O。":moment+50>0?"负号说明合力移到了 O 的左侧。":"合力仍在 O 的右侧，比原来更靠近 O。"}</li>
      </ol>
    </details>
  </section>;
}
