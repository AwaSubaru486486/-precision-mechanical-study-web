import { Board, blue, ink, type Setting } from "../../experiments/Board";
import { Meter, Num } from "../cams/Controls";
import { red } from "./Drive";
import { travel, travelValue } from "./trials";

// Measure the signed wrap from the top tangent, clockwise in SVG coordinates.
function Reel({x,r,angle,zero}:{x:number;r:number;angle:number;zero:number}) {
  const a=angle*Math.PI/180, dx=r*Math.sin(a), dy=-r*Math.cos(a);
  return <g transform={"translate("+x+" "+(34+r)+")"}>
    <circle r={r} strokeWidth="1.8"/>
    <path d={"M0 0V-"+r} transform={"rotate("+zero+")"} strokeDasharray="4 3" strokeWidth="1.6"/>
    <path d={"M0 "+(-r)+"A"+r+" "+r+" 0 0 "+Number(angle>0)+" "+dx+" "+dy}
      stroke={blue} strokeWidth="5"/>
    <path d={"M0 0L"+dx+" "+dy} stroke={red} strokeWidth="2.2"/>
    <circle r="4" fill={ink}/>
    <rect x={dx-5} y={dy-5} width="10" height="10" fill={red} stroke="none"/>
  </g>;
}

export function Travel({value,set}:Setting) {
  const {input,radius,output,length,leftWrap,rightWrap}=travel(value);
  return <Board control={<div className="mechanism-controls">
    <Meter name="输入转角" min={-60} max={90} value={input} unit="°" set={n=>set(travelValue(n,radius))}/>
    <Meter name="输出轮半径" min={20} max={32} value={radius} unit=" mm" set={n=>set(travelValue(input,n))}/>
    <div className="drive-readings">
      <span>收带量 s = <Num n={length} width={7} dp={3}/> mm</span>
      <span>φ₂ ≈ <Num n={length/radius} dp={3}/> rad</span>
    </div>
    <p>红方块是固定带端，虚线标出零位。输入轮逆时针收带为正，负值表示反向放带。保持张紧且无滑动，两轮收放的弧长相等。观察剩余绕带角，固定端到达切点前就要回程。</p>
  </div>} result={<>输出转角 φ₂ ≈ <Num n={output}/>°</>}
    record={<>输入 {input}°　半径 {radius} mm　输出 <Num n={output}/>°</>}>
    <path d="M92 34H325" stroke={blue} strokeWidth="5"/>
    <Reel x={92} r={12*2.3} angle={-leftWrap} zero={-70}/>
    <Reel x={325} r={radius*2.3} angle={rightWrap} zero={110}/>
    {input!==0 && <path d={input>0?"M242 17H175":"M175 17H242"} strokeWidth="2.4" markerEnd="url(#axis-tip)"/>}
    <g textAnchor="middle">
      <text x="92" y="127">输入轮 12 mm</text>
      <text x="325" y="202">输出轮 {radius} mm</text>
      <text x="208" y="79">{input>0?"左收右放":input<0?"左放右收":"零位"}</text>
    </g>
  </Board>;
}
