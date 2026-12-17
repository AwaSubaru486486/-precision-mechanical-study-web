import { Board, ink, blue, type Setting } from "../../experiments/Board";
import { camLimits, rotate } from "../../experiments/drives";
import { Choices } from "../mechanisms/Controls";
import { Meter, Num } from "./Controls";
import { Profile, red } from "./Profile";
import { allowed, meets, pack, read } from "./trials";

// Compare the acute pressure angle with the fixed limit in the guide frame.
// The tightest convex arc on the left generally occurs at a different φ.
function Pressure({angle,side}:{angle:number;side:number}) {
  const ray=(degrees:number,r:number)=>{
    const a=degrees*Math.PI/180;
    return (side*r*Math.sin(a))+" "+(-r*Math.cos(a));
  };
  return <g transform="translate(318 105)" strokeWidth="2">
    <path d="M0 0V-94" stroke={ink}/>
    <path d={"M0 0L"+ray(allowed,93)} strokeDasharray="4 3"/>
    <path d={"M0 0V-48A48 48 0 0 "+(side>0?1:0)+" "+ray(angle,48)+"Z"}
      fill={blue} fillOpacity=".16" stroke={blue}/>
    <path d={"M0 0L"+ray(angle,97)} stroke={meets(angle)?blue:red} strokeWidth="3"/>
    <circle r="4" fill={ink}/>
  </g>;
}

export function Sizing({value,set}:Setting) {
  const cam=read(value), {sweep,base,offset,roller}=cam;
  const update=(changes:Partial<typeof cam>)=>set(pack({...cam,...changes}));
  const {pressure,rise,fall,tight,rho,margin,edge}=camLimits(cam);
  const color=margin>1e-8?blue:red;
  const side=rotate(pressure.normal,pressure.angle).x;
  return <Board control={<div className="mechanism-controls">
    <Choices names={["推程 120°","推程 60°"]} active={i=>sweep===(i?60:120)}
      choose={i=>update({sweep:i?60:120})}/>
    <Meter name="理论基圆 r₀" value={base} min={32} max={48} unit=" mm" set={base=>update({base})}/>
    <Meter name="偏距 e" value={offset} min={-12} max={12} unit=" mm" set={offset=>update({offset})}/>
    <Meter name="滚子 rT" value={roller} min={4} max={28} unit=" mm" set={roller=>update({roller})}/>
    <div className="drive-readings">
      <span>推程 α 最大 <Num n={rise.alpha} width={5}/>°</span>
      <span>回程 α 最大 <Num n={fall.alpha} width={5}/>°</span>
      <span>ρ 最小 <Num n={rho} width={5}/> mm</span>
    </div>
    <p>两程均为简谐运动，回程占 120°。左图把滚子放在理论轮廓最弯的外凸处，余量等于最小曲率半径减去滚子半径。
      右图比较公法线与导路的夹角，两程都按 30° 试校。只调滚子半径，观察哪项校核会变。</p>
  </div>} result={<>α {meets(pressure.alpha)?"合格":"超限"}　余量 <Num n={margin}/> mm　{edge}</>}
    record={<>{sweep}°　r₀ / e / rT = {base} / {offset} / {roller} mm　{edge}</>}>
    <g transform="translate(108 105) scale(1.04 -1.04)">
      <Profile cam={cam} angle={tight.angle} fixed showNormal invalid={margin<=1e-8}/>
    </g>
    <Pressure angle={pressure.alpha} side={side<0?-1:1}/>
    <g textAnchor="middle">
      <text x="318" y="128">{pressure===rise?"推程":"回程"} α 最大 {pressure.alpha.toFixed(2)}°</text>
      <text x="318" y="150">虚线为许用角 {allowed}°</text>
    </g>
    <g strokeWidth="5">
      <path d={"M270 174h"+rho*3} stroke={blue}/>
      <path d={"M270 199h"+roller*3} stroke={color}/>
    </g>
    <text x="213" y="179">ρ 最小</text>
    <text x="213" y="204">rT</text>
  </Board>;
}
