import { Board, blue, hot, ink, paper, type Setting } from "../../experiments/Board";
import { Meter, Num } from "../cams/Controls";
import { Choices } from "../mechanisms/Controls";
import { faces, slider, slideValue } from "./trials";

const sections=[
  ["M0 0H22L48 -32L74 0H96V16H0Z","M0 -48H96V-4H76L48 -38L20 -4H0Z","靠重力下沉补偿两斜面磨损，留意高度变化。"],
  ["M0 0H18V-28H78V0H96V16H0Z","M6 -48H94V-4H87V-32H14V-4H6Z","平面承载，侧面导向。移动侧镶条补横向间隙。"],
  ["M0 0H30L12 -32H84L66 0H96V16H0Z","M0 -48H96V-4H78L94 -36H6L24 -4H0Z","斜面能限制抬起。调斜镶条时兼顾两面的间隙。"],
];

export function Sliding({value,set}:Setting) {
  const {face,e,mu,L,a,limit,ratio,state,pressure,overload}=slider(value);
  const [rail,shoe,note]=sections[face];
  const left=156-L*.82, right=156+L*.82, top=127-a*.39, bottom=127+a*.39;
  const y=127-e*.56, drag=Math.min(64,36*ratio);
  return <Board control={<div className="mechanism-controls">
    <Choices names={faces} active={i=>i===face} choose={i=>set(slideValue(e,mu,L,a,i))}/>
    <Meter name="偏心距 e" min={0} max={180} value={e} set={n=>set(slideValue(n,mu,L,a,face))} unit=" mm"/>
    <Meter name="摩擦系数 μ" min={.1} max={.4} step={.01} dp={2} value={mu} set={n=>set(slideValue(e,n,L,a,face))} unit=""/>
    <Meter name="滑块长 L" min={30} max={120} value={L} set={n=>set(slideValue(e,mu,n,a,face))} unit=" mm"/>
    <Meter name="轨间距 a" min={30} max={100} value={a} set={n=>set(slideValue(e,mu,L,n,face))} unit=" mm"/>
    <div className="drive-readings">
      <span>临界 e <Num n={limit!} dp={1} width={5}/> mm</span>
      <span>p = <Num n={pressure} dp={3} width={5}/> MPa</span>
    </div>
    <p>{note}截面只作结构对照。左图统一按对称侧向接触，虚线为中线。拖动红点，观察偏推产生的力偶。NL = Pe，两侧最大摩擦力合计 2μN，忽略其他阻力。</p>
    <p>另取竖向载荷 600 N、倾覆力矩 6 N·m。重载轨宽 B = 10 mm，面压按 (300 + 6000/a) / (BL) 校核，许用 1 MPa。</p>
  </div>} result={<>{state}　面压{overload?"超限":"合格"}</>}
    record={<>{faces[face]}　e {e} mm　μ <Num n={mu} width={4}/>　{state}　p <Num n={pressure} dp={3}/> MPa</>}>
    <path d={`M16 ${top}H287M16 ${bottom}H287`} strokeWidth="5" opacity=".48"/>
    <rect x={left} y={top} width={right-left} height={bottom-top} stroke={blue} strokeWidth="2.5" fill={blue} fillOpacity=".07"/>
    <path d="M16 127H287" strokeDasharray="9 5"/>
    <path d={`M156 127V${y}H92`} stroke={ink} strokeWidth="3"/>
    <path d={`M20 ${y}H92`} markerEnd="url(#force-tip)" stroke={hot} strokeWidth="3.5"/>
    <text x="18" y={y-9}>P</text>
    {e>0 && <g strokeWidth="2.5">
      <path d={`M${left} ${top-32}V${top}M${right} ${bottom+32}V${bottom}`} markerEnd="url(#axis-tip)"/>
      <path stroke={hot} d={`M${left} ${top}h-${Math.min(drag,left-10)}M${right} ${bottom}h-${drag}`}/>
      {[ [left,top],[right,bottom] ].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill={hot} stroke="none"/>)}
    </g>}
    <circle cx="92" cy={y} r="6" fill={hot} stroke={paper}/>
    <circle cx="92" cy={y} r="21" stroke="none" fill="transparent" style={{cursor:"ns-resize",touchAction:"none"}}
      onPointerDown={ev=>ev.currentTarget.setPointerCapture(ev.pointerId)}
      onPointerMove={ev=>{
        const node=ev.currentTarget, matrix=node.getScreenCTM();
        if (!matrix || !node.hasPointerCapture(ev.pointerId)) return;
        const point=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(matrix.inverse());
        set(slideValue(Math.min(180,Math.max(0,Math.round((127-point.y)/.56))),mu,L,a,face));
      }}/>
    <g transform="translate(313 94)" strokeWidth="2">
      <path d={rail} fill="url(#section-hatch)"/><path d={shoe} stroke={blue}/>
      {face>0 && <path d={face===1?"M81 -29V-3H85V-29Z":"M87 -31L71 -4H76L90 -31Z"} stroke={hot} fill={hot}/>}
    </g>
    <text x="361" y="30" textAnchor="middle">{faces[face]}截面</text>
    <text x="361" y="147" textAnchor="middle">2μe / L</text>
    <text x="361" y="180" textAnchor="middle" className="active-label">{ratio.toFixed(3)}</text>
    <path d={`M${left} 185V201M${right} 185V201M${left} 194H${right}`}/>
    <text x="156" y="187" textAnchor="middle">L</text>
  </Board>;
}
