import { cantilever } from "../../experiments/mechanics";

const ramp=(t:number)=>Math.max(0,Math.min(1,t));
const ink="var(--ink)", blue="var(--board)", red="var(--vermilion)";
// The right shoulder and tip are x=1.835 and 4.137 at z=1.63 in shaft().
const shoulder=360+1.835*720/9.5, span=2.302*720/9.5;
const arm=150, force=120, beam=cantilever(force,arm);

export default function Deflection({t}:{t:number}) {
  const isolate=ramp(t-1), load=ramp(t-2), cut=ramp(t-3), check=ramp(t-4);
  const zoom=ramp((t-1.5)*2);
  const x=shoulder+(116-shoulder)*zoom, y=220-64*zoom;
  const width=span+(480-span)*zoom;
  const curve=Array.from({length:31},(_,i)=>(i?"L":"M")+(x+i*width/30)+" "+(y+beam.deflection(i*10)*248*load)).join("");
  const mid=x+width/2, rise=beam.deflection(arm)*248*load;
  return <g fill={ink}>
    <g opacity={ramp((t-.75)*4)*(1-isolate)}>
      <path d="M477 192V90H395M637 127H558V68" stroke={ink} fill="none" strokeWidth="2"/>
      <text x="324" y="75">固定端</text><text x="558" y="50" textAnchor="middle">位移表</text>
    </g>
    <g opacity={isolate}>
      <path d={'M'+x+' '+(y-45)+'v90'} stroke={ink} strokeWidth="5"/>
      {Array.from({length:6},(_,i)=><path key={i} d={'M'+x+' '+(y-45+i*15)+'l-18 17'} stroke={ink} strokeWidth="2"/>)}
      <path d={'M'+x+' '+y+'h'+width} stroke={ink} strokeWidth="2" strokeDasharray="6 6"/>
      <path d={curve} stroke={blue} fill="none" strokeWidth={24-6*zoom}/>
      <g opacity={zoom*(1-load)}>
        <path d="M116 203V265M596 190V265M116 250H596" stroke={ink} strokeWidth="2"/>
        <text x="356" y="239" textAnchor="middle">300 mm</text>
        <text x="356" y="111" textAnchor="middle">矩形截面 12 × 20 mm</text>
      </g>
      <g opacity={load}>
        <path d={'M'+mid+' 45V'+(y+rise-13)} stroke={red} strokeWidth="5" markerEnd="url(#ptr0)"/>
        <text x={mid+21} y="78">{force} N</text>
        <path d="M116 90H356M116 82V98" stroke={ink} strokeWidth="2"/>
        <text x="236" y="77" textAnchor="middle">{arm} mm</text>
        <text x="602" y="144" textAnchor="end">原轴线</text>
        <text x="613" y="252" textAnchor="end" opacity={1-cut}>挠度放大</text>
      </g>
      <g opacity={cut}>
        <path d="M116 231H596" stroke={ink} strokeWidth="2"/>
        <path d={'M116 231v'+(74*cut)+'L356 231Z'} fill={blue} fillOpacity=".14" stroke={blue} strokeWidth="3"/>
        <text x="376" y="288">M₀ = {beam.rootNm} N·m</text>
        <circle cx="116" cy="156" r="29" stroke={red} strokeWidth="3" fill="none"/>
        <text x="151" y="135">拉</text><text x="151" y="204">压</text>
      </g>
      <g opacity={check}>
        <text x="360" y="359" textAnchor="middle">最大正应力　18 000 / 800 = {beam.maxStress} MPa</text>
        <text x="360" y="407" textAnchor="middle">自由端挠度　f ≈ {beam.tip.toFixed(3)} mm</text>
      </g>
    </g>
  </g>;
}
