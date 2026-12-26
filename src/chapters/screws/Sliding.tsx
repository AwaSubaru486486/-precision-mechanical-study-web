import { useRef, type PointerEvent } from "react";
import { Board, blue, hot, paper, sequence, type Setting } from "../../experiments/Board";
import { efficiency } from "../../experiments/screws";
import { Meter, Num, decimal } from "../cams/Controls";
import { Choices } from "../mechanisms/Controls";
import { Chart } from "./Chart";
import { useDragSurface } from "./useDragSurface";
import { drive, driveValue, wheel, wheelValue, type Drive, type Wheel } from "./settings";
import "./screws.css";

export function Sliding({value,set}: Setting) {
  const s=drive(value);
  const {lambda,f,beta,load,height,rho,peak,best,forward,torque,pressure,overload,locked}=s;
  const update=(change:Partial<Drive>)=>set(driveValue({...s,...change}));
  const ray=(angle:number)=>`M301 149l${116*Math.cos(angle*Math.PI/180)} ${-116*Math.sin(angle*Math.PI/180)}`;
  return <Board control={<div className="mechanism-controls">
    <Meter name="升角 λ" min={.5} max={60} step={.1} dp={1} value={lambda} set={lambda=>update({lambda})} unit="°"/>
    <Meter name="摩擦系数 f" min={.02} max={.25} step={.01} dp={2} value={f} set={f=>update({f})} unit=""/>
    <Meter name="牙型半角 β" min={0} max={30} value={beta} set={beta=>update({beta})} unit="°"/>
    <Meter name="轴向力 F" min={.5} max={5} step={.1} dp={1} value={load} set={load=>update({load})} unit=" kN"/>
    <Meter name="螺母高 H" min={8} max={32} value={height} set={height=>update({height})} unit=" mm"/>
    <div className="drive-readings">
      <span>ρᵥ <Num n={rho} dp={3}/>°</span><span>η <Num n={100*forward} width={5}/>%</span>
      <span>T <Num n={torque}/> N·m</span><span>p <Num n={pressure} width={5}/> MPa</span>
    </div>
    <p>拖动曲线上的红点。斜线区为 λ ≤ ρᵥ，轴向力不能反驱。正效率在 λ = 45° − ρᵥ/2 ≈ <Num n={peak} width={5}/>° 时最高，约 <Num n={best*100} width={5}/>%。</p>
    <p>只计螺纹摩擦，中径 20 mm。另按均载估算耐磨性，工作牙高取半个螺距，承压面积 πd₂H/2。示例许用压强 8 MPa。</p>
  </div>} result={<>{locked?"自锁":"可反驱"}　面压{overload?"超限":"合格"}</>}
    record={<>λ {decimal(lambda,1)}°　η {decimal(100*forward)}%　T {decimal(torque)} N·m　p {decimal(pressure)} MPa</>}>
    <Chart lambda={lambda} max={60} curve={a=>efficiency(a,rho).forward} rho={rho} peak={peak} change={lambda=>update({lambda})}/>
    <text x="357" y="21" textAnchor="middle">展开斜面</text>
    <path d="M296 149H426" strokeWidth="2"/>
    <path d={ray(rho)} stroke={blue} strokeDasharray="6 4" strokeWidth="3"/>
    <path d={ray(lambda)} stroke={hot} strokeWidth="3"/>
    <path d="M302 172h24" stroke={hot} strokeWidth="3"/>
    <path d="M302 196h24" stroke={blue} strokeDasharray="6 4" strokeWidth="3"/>
    <text x="332" y="177">λ 升角</text>
    <text x="332" y="201">ρᵥ 摩擦角</text>
  </Board>;
}

