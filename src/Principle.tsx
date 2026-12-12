import { BeamEquation, type Pivot } from "./BeamEquation";
import { Digits } from "./Digits";
import { beamReactions, direction, exampleBeam, inclineForces } from "./mechanics";
import { trials, type Trial } from "./studio/trials";
import { Moment } from "./studio/Moment";
import { Forecast } from "./studio/Forecast";
import { createContext, useContext, useState, type ComponentType, type PointerEvent, type ReactNode } from "react";
import { ArrowRight, ArrowLeftRight, DraftingCompass, MoveHorizontal, Pin, X } from "lucide-react";
import "./principle.css";

const ink = "var(--ink)", blue = "var(--board)", hot = "var(--signal)", paper = "var(--paper)";
const sequence = (n: number) => Array.from({length:n}, (_,i) => i);

// Reuse the drawing for the tracing. Only the live sheet defines markers and controls.
const Layer = createContext<"solo" | "current" | "reference">("solo");

function Board({ children, result, control, record = result }: {
  children: ReactNode; result: ReactNode; control: ReactNode; record?: ReactNode;
}) {
  const layer = useContext(Layer);
  if (layer === "reference") return <>
    <svg viewBox="0 0 440 212" fill="none" stroke={ink} aria-hidden="true">{children}</svg>
    <div className="tracing-value"><span>定格</span><div>{record}</div></div>
  </>;
  return <div className="principle" role="group" aria-label="动手验证">
    <svg viewBox="0 0 440 212" fill="none" stroke={ink} aria-hidden="true">
      <defs>
        <clipPath id="thread"><path d="M78 112H334V134H78Z"/></clipPath>
        <pattern id="section-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <path stroke={blue} d="M0 0v6" strokeWidth="2"/>
        </pattern>
        {[hot,ink].map((color,i)=><marker key={i} id={i?"axis-tip":"force-tip"} markerWidth="5" markerHeight="5" refX="4.85" refY="2.5" orient="auto-start-reverse">
          <path fill={color} stroke="none" d="M0 0 5 2.5 0 5Z"/>
        </marker>)}
      </defs>
      {children}
    </svg>
    <div className="experiment-line">{control}<output>{layer === "current" && <span className="live-label">当前 </span>}{result}</output></div>
  </div>;
}

type Setting = { value: number; set: (n: number) => void };
type DialProps = Setting & { name: string; min: number; max: number; step?: number; unit: string };
function Dial({ name, min, max, step=1, value, set, unit }: DialProps) {
  return <label className="dial">
    <span>{name}</span>
    <input type="range" min={min} max={max} step={step} value={value}
      aria-label={name} aria-valuetext={value+unit} onChange={e => set(e.target.valueAsNumber)}/>
  </label>;
}

function Switch({ action, run }: { action: string; run: () => void }) {
  return <button className="switch-drawing" onClick={run}>{action}<ArrowRight size={17}/></button>;
}

function Screw({value, set}: Setting) {
  // Schematic single-start lead screw. One revolution advances the nut by one pitch.
  const dx = 20*value;
  return <Board control={<Dial {...{value,set}} name="转动手轮" min={0} max={6} step={.05} unit=" 圈"/>}
    result={<>{value.toFixed(2)} 圈 · {value.toFixed(2)} 个导程</>}>
    <path d="M6 123H434" strokeDasharray="20 4 2 4" opacity=".6"/>
    <path fill={ink} d="M26 173H375V186H26Z"/>
    <path d="M27 187H375V197H27Z" fill="url(#section-hatch)" stroke="none"/>
    <path d="M46 152H358V160H46Z" fill={paper}/>
    <path d="M45 112H361V134H45Z" fill={paper}/>
    <g clipPath="url(#thread)" stroke={blue} strokeWidth="8">
      {sequence(16).map(i=><path key={i} d={'M'+(40+20*i+dx%20)+' 108l-10 30'}/>)}
    </g>
    {[46,322].map(x=><g key={x} transform={'translate('+x+' 0)'}>
      <path d="M0 173V92L8 84H23L31 92V173Z" fill={blue} stroke={blue}/>
      <circle cx="15" cy="123" r="5" fill={paper}/>
    </g>)}
    <g transform={'translate('+dx+' 0)'}>
      <path fill={ink} d="M122 73H162V150H122Z"/>
      <rect x="106" y="141" width="72" height="27" fill={paper}/>
      <rect x="87" y="51" width="110" height="25" fill={blue} stroke={blue}/>
      <path d="M96 59h92M96 66h92" stroke={paper} strokeWidth="1.5"/>
      <path stroke={hot} strokeWidth="2" d="M142 47V21H190" markerEnd="url(#force-tip)"/>
      <circle cx="142" cy="50" r="6" stroke="none" fill={hot}/>
    </g>
    <rect x="358" y="81" width="40" height="84" rx="5" fill={blue} stroke="none"/>
    {sequence(24).map(i=>{
      const a = Math.PI*2*(i/24-value);
      return Math.cos(a)>0 && <path key={i} d={'M362 '+(123+39*Math.sin(a))+'h32'} stroke={paper} strokeWidth={i===0?5:1.3} strokeOpacity={i===0?1:.85}/>;
    })}
    <path d="M375 57C421 57 428 171 401 183" stroke={hot} strokeWidth="2.5" markerEnd="url(#force-tip)"/>
    <text x="393" y="36" textAnchor="middle">输入</text>
    <text x={198+dx} y="27">输出</text>
  </Board>;
}

