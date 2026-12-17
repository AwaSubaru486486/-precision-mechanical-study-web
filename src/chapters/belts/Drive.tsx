import { blue, ink, paper, sequence } from "../../experiments/Board";
import type { openBelt } from "../../experiments/drives";

export const red="var(--vermilion)";
type Geometry=ReturnType<typeof openBelt>;

// The origin is the small pulley centre. Use SVG coordinates (y down)
// throughout, so the upper strand runs at −β and travels right to left.
export function contacts({r1,r2,beta,center}:Geometry) {
  const s=Math.sin(beta),c=Math.cos(beta);
  const x1=-r1*s, x2=center-r2*s, y1=r1*c, y2=r2*c;
  return {x1,x2,y1,y2,tilt:beta*180/Math.PI};
}

export function Drive({drive,angle=0,teeth,wrap=0,moving=false}:{
  drive:Geometry;angle?:number;teeth?:[number,number];wrap?:number;moving?:boolean;
}) {
  const {r1,r2,center,span}=drive;
  const {x1,x2,y1,y2,tilt}=contacts(drive);
  const smallArc="M"+x1+" "+(-y1)+"A"+r1+" "+r1+" 0 0 0 "+x1+" "+y1;
  return <g fill="none" stroke={ink} strokeWidth="1.5">
    <path d={"M-12 0H"+(center+12)} strokeDasharray="6 4" opacity=".55"/>
    {[r1,r2].map((r,i)=>{
      const count=teeth?.[i];
      return <g key={i} transform={"translate("+(i?center:0)+" 0) rotate("+(-angle*r1/r)+")"}>
        <circle r={r} stroke={blue} strokeWidth="2" fill={blue} fillOpacity=".07"/>
        {count?sequence(count).map(j=>
          <path key={j} transform={"rotate("+(360*j/count)+")"} d={"M"+(r*.8)+" 0H"+r} stroke={blue} strokeWidth="1.6"/>
        ):<path d={"M0 0H"+r*.8} stroke={blue} strokeWidth="3.5"/>}
        <circle r={Math.min(r*.29,6)} fill={paper} strokeWidth="2"/>
      </g>;
    })}
    <path d={smallArc+"L"+x2+" "+y2+"A"+r2+" "+r2+" 0 1 0 "+x2+" "+(-y2)+"Z"}
      strokeWidth={teeth?2.2:4} strokeLinejoin="round"/>
    <g stroke={red} opacity={wrap}>
      <path d={smallArc} strokeWidth="5"/>
      <path d={"M"+x1+" "+y1+"L0 0 "+x1+" "+(-y1)} strokeDasharray="4 3" strokeWidth="2"/>
    </g>
    {moving && [-1,1].map(sign=>
      <g key={sign} transform={"translate("+x1+" "+(sign*y1)+") rotate("+(sign*tilt)+") translate("+span/2+" 0) scale("+sign+" 1)"}>
        <path d="M-18 0H16" stroke={red} strokeWidth="4"/>
        <path d="M18 0L5 -8V8Z" fill={red} stroke="none"/>
      </g>)}
  </g>;
}

// Both forces act on the isolated driving pulley. Their directions point
// along the free spans, independent of the transport direction of the belt.
export function Tensions({drive,tight,slack}: {drive:Geometry;tight:number;slack:number}) {
  const {x1,y1,tilt}=contacts(drive);
  return <g fill="none">
    {[tight,slack].map((force,i)=>{
      const sign=i?1:-1;
      const color=i?blue:red, end=force*.26, tip=Math.min(10,end*.64);
      return <g key={i} transform={"translate("+x1+" "+(sign*y1)+") rotate("+(sign*tilt)+")"}>
        <circle r="4.4" fill={color} stroke={paper} strokeWidth="1.5"/>
        <path d={"M0 0H"+(end-tip*.7)} stroke={color} strokeWidth="5"/>
        <path d={"M"+end+" 0l-"+tip+"-6v12Z"} fill={color} stroke="none"/>
      </g>;
    })}
  </g>;
}
