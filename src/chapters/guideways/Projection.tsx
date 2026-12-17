import { blue, ink, sequence } from "../../experiments/Board";
import { flexure, rolling, slide } from "../../experiments/structures";

// plates.py, front elevation. Ball pitch .48 corresponds to 8 mm.
const px=720/9.5, X=(x:number)=>360+px*x, Y=(z:number)=>220+px*(1.97-z);
const y=Y(.88), r=.20*px, red="var(--vermilion)";
const clamp=(v:number)=>Math.min(1,Math.max(0,v));

export default function GuideProjection({t}:{t:number}) {
  const draw=clamp(t-1), offset=clamp(t-2), move=clamp(t-3), bend=clamp(t-4);
  const e=120*offset, {ratio}=slide(e,.25,60,60);
  const {actual,travel}=rolling(12*move,8,0);
  const s=actual*.06*px, c=travel*.06*px;
  const dx=30*bend, {drop}=flexure(2*bend), dy=drop*.45;
  const forceY=Y(3.47)-40*offset;
  return <g fill={ink}>
    <g opacity={clamp(4*t-3)*(1-draw)}>
      <g stroke={red} strokeWidth="3" fill="none">
        <path d={`M50 ${Y(3.47)}H237L285 52H349M${X(-2.72)} ${y}H${X(.64)}L482 400H507`}/>
        {sequence(8).map(i=><circle key={i} cx={X(-2.72+.48*i)} cy={y} r={r}/>)}
      </g>
      <text x="360" y="60">推杆</text>
      <text x="520" y="410">保持架</text>
    </g>
    <g opacity={draw}>
      <g fill="none" stroke={ink} strokeWidth="3">
        <path d="M56 182H502M56 216H502M201 182V135H377V182" />
        <path stroke={blue} strokeWidth="5" d={`M237 135V${forceY}H180`}/>
        <path stroke={red} strokeWidth="4" d={`M54 ${forceY}H179`} markerEnd="url(#ptr0)"/>
        <path opacity={1-offset} d="M278 105H426" markerEnd="url(#ptr1)"/>
        <g opacity={offset}>
          <path d={`M101 ${forceY+7}V177M94 182H112`} strokeDasharray="5 4"/>
          <path d="M201 91V135M377 228V182" stroke={blue} markerEnd="url(#ptr2)"/>
          <path d="M201 135H153M377 182H329" stroke={red} markerEnd="url(#ptr0)"/>
        </g>
      </g>
      <text x="53" y={forceY-13}>P</text>
      <text x="440" y="114" opacity={1-offset}>x</text>
      <g opacity={offset}>
        <text x="76" y="141">e</text>
        <text x="265" y="59" fill={blue}>2μe / L = {ratio.toFixed(2)}</text>
        <text x="289" y="210" textAnchor="middle">L = 60 mm</text>
      </g>
      <g strokeWidth="3" stroke={ink} fill="none">
        <rect x={X(-3.31)+s} y={y-r-31} width={4.54*px} height="31" stroke={blue}/>
        <path d={`M60 ${y+r}H503V343H60Z`}/>
        {sequence(8).map(i=><g key={i} transform={`translate(${X(-2.72+.48*i)+c} ${y}) rotate(${c/r*180/Math.PI})`}>
          <circle r={r}/><path d={`M0 0V${-r}`} stroke={blue}/>
        </g>)}
        <path d={`M${X(-3.02)+c} ${y}h${3.96*px}`} stroke={red} strokeWidth="4"/>
        <path d="M520 316H657V340H520Z"/>
        <rect x={520+dx} y={188+dy} width="137" height="24" stroke={blue}/>
        {[-.59,.59].map(a=><path key={a} stroke={blue} strokeWidth="5"
          d={`M${X(3.02+a)} 316c0 -52 ${dx} ${dy-52} ${dx} ${dy-104}`}/>)}
        <circle cx={X(3.02)} cy={Y(3.43)} r={.8*px}/>
        <path stroke={red} d="M589 109V62" transform={`rotate(${35+90*bend} 589 109)`}/>
        <path d={`M589 170V${188+dy}`}/>
      </g>
      <g opacity={move}>
        <text x="45" y="387" fill={blue}>台 {actual.toFixed(1)} mm</text>
        <text x="239" y="387" fill={red}>架 {travel.toFixed(1)} mm</text>
      </g>
      <text x="596" y="387" opacity={bend} textAnchor="middle">↓ {drop.toFixed(0)} μm</text>
    </g>
  </g>;
}