function ErrorScale({value,set}: Setting) {
  const x = 220+value*14;
  return <Board control={<Dial {...{value,set}} name="调整偏差" min={-12} max={12} unit=" 微米" />}
    result={<>误差 <Digits columns={3}>{(value>0?"+":"")+value}</Digits> μm</>}>
    <text x="220" y="26" textAnchor="middle">指令 10.000 mm</text>
    <path d="M220 34V42M220 67V151" strokeDasharray="5 4"/>
    <path d="M24 104H416" strokeWidth="2"/>
    {sequence(27).map(i=><g transform={'translate('+(38+14*i)+' 104)'} key={i}>
      <path d={'M0 0v-'+((i-13)%5 ? 16 : 36)} strokeWidth={(i-13)%5?1:2}/>
      {(i-13)%5===0 && <text textAnchor="middle" y="-45">{i-13}</text>}
    </g>)}
    <path d={'M220 115H'+x} stroke={hot} strokeWidth="5"/>
    <g transform={'translate('+x+' 105)'}>
      <path d="M0 0L-10 24H10Z" fill={hot} stroke="none"/>
      <path d="M0 24V43" stroke={hot} strokeWidth="2"/>
    </g>
    <text x="243" y="195" className="display-value" textAnchor="end">{(10+value/1000).toFixed(3)}<tspan x="243" textAnchor="start"> mm</tspan></text>
  </Board>;
}

const steps = [["调查与决策","确定验收指标"],["研究与设计","完成计算与图纸"],["试制与试验","检验样机偏差"],["投产与反馈","修正设计"]];
function Iteration({ value, set }: Setting) {
  return <Board control={<Switch action={value===3?"回到任务书":"下一阶段"} run={()=>set((value+1)%4)}/>}
    result={steps[value][1]}>
    <g transform="translate(118 106)">
      {sequence(60).map(i=><path key={i} transform={'rotate('+i*6+')'} d={'M0 -98v'+(i%15?7:17)} stroke={blue}/>)}
      <circle r="71" strokeWidth="13" stroke={blue}/>
      <g style={{transform:'rotate('+90*value+'deg)'}} className="rotate-step">
        <circle cy="-71" r="13" stroke={paper} strokeWidth="3" fill={hot}/>
      </g>
      <text y="26" textAnchor="middle" className="display-value step-number">0{value+1}</text>
    </g>
    {steps.map(([stage],i)=><g transform={'translate(270 '+(44+i*42)+')'} key={stage}>
      <text className={i===value?'active-label':''}>{stage}</text>
      {i===value && <circle cx="-20" cy="-6" r="6" stroke="none" fill={hot}/>}
    </g>)}
  </Board>;
}

function Cantilever({ value, set }: Setting) {
  // End-loaded cantilever, proportional to x²(3L−x), in cubic Bézier form.
  return <Board control={<Switch action={value?"按刚体看":"观察变形"} run={()=>set(1-value)}/>}
    result={value?"弹性梁 · 挠度已放大":"刚体 · 忽略变形"}>
    <path d="M44 43H65V180H44" fill="url(#section-hatch)" stroke="none"/>
    <path d="M65 43V180" strokeWidth="3"/>
    <path d="M65 90H386" strokeDasharray="6 5"/>
    {sequence(11).map(i=><path key={i} d={'M65 90C170 90 275 '+(90+i*2.8)+' 380 '+(90+i*5.6)}
      stroke={blue} opacity={value?1-i*.08:0} className="deflection" style={{transitionDelay:(value?i:10-i)*16+'ms'}}/>)}
    <path d={value?"M65 90C170 90 275 118 380 146":"M65 90C170 90 275 90 380 90"} stroke={blue} className="elastic-axis"
      strokeWidth="16"/>
    <g className="beam-load" style={{transform:'translateY('+value*56+'px)'}}>
      <path d="M380 14V79" markerEnd="url(#force-tip)" stroke={hot} strokeWidth="3"/>
      <circle cx="380" cy="90" r="8" stroke="none" fill={hot}/>
      <text x="394" y="35" className="variable">F</text>
    </g>
    <text x="78" y="185">固定端</text>
    <text x="380" y="185" textAnchor="middle">自由端</text>
  </Board>;
}

