import { blue, ink, paper, sequence } from "../../experiments/Board";
import { differential, doubleNut, efficiency, frictionAngle, helix } from "../../experiments/screws";

// plates.py: the final orthographic camera is centred on (0, 0, 1.96).
const px = 720 / 9.5, X = (x: number) => 360 + px * x, Y = (z: number) => 220 + px * (1.96 - z);
const lower = Y(1.19), upper = Y(2.96), slide = X(-.62), bush = X(2.98), shim = X(.8);
const red = "var(--vermilion)", accent = "var(--force-label, #b5330d)";
const clamp = (x: number) => Math.max(0, Math.min(1, x));
// The lower stage uses 40 mm per model unit. Both threads are right-handed.
const first = .20 * 40, second = .19 * 40;
const { lead, circumference, lambda } = helix(first, 1, 20);
const critical = lead / circumference * Math.cos(15 * Math.PI / 180);

function Registration() {
  return <>
    <g stroke={red} strokeWidth="3" fill="none">
      <path d={`M${shim} ${upper-47}V38H335M${slide} ${lower+56}V404H251M${bush} ${lower+45}V404H531`}/>
      <rect x={shim-7} y={upper-48} width="14" height="90" rx="3"/>
      <rect x={slide-68} y={lower+32} width="136" height="24" rx="3"/>
      <rect x={bush-24} y={lower-36} width="48" height="81" rx="3"/>
    </g>
    <text x="323" y="46" textAnchor="end">双螺母间的垫片</text>
    <text x="238" y="413" textAnchor="end">滑台</text>
    <text x="518" y="413" textAnchor="end">固定套</text>
  </>;
}

function LowerStage({ turns }: { turns: number }) {
  const { spindle, travel } = differential(first, second, false, turns);
  const move = spindle * px / 40;
  return <g transform={`translate(0 ${lower})`} fill="none" stroke={ink} strokeWidth="2.5">
    <path d="M71 58H633M77 66H628" strokeWidth="3"/>
    <g transform={`translate(${move} 0)`}>
      <path d="M94 -16H653V16H94Z" fill={paper}/>
      {[-3, .48].map((start, i) => {
        const pitch = (i ? first : second) * px / 40;
        // The thread phase travels back as the screw advances through the fixed bush.
        return <g key={start} transform={`translate(${X(start)-turns*pitch} 0)`} stroke={i ? blue : ink}>
          {sequence(i ? 13 : 17).map(j =>
            <path key={j} d={`M${j*pitch} -22l${pitch/2} 44`} strokeWidth="4"/>)}
        </g>;
      })}
      <rect x={X(3.835)-10} y="-58" width="20" height="116" rx="3" fill={paper}/>
      <path d={`M${X(3.835)+10} ${-53*Math.sin(Math.PI*(1/3+2*turns))}h23`} stroke={red} strokeWidth="10"/>
    </g>
    <path d={`M${bush-22} -36h44v94h-44Z`} fill={paper}/>
    {sequence(6).map(i => <path key={i} d={`M${bush-22} ${-17+14*i}l44 -19`} strokeWidth="1.6"/>)}
    <g transform={`translate(${slide+travel*px/40} 0)`} stroke={blue}>
      <path d="M-47 -37H47V34H66V52H-66V34H-47Z" fill={paper}/>
      <path d="M-47 34H47M-6 -37V34M6 -37V34M-47 -16H47M-47 16H47"/>
      <path d="M0 36V60" stroke={red} strokeWidth="5"/>
    </g>
    <path d="M67 0H680" strokeWidth="1.3" strokeDasharray="14 5 3 5"/>
  </g>;
}

function Incline({ progress, friction }: { progress: number; friction: number }) {
  // Pause where the two slopes agree before the dashed line rises past λ.
  const f = friction < .6 ? .10 + (critical-.10)*clamp((friction-.2)/.4)
    : critical + (.14-critical)*clamp((friction-.75)/.25);
  const rho = frictionAngle(f, 15);
  const { locked } = efficiency(lambda, rho);
  const verdict = f === critical ? "λ = ρᵥ　临界" : locked ? "λ < ρᵥ　自锁" : "λ > ρᵥ　可反驱";
  const width = 504, rise = width * lead / circumference;
  const top = 150 - rise, limit = 150 - width * Math.tan(rho * Math.PI / 180);
  const compare = clamp(friction * 5);
  // Open a single pitch on the right thread into a true-scale lead triangle.
  const unfold = clamp(progress/.8);
  const x = X(1.28), pitch = first * px / 40;
  const start = lower - 43, scale = pitch/rise + (1-pitch/rise)*unfold**3;
  return <>
    <g stroke={blue} strokeWidth="2" fill="none" opacity={1-compare}>
      <path d={`M${x} ${start+15}v-15h${pitch}v15`}/>
    </g>
    <g opacity={clamp(unfold*5)} transform={`translate(${x+(580-x)*unfold} ${start+(150-start)*unfold})
      rotate(${90*(1-unfold)}) scale(${scale}) translate(-580 -150)`}>
      <path d={`M76 150H580V${top}Z`} fill={blue} fillOpacity=".09" stroke={ink} strokeWidth="2.5"/>
      <path d={`M76 150L580 ${top}`} stroke={blue} strokeWidth="5"/>
    </g>
    <g opacity={clamp((progress-.8)*5)} textAnchor="middle">
      <path d="M76 159v16m0 -8H580m0 -8v16" stroke={ink} strokeWidth="2"/>
      <text x="328" y="207">πd₂ ≈ {circumference.toFixed(2)} mm</text>
      <text x="638" y="126">{lead} mm</text>
      <path d="M63 43h48" stroke={blue} strokeWidth="5"/>
      <text x="123" y="51" textAnchor="start" fill={blue}>λ ≈ {lambda.toFixed(2)}°</text>
      <g opacity={compare}>
        <path d={`M76 150L580 ${limit}M337 43h48`} stroke={red} strokeDasharray="10 6" strokeWidth="4"/>
        <text x="397" y="51" textAnchor="start" fill={accent}>ρᵥ ≈ {rho.toFixed(2)}°</text>
        <text x="360" y="408" opacity={clamp(2*compare-1)}>f ≈ {f.toFixed(3)}　{verdict}</text>
      </g>
      <text x="360" y="408" opacity={clamp(1-2*compare)}>tan λ = 导程 / 中径周长</text>
    </g>
  </>;
}

