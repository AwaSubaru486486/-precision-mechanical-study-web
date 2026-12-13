import { Digits } from "../../experiments/Digits";
import type { Experiment } from "../../experiments/Principle";
import { Board, Layer, Dial, Switch, ink, blue, hot, paper, sequence, type Setting } from "../../experiments/Board";
import { trials } from "./trials";
import { useState, useContext, type PointerEvent } from "react";
import { MoveHorizontal } from "lucide-react";
import { beamReactions, direction, exampleBeam, inclineForces } from "../../experiments/mechanics";
import { BeamEquation, type Pivot } from "./BeamEquation";
import { Moment } from "./Moment";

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

export default {
  "rigid-body": { initial: 1, Drawing: Cantilever },
  "force-properties": { initial: 42, Drawing: Projection, trial: trials.projection },
  "force-system": { initial: 0, Drawing: Translation, afterFirstEquation: Moment },
  "free-body": { initial: 0, Drawing: props => <Beam {...props} balance={false}/> },
  "equilibrium": {
    initial: exampleBeam.loadPositionMeters, Drawing: props => <Beam {...props} balance/>, trial: trials.beam,
  },
  "friction": { initial: 15, Drawing: Incline, trial: trials.friction },
} satisfies Record<string, Experiment>;
