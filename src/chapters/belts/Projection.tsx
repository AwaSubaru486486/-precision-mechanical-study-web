import { ink, blue } from "../../experiments/Board";
import { beltRig, openBelt, traction } from "../../experiments/drives";
import { contacts, Drive, red, Tensions } from "./Drive";

// plates.py: x = −2.55 and 2.35, z = 2.26, optical centre z = 2.10.
const px=720/9.5, scale=.02*px;
const x=360-2.55*px, y=220+(2.10-2.26)*px;
const {r1,r2,center}=beltRig;
const drive=openBelt(r1,r2,center);
const {x1,x2,y1,y2}=contacts(drive);
const rig={preload:200,wrap:drive.alpha,friction:.3,speed:10};
const {limit}=traction({...rig,demand:0});
const clamp=(v:number)=>Math.min(1,Math.max(0,v));

export default function BeltProjection({t}:{t:number}) {
  const draw=clamp(t-1),load=clamp(t-2),near=clamp(t-3),over=clamp(t-4);
  const demand=120*load+(limit-120)*near+(180-limit)*over;
  const {tight,slack,transmitted}=traction({...rig,demand});
  const caption=(n:number)=>clamp(2-4*Math.abs(t-n));
  return <g fill={ink}>
    <g opacity={clamp(t*4-3)*(1-draw)}>
      <g stroke={red} fill="none" strokeWidth="3">
        {[x,x+center*scale].map(cx=><circle key={cx} cx={cx} cy={y} r="23"/>)}
        <path d={"M"+x+" "+y+"H"+(x+center*scale)} strokeDasharray="9 6"/>
        {[-1,1].map(i=><path key={i}
          d={"M"+(x+x1*scale)+" "+(y+i*y1*scale)+"L"+(x+x2*scale)+" "+(y+i*y2*scale)}/>)}
      </g>
      <text x="354" y="55" textAnchor="middle">两轮的外公切线</text>
      <text x="360" y="425" textAnchor="middle">中心距 245 mm</text>
    </g>
    <g opacity={draw}>
      <g transform={"translate("+x+" "+y+") scale("+scale+")"}>
        <Drive drive={drive} angle={120*load+90*near} wrap={near}/>
        <Tensions drive={drive} tight={tight} slack={slack}/>
      </g>
      <path d="M65 155A114 114 0 0 0 65 261" markerEnd="url(#ptr1)"
        stroke={ink} fill="none" strokeWidth="4" opacity={load}/>
      <text x="97" y="76" fill={red}>F₁ = {tight.toFixed(2)} N</text>
      <text x="97" y="348" fill={blue}>F₂ = {slack.toFixed(2)} N</text>
      <g textAnchor="middle">
        <text x="329" y="184">需求</text>
        <text x="329" y="250">{demand.toFixed(1)} N</text>
        <text x="360" y="413" opacity={caption(2)}>F₁ − F₂ = {transmitted.toFixed(2)} N</text>
        <text x="360" y="413" opacity={caption(3)}>P ≈ {transmitted.toFixed(2)} × 10 W ≈ {(transmitted/100).toFixed(2)} kW</text>
        <text x="360" y="413" opacity={caption(4)} fill={blue}>F₁ / F₂ ≈ {(tight/slack).toFixed(3)}　上限 {limit.toFixed(2)} N</text>
        <text x="360" y="413" opacity={caption(5)} fill={red}>{demand.toFixed(2)} N &gt; {limit.toFixed(2)} N　整体打滑</text>
      </g>
    </g>
  </g>;
}
