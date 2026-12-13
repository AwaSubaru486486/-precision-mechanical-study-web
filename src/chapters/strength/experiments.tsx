import { useContext, type PointerEvent, type ReactNode } from "react";
import type { Experiment } from "../../experiments/Principle";
import { Board, Layer, blue, hot, ink, paper, sequence, type Setting } from "../../experiments/Board";
import {
  axialRod, bendingRig, cantilever, combinedShaft, doubleShear, roundShaft, sectionCheck,
} from "../../experiments/mechanics";
import { reading, rigs, trials } from "./trials";
import "./rig.css";

type Rig = keyof typeof rigs;
const arrow = "url(#force-tip)", axis = "url(#axis-tip)";
const status = (ok:boolean) => ok?"合格":"超限";
const legend:Record<Rig, [string,string][]> = {
  cut:[["拉力 F","kN"],["安全系数",""]],
  pull:[["轴力 F","kN"],["直径 d","mm"]],
  pin:[["载荷 F","kN"],["销径 d","mm"],["中板厚 t","mm"]],
  twist:[["扭矩 T","N·m"],["轴径 d","mm"]],
  bend:[["载荷 F","N"],["力臂 a","mm"]],
  pair:[["弯矩 M","N·m"],["扭矩 T","N·m"],["轴径 d","mm"]],
};

function Controls({id,value,set,children}:Setting & {id:Rig;children:ReactNode}) {
  const {axes,encode,decode} = rigs[id], values=decode(value);
  return <div className="shaft-control">
    {axes.map(([min,max,step],i)=>{
      const [label,unit]=legend[id][i];
      return <label key={label} className="dial"><span>{label}</span>
        <input type="range" aria-label={label} min={min} max={max} step={step} value={values[i]}
          aria-valuetext={values[i]+" "+unit} onChange={e=>{
            const next=[...values];
            next[i]=e.target.valueAsNumber;
            set(encode(...next));
          }}/>
        <b>{reading(values[i],4,0)} {unit}</b>
      </label>;
    })}
    <p>{children}</p>
  </div>;
}

