import { Board, Dial, blue, ink, sequence, type Setting } from "../../experiments/Board";
import { laws, motion, phases } from "../../experiments/drives";
import { Choices } from "../mechanisms/Controls";
import { lawState, lawValue } from "./trials";
import { Num } from "./Controls";
import { red } from "./Profile";

const breaks=[0,60,120,180,240,300,360];
const graphs=[
  {key:"s",unit:"mm",y:51,scale:1.5},
  {key:"v",unit:"mm/s",y:95,scale:1.15},
  {key:"a",unit:"mm/s²",y:163,scale:.78},
] as const;

function Curves({law,angle}:{law:number;angle:number}) {
  return <>
    {breaks.map(t=><g key={t}>
      <path d={"M"+(60+t)+" 15V187"} opacity=".25" strokeDasharray="3 3"/>
      <text x={60+t} y="205" textAnchor="middle">{t}°</text>
    </g>)}
    <path d={"M"+(60+angle)+" 12V187"} stroke={red} strokeWidth="1.5"/>
    {graphs.map(({key,unit,y,scale})=>{
      const at=(t:number,left=false)=>y-scale*motion(t,law,left)[key];
      return <g key={key}>
        <text x="25" y={key==="s"?28:y-6} textAnchor="middle">{key}</text>
        <text x="25" y={key==="s"?47:y+14} textAnchor="middle">{unit}</text>
        <path d={"M60 "+y+"H420"} stroke={ink} opacity=".55"/>
        {breaks.map((t,i)=>{
          const l=at(t,true), r=at(t);
          return <g key={t}>
            {i>0 && <polyline points={sequence(61).map(j=>{
              const x=t-60+j;
              return (60+x)+","+at(x,j===60);
            }).join(" ")} stroke={blue} strokeWidth="2.25"/>}
            {Math.abs(l-r)>.001 && <path d={"M"+(60+t)+" "+l+"V"+r} stroke={red} strokeWidth="3" strokeDasharray="4 2"/>}
            {key==="a" && law===0 && t%180!==60 && <path stroke={red} strokeWidth="2"
              d={"M"+(60+t)+" "+y+"v"+(t===0||t>=300?-22:22)} markerEnd="url(#force-tip)"/>}
          </g>;
        })}
        <circle cx={60+angle} cy={at(angle)} r="4" fill={red} stroke="none"/>
      </g>;
    })}
  </>;
}

const notes=[
  "等速段的端点速度跳变，有刚性冲击。加速度图的箭头只表冲量方向。",
  "匀加速换为匀减速时，加速度也会突变。连同两端，都是柔性冲击。",
  "简谐即余弦加速度。两端速度为零，加速度跳变，出现柔性冲击。",
  "摆线即正弦加速度。两端速度、加速度均为零，与休止平滑相接。",
];
export function Motion({value,set}:Setting) {
  const {law,angle}=lawState(value);
  const {s,v,a,phase}=motion(angle,law);
  const impulse=law===0 && Math.abs(motion(angle,law,true).v-v)>.001;
  return <Board control={<div className="mechanism-controls">
    <Choices names={laws} active={i=>i===law} choose={i=>set(lawValue(i,angle))}/>
    <Dial name="凸轮转角" min={0} max={360} value={angle} unit="°" set={t=>set(lawValue(law,t))}/>
    <div className="drive-readings">
      <span>φ = <Num n={angle} width={3} dp={0}/>°</span><span>s = <Num n={s} width={5}/> mm</span>
      <span>v = <Num n={v}/> mm/s</span><span>a = {impulse?<span className="digits" style={{width:"12ch"}}>无有限值</span>:<><Num n={a}/> mm/s²</>}</span>
    </div>
    <p>匀速输入 1 rad/s，按右侧值读数。红色虚线标出跳变。{notes[law]}</p>
  </div>} result={<>{laws[law]} · {phases[phase]}　行程 20 mm</>}
    record={<>{laws[law]}　<Num n={angle} width={3} dp={0}/>°　s = <Num n={s} width={5}/> mm　v = <Num n={v}/> mm/s</>}>
    <Curves law={law} angle={angle}/>
  </Board>;
}