function Projection({value,set}: Setting) {
  const { x: cx, y: sy } = direction(value);
  const x = 212+158*cx, y = 189-158*sy;
  return <Board control={<Dial {...{value,set}} name="改变方向" min={0} max={180} unit="°"/>}
    result={<>θ = <Digits columns={3}>{value}</Digits>°</>}
    record={<><Digits columns={3}>{value}</Digits>°　Fₓ / F = <Digits columns={5}>{cx.toFixed(2)}</Digits>　Fᵧ / F = {sy.toFixed(2)}</>}>
    <path d="M16 189H405M212 203V12" strokeWidth="1.5" markerEnd="url(#axis-tip)"/>
    <text x="413" y="196" className="variable">x</text><text x="222" y="22" className="variable">y</text>
    <path d={'M212 '+y+'H'+x+'V189'} stroke={blue} strokeDasharray="4 4"/>
    <path d={'M212 '+y+'V189H'+x} stroke={blue} strokeWidth="5"/>
    <path d={'M256 189A44 44 0 0 0 '+(212+44*cx)+' '+(189-44*sy)} stroke={hot} strokeWidth="2"/>
    <path d={'M212 189L'+x+' '+y} stroke={ink} strokeWidth="3" markerEnd="url(#axis-tip)"/>
    <circle cx={x} cy={y} r="5" fill={hot} stroke="none"/>
    <text x="18" y="24">Fₓ / F = <tspan x="130" textAnchor="end">{cx.toFixed(2)}</tspan></text>
    <text x="317" y="24">Fᵧ / F = {sy.toFixed(2)}</text>
  </Board>;
}

function Translation({value,set}: Setting) {
  return <Board control={<Switch action={value?"还原作用点":"把力移到 O"} run={()=>set(1-value)}/>}
    result={value?"附加力偶 −12 N·m":"力臂 0.30 m"}>
    <path d="M33 125H406" stroke={blue} strokeWidth="15"/>
    <path d="M92 109V184M344 109V184M92 175H344" strokeWidth="1"/>
    <text x="218" y="164" textAnchor="middle">0.30 m</text>
    <text x="62" y="152" className="variable">O</text>
    <circle cx="92" cy="125" r="6" fill={paper}/>
    <g className="move-force" style={{transform:'translateX('+(-252*value)+'px)'}}>
      <path d="M344 22V114" strokeWidth="4" stroke={hot} markerEnd="url(#force-tip)"/>
      <circle cx="344" cy="125" r="6" stroke="none" fill={hot}/>
      <text x="358" y="37">40 N</text>
    </g>
    <g className="move-force" opacity={value}>
      <path d="M36 142A59 59 0 1 1 148 143" stroke={ink} strokeWidth="3" markerEnd="url(#axis-tip)"/>
      <text x="184" y="78" className="variable">−12 N·m</text>
    </g>
  </Board>;
}

function Support({x, roller}: {x:number; roller?: boolean}) {
  return <g transform={'translate('+x+' 102)'}>
    <path d="M0 0l-26 39h52Z" strokeWidth="2" fill={paper}/>
    <circle r="7" fill={paper} strokeWidth="2"/>
    {roller && [-17,0,17].map(n=><circle key={n} cx={n} cy="47" r="7" strokeWidth="2"/>)}
    <g transform={'translate(0 '+(roller?55:39)+')'}>
      <path d="M-38 0H38" strokeWidth="2"/>
      <rect x="-38" width="76" height="12" fill="url(#section-hatch)" stroke="none"/>
    </g>
  </g>;
}

function Reaction({x,force}: {x:number;force:number}) {
  return <g transform={'translate('+x+' 102)'}>
    {force>0 && <path d={'M0 '+(force*.6)+'V0'} strokeWidth={Math.min(3.4,force*.1)} stroke={ink} markerEnd="url(#axis-tip)"/>}
    <text x="8" y="103" textAnchor="end" className="reaction-value">{Number(force.toFixed(1))}<tspan x="8" textAnchor="start"> N</tspan></text>
  </g>;
}

