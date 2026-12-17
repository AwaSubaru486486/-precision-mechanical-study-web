import { blue, ink, paper } from "../../experiments/Board";
import { keyStrength, optical } from "../../experiments/structures";

// Orthographic camera at z=1.85, axis height 2.10 for both specimens.
const px=720/9.5, x=360-2.53*px, y=220-.25*px, optic=360+2.571*px;
const top=y-.72*px, red="var(--vermilion)";
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const key=keyStrength(120,40,10,8,15);

export default function JointProjection({t}:{t:number}) {
  const draw=clamp(t-1), side=clamp(t-2), cut=clamp(t-3), lens=clamp(t-4);
  const temp=-25*lens, {gap}=optical(60,temp,0);
  return <g fill={ink}>
    <g opacity={clamp(4*t-3)*(1-draw)}>
      <g stroke={red} fill="none" strokeWidth="3">
        <path d={`M${x} ${top}V52H242M${optic} ${y+1.05*px}V396H489`}/>
        <rect x={x-.20*px} y={top-.16*px} width={.40*px} height={.32*px}/>
        <circle cx={optic} cy={y} r={1.05*px}/>
      </g>
      <text x="253" y="60">平键</text>
      <text x="422" y="406">压圈</text>
    </g>
    <g opacity={draw}>
      <g stroke={ink} strokeWidth="3" fill="none">
        <circle cx={x} cy={y} r={1.45*px}/>
        <circle cx={x} cy={y} r={.72*px}/>
        <path d={`M${x-10} ${y}h20m-10 10V${top}`} strokeDasharray="5 5"/>
        <rect x={x-.20*px} y={top-.16*px} width={.40*px} height={.32*px} stroke={blue} fill={paper}/>
        <path d={`M${x} ${top}H270`} stroke={red} markerEnd="url(#ptr0)" strokeWidth="4"/>
        <path d="M97 221A74 74 0 0 1 138 133" markerEnd="url(#ptr1)"/>
        <path d={`M153 ${top}h30`} opacity={cut} stroke={red} strokeWidth="5"/>
      </g>
      <text x="145" y="270">T</text>
      <text x="168" y="368" textAnchor="middle">d = 40 mm</text>
      <g opacity={1-lens}>
        <text x="324" y="83">F = 2T / d = {key.force} N</text>
        <g opacity={side}>
          <g fill="none" stroke={ink} strokeWidth="2">
            <path d="M184 134L348 145M184 158L348 225" strokeDasharray="6 7" opacity=".5"/>
            <rect x="348" y="145" width="240" height="80"/>
            <path d="M348 185H588" strokeDasharray="6 5"/>
            <rect x="348" y="145" width="240" height="40" stroke={blue} fill={blue} fillOpacity=".16"/>
            <path d="M348 127H588M348 119V135M588 119V135"/>
            <rect x="348" y="145" width="240" height={40+60*cut} fill={red} stroke={red} fillOpacity=".13" opacity={cut}/>
          </g>
          <text x="606" y="174" opacity={1-cut}>h/2</text>
          <text x="606" y="208" opacity={cut}>b</text>
          <text x="468" y="117" textAnchor="middle">l = 15 mm</text>
          <text x="328" y="311" fill={blue}>σₚ = 6000 / 60 = {key.pressure} MPa</text>
          <text x="328" y="367" opacity={cut} fill={red}>τ = 6000 / 150 = {key.shear} MPa</text>
        </g>
      </g>
      <g opacity={lens}>
        <text x={optic} y="56" textAnchor="middle">ΔT = {temp.toFixed(0)} K</text>
        <circle cx={optic} cy={y} r={1.426*px} stroke={ink} fill="none" strokeWidth="3"/>
        <circle cx={optic} cy={y} r={.968*px+gap} stroke={red} fill="none" strokeWidth="5"/>
        <circle cx={optic} cy={y} r={.968*px} stroke={blue} fill={blue} fillOpacity=".09" strokeWidth="3"/>
        <text x={optic} y="368" textAnchor="middle">径向余量 {gap.toFixed(1)} μm</text>
        <text x={optic} y="408" textAnchor="middle">间隙放大</text>
      </g>
    </g>
  </g>;
}
