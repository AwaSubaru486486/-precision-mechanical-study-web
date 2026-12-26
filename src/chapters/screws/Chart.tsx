import { blue, hot, ink, paper, sequence } from "../../experiments/Board";
import { useDragSurface } from "./useDragSurface";

type Curve = (angle: number) => number;

// The shared left-hand plot has a fixed 0–100% scale. The separate range
// input is also the keyboard equivalent of dragging the red cursor.
export function Chart({ lambda, max, curve, second, rho, peak, change }: {
  lambda: number; max: number; curve: Curve; second?: Curve;
  rho?: number; peak?: number; change: (angle: number) => void;
}) {
  const surface = useDragSurface<SVGRectElement>("chart");
  const X = (a: number) => 36 + 230 * a / max;
  const Y = (v: number) => 164 - 126 * v;
  const points = (fn: Curve) => sequence(231).map(i => {
    const a = i * max / 230;
    return [X(a), Y(a ? fn(a) : 0)].join(",");
  }).join(" ");
  const x = X(lambda);
  return <>
    {rho !== undefined && <g stroke={blue}>
      <rect x="36" y="38" width={X(rho)-36} height="126" fill="url(#section-hatch)" opacity=".45"/>
      <path d={`M${X(rho)} 38V164`} strokeDasharray="5 4" strokeWidth="2"/>
    </g>}
    <path d="M36 31V164H274" strokeWidth="1.8"/>
    <path d="M36 38H266M36 101H266" strokeDasharray="4 4" opacity=".4"/>
    <text x="12" y="21">η / %</text>
    {[0,50,100].map(n => <text key={n} x="31" y={Y(n/100)+5} textAnchor="end">{n}</text>)}
    {sequence(4).map(i => <g key={i}>
      <path d={`M${X(i*max/3)} 164v6`}/>
      <text x={X(i*max/3)} y="187" textAnchor="middle">{i*max/3}°</text>
    </g>)}
    <text x="150" y="207" textAnchor="middle">升角 λ</text>
    {peak !== undefined && <g>
      <path d={`M${X(peak)} 28V${Y(curve(peak))}`} strokeDasharray="4 3"/>
      <circle cx={X(peak)} cy={Y(curve(peak))} r="5" fill={paper} strokeWidth="2"/>
      <text x={X(peak)} y="21" textAnchor="middle">峰值</text>
    </g>}
    <polyline points={points(curve)} stroke={blue} strokeWidth="3"/>
    {second && <>
      <polyline points={points(second)} stroke={ink} strokeDasharray="6 4" strokeWidth="2.5"/>
      <circle cx={x} cy={Y(second(lambda))} r="5" fill={paper} strokeWidth="2"/>
      <path d="M90 16h24" stroke={blue} strokeWidth="3"/>
      <text x="119" y="21">滚珠</text>
      <path d="M182 16h24" strokeDasharray="6 4" strokeWidth="2.5"/>
      <text x="211" y="21">滑动</text>
    </>}
    <path d={`M${x} 32V164`} stroke={hot} strokeWidth="1.8"/>
    <circle cx={x} cy={Y(curve(lambda))} r="6" stroke={paper} fill={hot}/>
    <rect ref={surface} className="screw-chart" x="26" y="29" width="250" height="143" fill="transparent" stroke="none"
      style={{cursor:"ew-resize"}}
      onPointerDown={e => { if (e.isPrimary && e.button===0) e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={e => {
        const node=e.currentTarget, matrix=node.getScreenCTM();
        if (!matrix || !node.hasPointerCapture(e.pointerId)) return;
        const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
        change(Math.max(.5, Math.min(max, Math.round((p.x-36)*max/23)/10)));
      }}/>
  </>;
}