function Bending(props:Setting) {
  const [force,arm]=rigs.bend.decode(props.value);
  const {tip,deflection,maxStress,rootNm}=cantilever(force,arm);
  const {length}=bendingRig;
  const x=42+arm*.85, y=68+deflection(arm)*21;
  const path=sequence(61).map(i=>(i?"L":"M")+(42+4.25*i)+" "+(68+deflection(5*i)*21)).join("");
  const live=useContext(Layer)!=="reference";
  // The grip reads the same arm as the range control, in SVG coordinates.
  function drag(e:PointerEvent<SVGGElement>) {
    if (!live || !e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const matrix=e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    props.set(rigs.bend.encode(force,Math.max(0,Math.min(length,5*Math.round((pt.x-42)/4.25)))));
  }
  return <Board control={<Controls {...props} id="bend">
    横拖圆点移动力。等截面梁长 300 mm，宽 12 mm、高 20 mm，E = 200 GPa。挠度放大约 25 倍。根部上缘受拉，下缘受压，载荷以右弯矩为零。
  </Controls>} result={<>|σ|max {reading(maxStress)} MPa　f {reading(tip,5,3)} mm</>}
    record={<>a {reading(arm,3,0)} mm　F {reading(force,3,0)} N　f {reading(tip,5,3)} mm</>}>
    <path d="M19 34H42V125H19Z" stroke="none" fill="url(#section-hatch)"/>
    <path d="M42 34V125" strokeWidth="3"/>
    <path d="M42 68H304" strokeDasharray="5 4"/>
    <path d={path} stroke={blue} strokeWidth="12"/>
    <path d={'M'+x+' '+(y+10)+'V144'} strokeDasharray="4 3"/>
    <path d="M42 145H297" strokeWidth="1.5"/>
    <path d={'M42 145V'+(145-rootNm*.33)+'L'+x+' 145Z'} stroke={blue} strokeWidth="1.8" fill={blue} fillOpacity=".15"/>
    <text x="42" y="205">M₀ = <tspan x="165" textAnchor="end">{rootNm.toFixed(2)}</tspan><tspan x="165"> N·m</tspan></text>
    <g className={live?"shaft-grip":undefined} onPointerDown={e=>{
      if (live && e.isPrimary && e.button===0) e.currentTarget.setPointerCapture(e.pointerId);
    }} onPointerMove={drag}>
      {force>0 && <path d={'M'+x+' '+(y-21-force*.095)+'V'+(y-10)} stroke={hot} strokeWidth="3" markerEnd={arrow}/>}
      <circle cx={x} cy={y} r="7" fill={hot} stroke={paper} strokeWidth="2"/>
      <circle cx={x} cy={y} r="17" stroke={hot} strokeDasharray="2 4"/>
      <circle cx={x} cy={y} r="32" stroke="none" fill="transparent"/>
      <text x={x+(x<180?20:-20)} y="30" textAnchor={x<180?"start":"end"}>F</text>
    </g>
    <text x="377" y="27" textAnchor="middle">根部正应力</text>
    <path d="M322 109H432" strokeDasharray="3 4"/>
    <path d="M377 48V170" strokeWidth="2"/>
    <path d={'M377 50h'+(maxStress*.29)+'L'+(377-maxStress*.29)+' 168H377Z'} fill={hot} fillOpacity=".12" stroke={hot} strokeWidth="2"/>
    {[-3,-2,-1,1,2,3].map(i=><path key={i} d={'M377 '+(109-i*19)+'h'+i*maxStress*.094}
      stroke={hot} markerEnd={maxStress>30?arrow:undefined} strokeWidth="1.4"/>)}
    {maxStress>0 && <><text x="342" y="64">拉</text><text x="397" y="166">压</text></>}
    <text x="377" y="204" textAnchor="middle">中性轴 σ = 0</text>
  </Board>;
}

function Cut(props:Setting) {
  const [f,s]=rigs.cut.decode(props.value), r=sectionCheck(f*1000,s);
  return <Board control={<Controls {...props} id="cut">
    沿虚线切开等直杆，分别看两半。截面 100 mm²，材料极限应力 300 MPa。改变安全系数，比较工作应力与许用值。
  </Controls>} result={<>σ {reading(r.stress,3,0)} MPa　[σ] {reading(r.allowable,3,0)} MPa　{status(r.safe)}</>}>
    <text x="220" y="22" textAnchor="middle">内力 N = F</text>
    <path d="M220 33V115" strokeDasharray="5 4"/>
    {[1,-1].map(sign=><g key={sign} transform={'translate(220 76) scale('+sign+' 1)'}>
      <path d="M48 -21H151V21H48Z" fill={blue} stroke="none"/>
      <ellipse cx="48" rx="10" ry="21" fill={paper} stroke={blue} strokeWidth="2"/>
      <ellipse cx="48" rx="10" ry="21" fill="url(#section-hatch)" stroke="none"/>
      {f>0 && <><path d={'M151 0h'+(14+f*1.8)} strokeWidth="3" stroke={ink} markerEnd={axis}/>
        <path d={'M48 0h-'+(13+f*1.2)} stroke={hot} strokeWidth="2.5" markerEnd={arrow}/></>}
    </g>)}
    <text x="22" y="51">F</text><text x="407" y="51">F</text>
    <text x="21" y="148">工作</text><text x="21" y="190">许用</text>
    <path d={'M75 143h'+r.stress*1.13} strokeWidth="15" stroke={r.safe?blue:hot}/>
    <path d={'M75 185h'+r.allowable*1.13} strokeWidth="15" stroke={ink}/>
    <path d={'M'+(75+r.allowable*1.13)+' 123V201'} strokeDasharray="3 3"/>
  </Board>;
}

function Pull(props:Setting) {
  const [f,d]=rigs.pull.decode(props.value), r=axialRod(f*1000,d);
  const end=255+r.extension*230;
  return <Board control={<Controls {...props} id="pull">
    拉为正，压为负。杆长 200 mm，E = 200 GPa，许用应力 160 MPa。虚线是原端面，伸缩已放大。按轴向线弹性估算，未验压杆稳定。
  </Controls>} result={<>σ {reading(r.stress)} MPa　Δl {reading(r.extension*1000)} μm　{status(r.safe)}</>}
    record={<>{reading(f,3,0)} kN　⌀{reading(d,2,0)} mm　Δl {reading(r.extension*1000)} μm</>}>
    <path d="M24 47H45V165H24Z" stroke="none" fill="url(#section-hatch)"/>
    <path d="M45 47V165" strokeWidth="3"/>
    <path d="M255 35V178" strokeDasharray="5 4"/>
    <path d={'M45 102H'+end} stroke={blue} strokeWidth={d*2.5}/>
    <ellipse cx={end} cy="102" rx={d*.42} ry={d*1.25} fill={paper} stroke={blue} strokeWidth="2"/>
    <path d="M12 102H425" strokeDasharray="10 4 2 4"/>
    {f!==0 && <path d={'M'+(f>0?end:end+78)+' 102H'+(f>0?end+78:end)} strokeWidth="3" markerEnd={arrow} stroke={hot}/>}
    <path d={'M255 158V171M255 165H'+end+'v-7v13'} strokeWidth="2" stroke={hot}/>
    <text x="46" y="28">A = <tspan x="154" textAnchor="end">{r.area.toFixed(1)}</tspan><tspan x="154"> mm²</tspan></text>
    <text x="284" y="28">{f>0?"受拉":f<0?"受压":"卸载"}</text>
    <text x="255" y="201" textAnchor="middle">原长 200 mm</text>
  </Board>;
}

function Pin(props:Setting) {
  const [f,d,h]=rigs.pin.decode(props.value), r=doubleShear(f*1000,d,h), half=h*2.6;
  const weak=r.shearLimit<r.bearingLimit?"双剪":h<12?"中板挤压":h===12?"两处挤压":"耳板挤压";
  return <Board control={<Controls {...props} id="pin">
    两片耳板各厚 6 mm，各受 F/2。剪切许用 80 MPa，挤压许用 160 MPa。沿虚线计剪面，按投影面积算挤压。
  </Controls>} result={<>先达限值 · {weak}　{reading(Math.min(r.shearLimit,r.bearingLimit)/1000,5,2)} kN　{status(r.safe)}</>}
    record={<>τ {reading(r.shear)} MPa　挤压 {reading(r.bearing)} MPa</>}>
    <rect x="85" y={104-half} width="128" height={2*half} fill={blue} fillOpacity=".18" stroke={blue}/>
    {[-1,1].map(s=><g key={s} transform={'translate(0 '+(104+s*half)+') scale(1 '+s+')'}>
      <rect x="39" width="105" height="31" fill={ink} fillOpacity=".1"/>
      {f>0 && <path d="M39 16H8" stroke={ink} strokeWidth="2" markerEnd={axis}/>}
      <path d="M62 0H168" stroke={hot} strokeWidth="2" strokeDasharray="4 3"/>
    </g>)}
    <rect x={114-d*1.5} width={d*3} y={66-half} height={76+half*2} fill="url(#section-hatch)" strokeWidth="1.5"/>
    {f>0 && <path d="M213 104h37" strokeWidth="3" stroke={hot} markerEnd={arrow}/>}
    <text x="11" y="23">F/2</text><text x="11" y="198">F/2</text><text x="228" y="88">F</text>
    {["销剪切","中板挤压","耳板挤压"].map((name,i)=>{
      const n=[r.shear,r.tongue,r.cheek][i],ratio=n/(i?160:80);
      return <g key={name} transform={'translate(267 '+(29+61*i)+')'}>
        <text>{name}<tspan x="152" textAnchor="end">{n.toFixed(1)}</tspan></text>
        <path d={'M0 17h'+ratio*35} strokeWidth="9" stroke={ratio<=1?blue:hot}/>
        <path d="M35 7v20" strokeWidth="2"/>
      </g>;
    })}
    <text x="343" y="202" textAnchor="middle">限值刻线 · MPa</text>
  </Board>;
}

function Twist(props:Setting) {
  const [t,d]=rigs.twist.decode(props.value), r=roundShaft(t,d);
  const angle=r.degrees*24, radius=d*1.74;
  return <Board control={<Controls {...props} id="twist">
    轴长 200 mm，G = 80 GPa。沿轴看右端面，逆时针为正，转角放大 24 倍。切应力沿半径线性增加，中心为零。
  </Controls>} result={<>|τ|max {reading(Math.abs(r.tau))} MPa　φ {reading(r.degrees,6,3)}°</>}
    record={<>T {reading(t,4,0)} N·m　⌀{reading(d,2,0)} mm　φ {reading(r.degrees,6,3)}°</>}>
    <g transform="translate(109 98)">
      {sequence(36).map(i=><path key={i} transform={'rotate('+10*i+')'} d={'M0 -78v'+(i%3?5:11)}/>)}
      <circle r={radius} fill={blue} fillOpacity=".08" strokeWidth="2" stroke={blue}/>
      <path d="M0 -72V64M-64 0H64" strokeDasharray="4 4"/>
      <g transform={'rotate('+-angle+')'}>
        <path d="M0 0V-66" stroke={hot} strokeWidth="3" markerEnd={arrow}/>
        <circle r="6" fill={ink} stroke={paper}/>
      </g>
    </g>
    <path d="M245 165H413M259 177V32" markerEnd={axis} strokeWidth="1.5"/>
    <path d={'M259 165l'+(d*4.4)+' '+(-Math.abs(r.tau))} stroke={blue} strokeWidth="3"/>
    {sequence(6).map(i=><path key={i} d={'M'+(259+d*4.4*(i+1)/6)+' 165v-'+Math.abs(r.stressAt(d*(i+1)/12))} stroke={blue}/>)}
    <circle cx={259+d*4.4} cy={165-Math.abs(r.tau)} r="5" fill={hot} stroke="none"/>
    <text x="247" y="23">|τ|</text><text x="414" y="183">r</text>
    <text x="109" y="204" textAnchor="middle">端面转角</text>
    <text x="332" y="204" textAnchor="middle">轴心 → 外缘</text>
  </Board>;
}

function Pair(props:Setting) {
  const [m,t,d]=rigs.pair.decode(props.value), r=combinedShaft(m,t,d);
  return <Board control={<Controls {...props} id="pair">
    取弯矩、扭矩沿轴恒定的实心圆轴。长 200 mm，G = 80 GPa。外缘同一点合成应力，余量为 160 MPa 减去当量应力。另验总扭转角不超过 1°。
  </Controls>} result={<>第三{status(r.margin3>=0)}　第四{status(r.margin4>=0)}<br/>φ {reading(r.degrees,5,3)}°　扭转刚度{status(r.twistOK)}</>}
    record={<>第三 {reading(r.third,6,2)} MPa　第四 {reading(r.fourth,6,2)} MPa</>}>
    <text x="17" y="21">外缘</text>
    <text x="168" y="21" textAnchor="end">当量 / MPa</text>
    <text x="406" y="21" textAnchor="end">余量 / MPa</text>
    {[r.third,r.fourth].map((stress,i)=><g key={i} transform={'translate(17 '+(61+i*69)+')'}>
      <text>{i?"第四":"第三"}<tspan x="151" textAnchor="end">{stress.toFixed(2)}</tspan>
        <tspan x="389" textAnchor="end">{(i?r.margin4:r.margin3).toFixed(2)}</tspan></text>
      <path d="M0 17H396" stroke="var(--line)" strokeWidth="10"/>
      <path d={'M0 17h'+stress*1.28} stroke={stress>160?hot:blue} strokeWidth="11"/>
    </g>)}
    <path d="M221.8 34V163" strokeDasharray="5 3" strokeWidth="2"/>
    <text x="222" y="199" textAnchor="middle">[σ] = 160 MPa</text>
  </Board>;
}

export default {
  overview:{initial:rigs.cut.encode(15,2), Drawing:Cut, trial:trials.cut},
  "axial-loading":{initial:rigs.pull.encode(-10,10), Drawing:Pull, trial:trials.pull},
  "shear-bearing":{initial:rigs.pin.encode(4,10,4), Drawing:Pin, trial:trials.pin},
  torsion:{initial:rigs.twist.encode(80,16), Drawing:Twist, trial:trials.twist},
  bending:{initial:rigs.bend.encode(120,150), Drawing:Bending, trial:trials.bend},
  "combined-loading":{initial:rigs.pair.encode(100,0,20), Drawing:Pair, trial:trials.pair},
} satisfies Record<string,Experiment>;
