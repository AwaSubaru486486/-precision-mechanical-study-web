import { ink, blue } from "../../experiments/Board";
import { extremes, pose, rig } from "../../experiments/kinematics";
import { Chain, red, xy } from "./Chain";

// plates.py: 9.5 world units across the frame, optical centre (0, 0, 2.45).
const px=720/9.5, scale=.046*px;
const ax=360-2.3*px, ay=220+(2.45-1.96)*px, dx=ax+rig.d*scale;
const limits=extremes(rig)!;
const clamp=(x:number)=>Math.min(1,Math.max(0,x));

export default function FourBar({t}: {t:number}) {
  const draw=clamp(t-1), fold=clamp(t-2), extend=clamp(t-3), finish=clamp(t-4);
  const angle=60+(limits.folded-60)*fold+(360+limits.extended-limits.folded)*extend
    +(60-limits.extended)*finish;
  const state=pose(rig,angle)!;
  const {B,C,D}=state, {near,far,theta,ratio}=limits;
  const caption=(step:number)=>clamp((1-Math.abs(t-step))*3-1);
  return <g fill={ink}>
    <g opacity={clamp((t-.75)*4)*(1-draw)}>
      {[ax,dx].map((x,i)=><g key={x}>
        <circle cx={x} cy={ay} r="26" fill="none" stroke={red} strokeWidth="4"/>
        <path d={"M"+x+" "+ay+(i?"l46 73h55":"L112 104H38")} stroke={red} strokeWidth="3" fill="none"/>
        <text x={i?600:25} y={i?314:90}>固定铰 {i?"D":"A"}</text>
      </g>)}
    </g>
    <g opacity={draw}>
      <g transform={"translate("+ax+" "+ay+") scale("+scale+" "+(-scale)+")"}>
        <g fill="none" stroke={blue} opacity={fold} strokeWidth=".95">
          <path d={"M"+xy(near)+"A60 60 0 0 0 "+xy(far)}/>
          <path d={"M"+xy(near)+"L"+xy(D)+" "+xy(far)} strokeDasharray="3 2"/>
        </g>
        <circle r={rig.a} stroke={ink} strokeWidth=".65" strokeDasharray="2 2" fill="none" opacity={fold*.65}/>
        <Chain state={state}/>
        <g opacity={finish} fill="none" stroke={red} strokeWidth=".9" strokeDasharray="4 2">
          <path d={"M"+xy(near)+"L0 0 "+xy(far)}/>
        </g>
      </g>
      <g textAnchor="middle">
        <text x={ax+31} y={ay+50}>A</text>
        <text x={dx} y={ay+62}>D</text>
        <text x={ax+B.x*scale-27} y={ay-B.y*scale-22}
          stroke="var(--paper)" strokeWidth="5" paintOrder="stroke">B</text>
        <text x={ax+C.x*scale+33} y={ay-C.y*scale+5}>C</text>
        <g opacity={caption(2)}>
          <text x="146" y="197" fill={red}>30</text>
          <text x="353" y="94">90</text>
          <text x="581" y="169" fill={blue}>60</text>
          <text x="360" y="294">100</text>
          <text x="360" y="391">30 + 100 &lt; 90 + 60　（mm）</text>
        </g>
        <g opacity={caption(3)}>
          <text x="170" y="80" fill={blue}>摇杆至左极位</text>
          <text x="360" y="410">AC = 90 − 30 = 60 mm</text>
        </g>
        <g opacity={caption(4)}>
          <text x="178" y="75" fill={blue}>摆角 {limits.swing.toFixed(2)}°</text>
          <text x="360" y="410">AC = 90 + 30 = 120 mm</text>
        </g>
        <g opacity={caption(5)}>
          <text x="165" y="61">极位夹角 {theta.toFixed(2)}°</text>
          <text x="360" y="414" className="math-line" fill={blue}>
            K = {(180+theta).toFixed(2)}° / {(180-theta).toFixed(2)}° ≈ {ratio.toFixed(3)}
          </text>
        </g>
      </g>
    </g>
  </g>;
}