function Beam({ value, set, balance }: Setting & {balance:boolean}) {
  const { spanMeters, loadNewtons, loadPositionMeters } = exampleBeam;
  const [pivot, setPivot] = useState<Pivot>("A");
  const live = useContext(Layer) !== "reference" && balance;
  const arm = balance ? value : loadPositionMeters;
  const { fraction, left, right } = beamReactions(exampleBeam, arm);
  const x = 58 + fraction * 324;
  const origin = pivot === "A" ? 58 : 382;
  const distance = pivot === "A" ? arm : spanMeters-arm;
  const control = balance
    ? <label className="beam-handle"><MoveHorizontal size={18}/>移动载荷
      <input type="range" aria-label="移动载荷" aria-valuetext={'距 A '+arm+' 米，A 点 '+Math.round(left)+' 牛，B 点 '+Math.round(right)+' 牛'}
        min="0" max={spanMeters} step=".1" value={arm} onChange={e=>set(e.target.valueAsNumber)}/>
      </label>
    : <Switch action={value?"放回支座":"用反力替换支座"} run={()=>set(1-value)}/>;
  // The input spans the actual diagram. Convert pointer coordinates to the 6 m span.
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!balance || !e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r=e.currentTarget.querySelector("svg")!.getBoundingClientRect();
    const pos=((e.clientX-r.left)/r.width*440-58)/324*spanMeters;
    set(Math.max(0, Math.min(spanMeters, Math.round(pos*10)/10)));
  }
  return <><div data-pivot={pivot} className={balance?"beam-direct":undefined}
    onPointerDown={e=>{
      if (!balance || !e.isPrimary || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      move(e);
    }} onPointerMove={move}>
    <Board control={control} result={balance?'距 A '+arm.toFixed(1)+' / '+spanMeters+' m':'跨度 '+spanMeters+' m'}
      record={balance
        ? <>{arm.toFixed(1)} m　Aᵧ <Digits columns={3}>{Math.round(left)}</Digits> N　Bᵧ <Digits columns={3}>{Math.round(right)}</Digits> N</>
        : value ? "支座反力" : "原始支座"}>
      <path d="M58 95H382" stroke={blue} strokeWidth="14"/>
      {sequence(31).map(i=><path d={'M'+(58+i*10.8)+' 88v'+(i%5?4:8)} key={i} stroke={paper}/>)}
      <text x="22" y="103" className="variable">A</text>
      <text x="400" y="103" className="variable">B</text>
      {!balance && <g className="support-pair" opacity={1-value}><Support x={58}/><Support x={382} roller/></g>}
      <g className="support-pair" opacity={balance?1:value}>
        <Reaction x={58} force={left}/><Reaction x={382} force={right}/>
      </g>
      {live && <>
        <g className="beam-dimension beam-arm" stroke={hot}>
          <path d={'M'+origin+' 33v11m0-5H'+x+'m0-6v11'} strokeWidth="1.6"/>
          <path d={'M'+origin+' 46V83'} strokeDasharray="3 3"/>
          <text x={(origin+x)/2} y="25" textAnchor="middle">{pivot==="A"?"x":"L − x"} = {distance.toFixed(1)} m</text>
        </g>
        <g className="beam-dimension beam-span" stroke={blue}>
          <path d="M58 122V134M58 128H382M382 122V134"/>
          <rect x="173" y="114" width="94" height="28" fill={paper} stroke="none"/>
          <text x="220" y="134" textAnchor="middle">L = {spanMeters} m</text>
        </g>
        <circle cx={pivot==="A"?30:410} cy="95" r="19" stroke={blue} strokeWidth="1.2" fill={blue} fillOpacity=".09"/>
      </>}
      <g className="beam-force">
      <text x={live?(x>220?x-15:x+15):220} y={live?68:24}
        textAnchor={live?(x>220?"end":"start"):"middle"} className="load-title">{loadNewtons} N</text>
      {!balance && <path d={'M220 30V37H'+x} stroke={hot}/>}
      <g transform={'translate('+x+' 0)'}>
        <path d={balance?"M0 44V83":"M0 37V83"} stroke={hot} strokeWidth="4" markerEnd="url(#force-tip)"/>
        {balance && <circle cy="95" r="18" fill={hot} fillOpacity=".15" stroke={hot} strokeDasharray="2 3"/>}
        <circle cy="95" r="8" fill={hot} stroke={paper} strokeWidth="2"/>
      </g>
      </g>
      {!balance && !value && <><text x="58" y="191" textAnchor="middle">固定铰</text>
        <text x="382" y="191" textAnchor="middle">滚支</text></>}
    </Board>
  </div>
    {live && <BeamEquation position={arm} pivot={pivot} setPivot={setPivot} reaction={pivot==="A"?right:left}/>}
  </>;
}

