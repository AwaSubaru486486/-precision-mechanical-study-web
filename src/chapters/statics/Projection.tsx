import { beamReactions, exampleBeam } from "../../experiments/mechanics";

const clamp=(x:number)=>Math.min(1,Math.max(x,0));
const ink="var(--ink)", blue="var(--board)", red="var(--vermilion)";
function Label({x,y,toX,toY,factor,children,color=ink}: {x:number;y:number;toX:number;toY:number;factor:number;children:string;color?:string}) {
  return <text className="flying-label" fill={color} textAnchor="middle"
    x={x+(toX-x)*factor} y={y+(toY-y)*factor}>{children}</text>;
}

// Projected pin locations in plates.py, in 720 × 440 screen units.
const left=360-3.44*720/9.5, right=720-left;
const { loadPositionMeters, spanMeters, loadNewtons } = exampleBeam;
const reactions = beamReactions(exampleBeam, loadPositionMeters);
const force = left + (right-left)*reactions.fraction;
export default function Loads({t}: {t:number}) {
  const a=clamp(t-1), b=clamp(t-2), c=clamp((t-3.1)*1.2), d=clamp((t-4.1)*1.15);
  return <>
    <g opacity={clamp((t-.7)*3.34)*(1-a)}>
      <g stroke={ink} strokeWidth="1.5" fill="none">
        <path d="M100 198V97H180M620 198V97H540"/>
        <circle cx="100" cy="198" r="30"/><circle cx="620" cy="198" r="30"/>
      </g>
      <text x="82" y="79">固定铰</text><text x="545" y="79">滚支</text>
    </g>
    <g opacity={a}>
      <path d="M76 199H644" stroke={blue} strokeWidth="17"/>
      <path d="M99 182V135M273 182V135M621 182V135M99 145H621" stroke={ink} strokeWidth="1.4" fill="none"/>
      <text x="153" y="130">{loadPositionMeters} m</text><text x="418" y="130">{spanMeters-loadPositionMeters} m</text>
      <path d={'M'+force+' 48v136'} stroke={red} strokeWidth="5" markerEnd="url(#ptr0)"/>
      <circle cx={force} cy="199" r="10" fill={red} stroke="var(--on-solid, white)" strokeWidth="3"/>
      <text x={force+20} y="81" fill="var(--force-label, #b5330d)">{loadNewtons} N</text>
      {[left,right].map((x,i)=><g key={x}>
        <circle cx={x} cy="199" r="8" fill="var(--on-solid, white)" stroke={ink} strokeWidth="3"/>
        <text x={x+(i?35:-55)} y="207">{i?"B":"A"}</text>
        <g opacity={b}>
          <path d={'M'+x+' '+(211+138*(i?reactions.right:reactions.left)/loadNewtons*b)+'V211'} stroke={ink} strokeWidth="4.5" markerEnd="url(#ptr1)"/>
        </g>
      </g>)}
      <g opacity={b}>
        <text x="125" y="260">{t<4.55?"Aᵧ":reactions.left+" N"}</text>
        <Label x={540} y={258} toX={175} toY={378} factor={c*(1-d)}>{t<4.55?"Bᵧ":reactions.right+" N"}</Label>
        <Label x={306} y={48} toX={388} toY={378} factor={c*(1-d)} color="var(--force-label, #b5330d)">P</Label>
      </g>
      <circle cx={left} cy="199" r={19+c*7} fill="none" stroke={red} strokeWidth="3" strokeDasharray="4 5" opacity={c}/>
      <g opacity={c*(1-d)}>
        <text className="math-line" x="205" y="378">× {spanMeters} m  −</text>
        <text className="math-line" x="416" y="378">× {loadPositionMeters} m = 0</text>
      </g>
      <text opacity={d} textAnchor="middle" className="math-line" x="360" y="385">{reactions.left} N + {reactions.right} N = {loadNewtons} N</text>
    </g>
  </>;
}
