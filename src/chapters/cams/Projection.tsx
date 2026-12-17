import { blue, ink, sequence } from "../../experiments/Board";
import { camRig, motion, profile } from "../../experiments/drives";
import { Profile, red } from "./Profile";

// plates.py: the disc is cut at +60°, 0.032 world units/mm, camera z = 2.53.
const px=720/9.5, scale=.032*px;
const ox=360-1.02*px, oy=220+(2.53-2.03)*px;
const guide=ox+camRig.offset*scale;
const roller=oy-profile(camRig,60).u*scale;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const chartX=(t:number)=>472+t*.59;
const chartY=(s:number)=>269-6*s;
const curve=sequence(361).map(t=>chartX(t)+","+chartY(motion(t).s)).join(" ");

export default function CamProjection({t}:{t:number}) {
  const draw=clamp(t-1);
  const angle=60*(1+clamp(t-2)+clamp(t-3)+3*clamp(t-4));
  const {s}=motion(angle);
  return <g fill={ink}>
    <g opacity={clamp(4*t-3)*(1-draw)}>
      <g stroke={red} strokeWidth="3" fill="none">
        <circle cx={ox} cy={oy} r="20"/>
        <circle cx={guide} cy={roller} r={camRig.roller*scale}/>
        <path d={"M"+(ox-20)+" "+oy+"H67M"+(guide-20)+" "+roller+"L182 110H67"}/>
      </g>
      <text x="56" y="95">滚子中心 P</text>
      <text x="55" y="243">轴心 O</text>
    </g>
    <g opacity={draw}>
      <g transform={"translate("+ox+" "+oy+") scale("+scale+" "+(-scale)+") rotate("+angle+")"}>
        <Profile cam={camRig} angle={angle}/>
        <path d="M0 0H22" stroke={ink} strokeWidth="2.5"/>
      </g>
      <g fill="none" stroke={ink} strokeWidth="4">
        <path d={"M"+(guide-20)+" 60v29m40-29v29"}/>
        <path d="M136 189A160 160 0 0 0 139 327" markerEnd="url(#ptr1)"/>
      </g>
      <text x="61" y="269">φ</text>
      <text x="249" y="288">O</text>
      <text x={guide+29} y={oy-profile(camRig,angle).u*scale}>P</text>
      <g fill="none">
        <path d="M472 118V269H699M472 149H684" stroke={ink} opacity=".6" strokeWidth="2"/>
        {[120,180,300,360].map(a=><path key={a} d={"M"+chartX(a)+" 134V274"} stroke={ink} strokeDasharray="6 6" opacity=".55"/>)}
        <polyline points={curve} stroke={blue} strokeWidth="5"/>
        <path d={"M"+chartX(angle)+" 127V275"} stroke={red} strokeWidth="3"/>
        <circle cx={chartX(angle)} cy={chartY(s)} r="8" fill={red}/>
      </g>
      <text x="458" y="99">s / mm</text>
      <text x="430" y="159">20</text>
      <text x="449" y="304">0°</text>
      <text x="560" y="304">180°</text>
      <text x="636" y="304">360°</text>
      <text x="564" y="367" textAnchor="middle" fill={blue}>φ = {Math.round(angle)}°</text>
      <text x="564" y="407" textAnchor="middle">s = {s.toFixed(1)} mm</text>
    </g>
  </g>;
}