function Incline({value,set}: Setting) {
  const { demand, limit, safe } = inclineForces(value);
  return <Board control={<Dial {...{value,set}} name="抬高斜面" min={0} max={30} step={.1} unit="°"/>}
    result={<><Digits columns={4}>{value.toFixed(1)}</Digits>° · {safe?"能静止":"将下滑"}</>}
    record={<><Digits columns={4}>{value.toFixed(1)}</Digits>°　所需 <Digits columns={5}>{demand.toFixed(2)}</Digits> N　上限 {limit.toFixed(2)} N</>}>
    <path d="M12 162H248" strokeDasharray="8 4"/>
    <g transform={'translate(14 162) rotate('+(-value)+')'}>
      <path d="M0 0H228" stroke={blue} strokeWidth="4"/>
      <rect width="228" height="11" y="2" fill="url(#section-hatch)" stroke="none"/>
      <path d="M72 -2V-58H156V-2Z" fill={blue} stroke="none"/>
      <g transform={'translate(114 -30) rotate('+value+')'}>
        <path d="M0 0V68" stroke={hot} strokeWidth="3" markerEnd="url(#force-tip)"/>
        <circle r="5" fill={hot} stroke={paper}/>
      </g>
    </g>
    <text x="14" y="29">重 100 N</text>
    <text x="258" y="63">所需 <tspan x="353" textAnchor="end">{demand.toFixed(2)}</tspan><tspan x="353"> N</tspan></text>
    <text x="258" y="141">上限 <tspan x="353" textAnchor="end">{limit.toFixed(2)}</tspan><tspan x="353"> N</tspan></text>
    <path d={'M258 86h'+demand*3.4} strokeWidth="14" stroke={safe?blue:hot}/>
    <path d={'M258 164h'+limit*3.4} strokeWidth="14" stroke={ink}/>
    <path d={'M'+(258+limit*3.4)+' 73v45m0 34v24'} strokeDasharray="3 3"/>
  </Board>;
}

type Experiment = {
  initial: number;
  Drawing: ComponentType<Setting>;
  trial?: Trial;
  afterFirstEquation?: ComponentType;
};

// One registration per illustrated lesson. Missing entries use the full-width reader.
const experiments: Record<string, Experiment> = {
  "introduction/purpose": { initial: 2, Drawing: Screw },
  "introduction/requirements": { initial: -8, Drawing: ErrorScale, trial: trials.position },
  "introduction/process": { initial: 0, Drawing: Iteration },
  "statics/rigid-body": { initial: 1, Drawing: Cantilever },
  "statics/force-properties": { initial: 42, Drawing: Projection, trial: trials.projection },
  "statics/force-system": { initial: 0, Drawing: Translation, afterFirstEquation: Moment },
  "statics/free-body": { initial: 0, Drawing: props => <Beam {...props} balance={false}/> },
  "statics/equilibrium": {
    initial: exampleBeam.loadPositionMeters, Drawing: props => <Beam {...props} balance/>, trial: trials.beam,
  },
  "statics/friction": { initial: 15, Drawing: Incline, trial: trials.friction },
};

export function experimentFor(path: string): Experiment | undefined {
  return experiments[path];
}

export function Principle({ experiment }: { experiment: Experiment }) {
  const { Drawing, initial, trial } = experiment;
  const [value, set] = useState(initial);
  const [reference, pin] = useState<number | null>(null);
  return <>
    <div className="tracing-tools">
      <span><DraftingCompass size={17}/>原理实验</span>
      {reference === null ?
        <button onClick={() => pin(value)}><Pin size={15}/>定格对照</button> :
        <>
          <button disabled={value === reference} onClick={() => {set(reference); pin(value);}}>
            <ArrowLeftRight size={16}/>交换读数
          </button>
          <button aria-label="退出对照" onClick={() => pin(null)}><X size={18}/></button>
        </>}
    </div>
    <div className="tracing-table">
      <Layer.Provider value={reference === null ? "solo" : "current"}>
        <Drawing value={value} set={set}/>
      </Layer.Provider>
      {reference !== null && <div className="tracing" role="group" aria-label="定格读数">
        <Layer.Provider value="reference"><Drawing value={reference} set={() => {}}/></Layer.Provider>
      </div>}
    </div>
    {trial && <Forecast trial={trial} value={value} set={set} initial={initial}/>}
  </>;
}