function Displacements({ turns }: { turns: number }) {
  const { spindle, relative, travel } = differential(first, second, false, turns);
  // All three arrows use the same enlarged scale and a shared zero.
  const origin = 86, end = origin + spindle * 66, net = origin + travel * 66;
  return <>
    <g fill="none" strokeWidth="4">
      <path d={`M${origin} 57V211M${end} 67V141M${net} 141V211`} stroke={ink} strokeDasharray="6 5" strokeWidth="1.8"/>
      <path d={`M${origin} 67H${end}`} stroke={ink} markerEnd="url(#ptr1)"/>
      <path d={`M${end} 141H${net}`} stroke={blue} markerEnd="url(#ptr2)"/>
      <path d={`M${origin} 201H${net}`} stroke={red} markerEnd="url(#ptr0)" strokeWidth="3"/>
    </g>
    <g textAnchor="middle">
      <text x="360" y="46">丝杠右移 {spindle.toFixed(2)} mm</text>
      <text x="360" y="120" fill={blue} stroke={paper} strokeWidth="7" paintOrder="stroke">滑台相对丝杠左移 {Math.abs(relative).toFixed(2)} mm</text>
      <text x="360" y="209" fill={accent}>滑台净位移 +{travel.toFixed(2)} mm</text>
      <text x="360" y="408">同旋　每转 {first} − {second} = {(first-second).toFixed(1)} mm</text>
    </g>
  </>;
}

function Preload({ adjust, readings }: { adjust: number; readings: number }) {
  const reversal = 8;
  const { play, u, travel, state } = doubleNut(adjust, reversal);
  const half = .05 * px + adjust;
  return <g textAnchor="middle">
    <text x={shim} y="47">垫片调入 {adjust.toFixed(1)} μm</text>
    <g transform={`translate(${shim} ${upper})`} stroke={ink} strokeWidth="2.5" fill="none">
      <path d="M-344 -17H229M-344 17H229M-344 0H229" strokeDasharray="14 4 3 4"/>
      <path d="M-344 -22H229M-344 22H229"/>
      <path d="M0 -85V-47" stroke={red}/>
      <rect x={-half} y="-47" width={2*half} height="88" fill={red} fillOpacity=".25" stroke={red}/>
      {[-1,1].map(sign => <g key={sign} transform={`scale(${sign} 1) translate(${half} 0)`}>
        <path d="M14 -42V-51Q14 -60 23 -60H61Q70 -60 70 -51V-42" strokeWidth="8"/>
        <path d="M0 -43H84V-13H0ZM0 13H84V41H0Z" stroke={blue} fill={paper}/>
        {[15,42,69].map(x => <circle key={x} cx={x} cy="0" r="11" fill={paper}/>)}
        <path d="M84 0h78" stroke={red} strokeWidth="4" markerEnd="url(#ptr0)" opacity={clamp(u)}/>
      </g>)}
    </g>
    <g opacity={readings}>
      <text x="360" y="238">{state}　剩余间隙 {play.toFixed(1)} μm</text>
      {[reversal, travel].map((value, i) => <g key={i} transform={`translate(0 ${285+51*i})`}>
        <text x="124" y="9">{i ? "实走" : "反向指令"}</text>
        <path d="M209 0H505" stroke={ink} strokeWidth="2" opacity=".4"/>
        <path d={`M209 0h${value*37}`} stroke={i ? blue : ink} strokeWidth="10"/>
        <text x="590" y="9">{value.toFixed(1)} μm</text>
      </g>)}
      <text x="360" y="409" fill={accent}>每个螺母压陷 {u.toFixed(1)} μm</text>
    </g>
  </g>;
}

export default function ScrewProjection({ t }: { t: number }) {
  const labels = clamp((t-.76)/.24)*(1-clamp((t-1)*3));
  const draw = clamp((t-1)/.65)*(1-clamp((t-4)*4));
  const turns = clamp((t-3.25)/.75), pair = clamp((t-4.15)/.1);
  const arrows = clamp((t-3.25)*6)*(1-clamp((t-4)/.15));
  // Hold at zero clearance before increasing the interference. All poses are
  // derived from the scroll position, including when the reader rewinds.
  const adjust = 12*clamp((t-4.35)/.3) + 8*clamp((t-4.75)/.25);
  return <g fill={ink}>
    {labels > 0 && <g opacity={labels}><Registration/></g>}
    {draw > 0 && <g opacity={draw}>
      <LowerStage turns={turns}/>
      {t < 3.25 && <g opacity={1-clamp((t-3)*4)}>
        <Incline progress={clamp((t-1.35)/.65)} friction={clamp(t-2)}/>
      </g>}
      {arrows > 0 && <g opacity={arrows}><Displacements turns={turns}/></g>}
    </g>}
    {pair > 0 && <g opacity={pair}><Preload adjust={adjust} readings={clamp((t-4.25)/.1)}/></g>}
  </g>;
}
