import { mobility } from "../../experiments/kinematics";
import { ink, blue, paper } from "../../experiments/Board";

const red = "var(--vermilion)";
const clamp = (x:number) => Math.min(1,Math.max(0,x));

// Elevation in plates.py: 720 / 9.5 px per unit, optical axis at z = 2.12.
const A = [193.26,265.47], B = [269.05,106.32], C = [576,106.32], D = [500.21,265.47];
const E = [422.91,320.8], H = [78.06,100.25], G = [72.76,252.59];

function Joint({p,fixed=false}: {p:number[];fixed?:boolean}) {
  return <g transform={'translate('+p.join(" ")+')'} stroke={ink} strokeWidth="3" fill={paper}>
    {fixed && <path d="M0 0l-15 22h30ZM-22 22H22M-10 22l-7 8m19-8-7 8m19-8-7 8"/>}
    <circle r="9"/>
  </g>;
}

export function Train({slider,roller,tie=0,labels=false}: {
  slider:number; roller:number; tie?:number; labels?:boolean;
}) {
  return <g fill="none">
    <g opacity={roller}>
      <circle cx="169.77" cy="252.59" r="72.76" fill={blue} fillOpacity=".08" stroke={blue} strokeWidth="5"/>
      <path d="M170 253L193 265M170 243v20m-10-10h20" stroke={blue} strokeWidth="3"/>
      <path d={'M'+H+'L'+G} stroke={ink} strokeWidth="8"/>
      <circle cx={G[0]} cy={G[1]} r="24.25" stroke={ink} strokeWidth="4" fill={paper}/>
      <path d="M78 100l-15-22h30ZM56 78h44m-35 0-7-8m19 8-7-8m19 8-7-8" stroke={ink} strokeWidth="3"/>
      <Joint p={H}/><Joint p={G}/>
      <circle cx="97" cy="252.59" r="7" fill={red}/>
    </g>
    <path d={'M'+A+'H'+D[0]} stroke={ink} strokeDasharray="9 7" strokeWidth="2"/>
    <path d={'M'+B+'L'+C+'L'+D} stroke={ink} strokeWidth="9" strokeLinejoin="round"/>
    <path d={'M'+A+'L'+B} stroke={blue} strokeWidth="12"/>
    <g opacity={tie} stroke={red} strokeWidth="7">
      <path d="M231.16 185.9H538.1"/>
      <Joint p={[231.16,185.9]}/><Joint p={[538.1,185.9]}/>
    </g>
    <g opacity={slider}>
      <path d="M253 295H635M253 347H635" stroke={ink} strokeWidth="4"/>
      <rect x="382" y="299" width="82" height="44" fill={paper} stroke={blue} strokeWidth="5"/>
      <path d={'M'+B+'L'+E} stroke={blue} strokeWidth="8"/>
      <Joint p={E}/>
      <circle cx={B[0]} cy={B[1]} r="19" stroke={red} strokeWidth="4"/>
    </g>
    <Joint p={A} fixed/><Joint p={B}/><Joint p={C}/><Joint p={D} fixed/>
    {labels && <g fill={ink} textAnchor="middle">
      <text x="194" y="359">A</text><text x="233" y="99">B</text>
      <text x="610" y="113">C</text><text x="543" y="270">D</text>
      <text opacity={slider} x="363" y="332">E</text>
    </g>}
  </g>;
}

export default function Assembly({t}: {t:number}) {
  const base=clamp(t-1), slide=clamp(t-2), cam=clamp(t-3);
  const caption = (step:number) => clamp((1-Math.abs(t-step))*3-1);
  const {corrected:count}=mobility(3);
  return <g fill={ink}>
    <g opacity={clamp((t-.75)*4)*(1-base)}>
      <path d="M193 265L168 378H111M269 106L317 42H375" stroke={red} fill="none" strokeWidth="3"/>
      <text x="97" y="420">输入轴 A</text><text x="391" y="51">复合铰链 B</text>
      {[A,B].map(([x,y])=><circle key={x} cx={x} cy={y} r="25" fill="none" stroke={red} strokeWidth="4"/>)}
    </g>
    <g opacity={base}>
      <Train slider={slide} roller={cam} labels/>
      <g textAnchor="middle">
        <text x="360" y="49" opacity={caption(2)}>机架 AD 固定</text>
        <text x="360" y="49" opacity={caption(3)}>B 处低副数　3 − 1 = 2</text>
        <text x="360" y="49" opacity={caption(4)}>滚子与摆杆合并计数</text>
        <text x="360" y="49" opacity={caption(5)}>独立输入　1 个</text>
        <text x="360" y="409" opacity={caption(2)}>3 × 3 − 2 × 4 = 1</text>
        <text x="360" y="409" opacity={caption(3)}>3 × 5 − 2 × 7 = 1</text>
        <text x="360" y="409" opacity={clamp((t-3)*3-1)} className="math-line" fill={blue}>
          F = 3 × {count.n} − 2 × {count.low} − {count.high} = {count.freedom}
        </text>
      </g>
    </g>
  </g>;
}
