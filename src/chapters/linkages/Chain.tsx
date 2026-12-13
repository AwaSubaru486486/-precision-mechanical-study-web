import { ink, blue, paper } from "../../experiments/Board";
import type { Point, pose } from "../../experiments/kinematics";

export const red = "var(--vermilion)";
export const xy = (p:Point) => p.x+","+p.y;
export type Pose = NonNullable<ReturnType<typeof pose>>;

// Model coordinates are millimetres, y up. Apply the camera transform only once.
export function Pin({point,fixed=false}: {point:Point;fixed?:boolean}) {
  return <g transform={"translate("+xy(point)+")"} stroke={ink} strokeWidth=".95" fill={paper}>
    {fixed && <path d="M0 0L-4 -6H4ZM-6 -6H6M-3 -6l-2-2m6 2-2-2m6 2-2-2"/>}
    <circle r="2.7"/>
  </g>;
}

export function Chain({state}: {state:Pose}) {
  const {A,B,C,D}=state;
  return <g fill="none" stroke={ink} strokeLinecap="round">
    <path d={"M"+xy(A)+"L"+xy(D)} strokeDasharray="4 2" strokeWidth=".75"/>
    <path d={"M"+xy(B)+"L"+xy(C)} strokeWidth="2.7"/>
    <path d={"M"+xy(C)+"L"+xy(D)} stroke={blue} strokeWidth="3.6"/>
    <path d={"M"+xy(A)+"L"+xy(B)} stroke={red} strokeWidth="3.6"/>
    <Pin point={A} fixed/><Pin point={D} fixed/>
    <Pin point={B}/><Pin point={C}/>
  </g>;
}
