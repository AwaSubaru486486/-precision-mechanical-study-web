import { blue, ink, paper, sequence } from "../../experiments/Board";
import { profile, rotate, type Cam } from "../../experiments/drives";
import type { Point } from "../../experiments/kinematics";

export const red="var(--vermilion)";
export const xy=({x,y}:Point)=>x+" "+y;
type Curve = "pitch" | "inner" | "outer";

export function trace(cam:Cam, curve:Curve, end=360) {
  const points=sequence(Math.ceil(end)).map(i=>xy(profile(cam,i)[curve]));
  return "M"+[...points,xy(profile(cam,end)[curve])].join(" ")+(end===360?"Z":"");
}

// Local frame is right-handed and in mm. Rotate the entire group by +φ
// for the working mechanism, leave fixed for the construction by inversion.
export function Profile({cam,angle,end=360,outside=false,fixed=false,construction=false,showNormal=false,invalid=false}:{
  cam:Cam;angle:number;end?:number;outside?:boolean;fixed?:boolean;construction?:boolean;showNormal?:boolean;invalid?:boolean;
}) {
  const {pitch,inner,outer,start,s}=profile(cam,angle);
  const {base,offset:e,roller}=cam;
  const q=outside?outer:inner;
  return <g fill="none" stroke={ink} strokeWidth=".75">
    <circle r={base} strokeDasharray="4 2" opacity=".6"/>
    <circle r={Math.abs(e)} strokeDasharray="2 1"/>
    <path d={"M0 0L"+xy(rotate({x:e,y:0},-angle))} strokeWidth="1"/>
    <path d={trace(cam,"pitch",end)} strokeDasharray="3 2" stroke={blue} strokeWidth="1.1"/>
    <path d={trace(cam,outside?"outer":"inner",end)} stroke={invalid?red:ink} strokeWidth="1.65"
      fill={end===360 && !outside?blue:"none"} fillOpacity=".09"/>
    {construction && sequence(Math.floor(end/15)+1).map(i=>
      <circle key={i} transform={"translate("+xy(profile(cam,i*15).pitch)+")"} r={roller} stroke={blue} opacity=".35"/>)}
    <g transform={"rotate("+(-angle)+") translate("+e+" 0)"}>
      <path d={"M0 -7V"+(start+31)} strokeDasharray="3 2"/>
      {construction && <g stroke={red} strokeWidth="1.7">
        <path d={"M-3 "+start+"h6m-3 0v"+s+"m-3 0h6"}/>
      </g>}
      {!construction && !fixed && <path d={"M0 "+(start+s+roller)+"V"+(start+s+37)} stroke={blue} strokeWidth="4"/>}
    </g>
    <circle cx={pitch.x} cy={pitch.y} r={roller} stroke={blue} strokeWidth="1.35" fill={blue} fillOpacity=".07"/>
    {showNormal && <path d={"M"+xy(inner)+"L"+xy(outer)} stroke={red} strokeWidth="1.3"/>}
    <circle r="2.4" stroke={ink} fill={paper}/>
    <circle cx={pitch.x} cy={pitch.y} r="1.9" fill={blue} stroke="none"/>
    <circle cx={q.x} cy={q.y} r="2.1" fill={red} stroke="none"/>
  </g>;
}