function Handwheel({turns,change}:{turns:number; change:(n:number)=>void}) {
  const surface = useDragSurface<SVGCircleElement>("wheel");
  // Accumulate the signed shortest arc, including when crossing ±π.
  const drag=useRef({angle:0, turns:0});
  function angle(e:PointerEvent<SVGCircleElement>) {
    const m=e.currentTarget.getScreenCTM();
    if (!m) return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
    if (Math.hypot(p.x,p.y)>12) return Math.atan2(-p.y,p.x);
  }
  return <g transform="translate(79 103)">
    <circle r="61" strokeWidth="2"/>
    {sequence(40).map(i=><path key={i} transform={`rotate(${9*i})`} d={i%5?"M0 -60v5":"M0 -60v11"} strokeWidth={i%5?1:2}/>)}
    <g transform={`rotate(${-360*turns})`}>
      <circle r="45" stroke={blue} strokeWidth="6"/>
      {sequence(3).map(i=><path key={i} transform={`rotate(${120*i})`} d="M0 0V-44" stroke={blue} strokeWidth="9"/>)}
      <circle cy="-43" r="8" fill={hot} stroke={paper}/>
      <circle r="11" fill={paper} strokeWidth="3"/>
    </g>
    <circle ref={surface} className="screw-wheel" r="69" fill="transparent" stroke="none" style={{cursor:"grab"}}
      onPointerDown={e=>{
        const a=angle(e);
        if (a===undefined || !e.isPrimary || e.button!==0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current={angle:a,turns};
      }}
      onPointerMove={e=>{
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const a=angle(e);
        if (a===undefined) return;
        const d=a-drag.current.angle;
        const n=drag.current.turns+Math.atan2(Math.sin(d),Math.cos(d))/(2*Math.PI);
        drag.current={angle:a,turns:Math.min(1,Math.max(-1,n))};
        change(Math.round(drag.current.turns*100)/100);
      }}/>
  </g>;
}

export function Differential({value,set}: Setting) {
  const s=wheel(value);
  const {first,second,turns,opposite,travel,step,ratio,spindle,relative}=s;
  const update=(change:Partial<Wheel>)=>set(wheelValue({...s,...change}));
  // Compare in dial ticks so 1.00 − 0.70 stays on the magnified scale.
  const magnify=Math.round(Math.abs(step)*100)<=30 ? 10 : 1;
  const dx=travel*16, shift=spindle*16, pointer=293+travel*40*magnify;
  return <Board control={<div className="mechanism-controls">
    <Choices names={["同旋差动","异旋复式"]} active={i=>i===+opposite} choose={i=>update({opposite:!!i})}/>
    <Meter name="螺距 P₁" min={.5} max={1.5} step={.01} dp={2} value={first} set={first=>update({first})} unit=" mm"/>
    <Meter name="螺距 P₂" min={.5} max={1.5} step={.01} dp={2} value={second} set={second=>update({second})} unit=" mm"/>
    <Meter name="手轮转数" min={-1} max={1} step={.01} dp={2} value={turns} set={turns=>update({turns})} unit=" 转"/>
    <div className="drive-readings">
      <span>丝杠 <Num n={spindle} dp={4} width={7}/> mm</span>
      <span>相对 <Num n={relative} dp={4} width={7}/> mm</span>
      <span>每转 <Num n={step} width={5}/> mm</span>
      <span>细分比 {ratio===null?"无定义":<Num n={ratio} dp={2}/>}</span>
    </div>
    <p>拨动左图手轮或调转数。从右端看，逆时针为正。右侧固定螺母使丝杠右移，左侧滑台受导轨约束。两段均为单头，位移按方向相加。</p>
    <p>细分比取 P₁ / |每转净位移|。两段同旋且等距时完全抵消。下方标尺在每转净位移不超过 0.30 mm 时放大 10 倍。</p>
  </div>} result={<>滑台位移 <Num n={travel} dp={4} width={7}/> mm</>}
    record={<>{opposite?"异旋":"同旋"}　{decimal(first)} / {decimal(second)} mm　{decimal(turns)} 转　{decimal(travel,4)} mm</>}>
    <Handwheel turns={turns} change={turns=>update({turns})}/>
    <text x="79" y="23" textAnchor="middle">手轮端视</text>
    <text x="79" y="194" textAnchor="middle">{decimal(turns)} 转</text>
    <path d="M165 121H421M155 78H432" strokeDasharray="7 4"/>
    <g transform={`translate(${shift} 0)`} strokeWidth="2">
      <rect x="181" y="66" width="224" height="24" fill={paper}/>
      {sequence(10).map(i=><path key={i} d={`M${194+11*i} 66l${opposite?-6:6} 24`}/>)}
      {sequence(8).map(i=><path key={i} d={`M${319+10*i} 66l6 24`}/>)}
      <path d="M308 66v24"/>
    </g>
    <path d="M333 45h53v76h-53Z" fill={paper} strokeWidth="2"/>
    <path d="M333 45h53v76h-53Z" fill="url(#section-hatch)"/>
    <text x="360" y="29" textAnchor="middle">固定 · P₁</text>
    <g transform={`translate(${dx} 0)`}>
      <path d="M213 53h60v57h9v11h-78v-11h9Z" fill={paper} stroke={blue} strokeWidth="2.5"/>
      <path d={opposite?"M230 69l-6 24m23 -24l-6 24m23 -24l-6 24":"M224 69l6 24m11 -24l6 24m11 -24l6 24"} stroke={blue} strokeWidth="2"/>
      <text x="243" y="37" textAnchor="middle">滑台 · P₂</text>
    </g>
    <path d="M173 159H413" strokeWidth="2"/>
    {sequence(25).map(i=><path key={i} d={`M${173+10*i} 159v${i%4?6:12}`}/>)}
    <path d={`M${pointer} 137V158`} markerEnd="url(#force-tip)" stroke={hot} strokeWidth="3"/>
    <text x="173" y="195">−</text><text x="293" y="195" textAnchor="middle">0</text>
    <text x="407" y="195" textAnchor="end">×{magnify}　+</text>
  </Board>;
}
