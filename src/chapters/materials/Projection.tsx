import { elasticGauge } from "../../experiments/mechanics";

const ink="var(--ink)",blue="var(--board)",red="var(--vermilion)";
const ramp=(v:number)=>Math.max(0,Math.min(1,v));
// Collar centres (±1.16, .43, 1.72) and the test axis are registered to frame 20.
const half=1.16*720/9.5;
const area=50, length=50;
export default function Extension({t}:{t:number}) {
  const isolate=ramp(t-1), pull=ramp(t-2), read=ramp(t-3), result=ramp(t-4);
  const force=10*pull, {stress,extension,strain}=elasticGauge(1000*force,area);
  const shift=extension*560;
  return <g fill={ink} textAnchor="middle">
    <g opacity={ramp((t-.75)*4)*(1-isolate)}>
      <text x="360" y="65">引伸计</text>
      <path d="M360 80V151" stroke={ink} strokeWidth="2"/>
      <text x="169" y="108">标距环</text>
      <path d={'M224 101H'+(360-half)+'V196'} fill="none" stroke={ink} strokeWidth="2"/>
      {[-1,1].map(i=><circle key={i} cx={360+half*i} cy="220" r="28" stroke={red} strokeWidth="3" fill="none"/>)}
    </g>
    <g opacity={isolate}>
      <path d="M46 220H674" stroke={ink} strokeDasharray="12 5 2 5"/>
      {[-1,1].map(i=><g key={i} transform={'translate(360 220) scale('+i+' 1)'}>
        <path d={'M0 -11H'+(111+shift)+'q12 0 25 -11h38v44h-38q-13 -11 -25 -11H0'} fill={blue}/>
        <rect x={half+shift-7} y="-24" width="14" height="48" fill={ink} rx="2"/>
        <path d={'M'+half+' -112v17m0 51v79'} stroke={ink} strokeDasharray="5 5" strokeWidth="1.5"/>
        <path d={'M'+(half+shift)+' 28V92'} stroke={red} strokeWidth="2" opacity={read}/>
        <path d={'M'+(174+shift)+' 0h'+100*pull} stroke={red} strokeWidth="5" markerEnd="url(#ptr0)" opacity={pull}/>
      </g>)}
      <path d={'M'+(360-half)+' 117h'+(2*half)} stroke={ink} strokeWidth="2"/>
      <text x="360" y="100">L₀ = {length} mm</text>
      <text x="360" y="167">A₀ = {area} mm²</text>
      <g opacity={pull}>
        <text x="106" y="188">{force.toFixed(1)} kN</text>
        <text x="614" y="188">{force.toFixed(1)} kN</text>
        <text x="360" y="384" opacity={1-read}>σ = {(force*1000).toFixed(0)} / {area} = {stress.toFixed(0)} MPa</text>
      </g>
      <g opacity={read}>
        <path d={'M'+(360-half-shift)+' 303h'+(half+shift)*2} stroke={red} strokeWidth="3"/>
        <text x="360" y="289">L = {(length+extension).toFixed(3)} mm</text>
        <text x="360" y="351">ε = {extension.toFixed(3)} / {length} = {strain.toFixed(3)}</text>
        <text x="360" y="405" opacity={result}>E = {stress.toFixed(0)} MPa / {strain.toFixed(3)} = 200 GPa</text>
      </g>
    </g>
  </g>;
}
