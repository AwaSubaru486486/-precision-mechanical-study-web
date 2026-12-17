// Overlay coordinates use the public redrawn figure's own viewBox. The source
// remains available for comparison and for the independent annotation pad.
import { useId } from "react";

type Segment = [number,number,number,number];
type Label = [number,number,string];
type Marks = {
  forces?:Segment[]; reactions?:Segment[];
  arms?:string; axis?:string; labels?:Label[];
};
type Plate = {
  asset: string;
  viewBox: [number, number, number, number];
  steps: Marks[];
};
export type Guide = Omit<Plate,"steps"> & {
  steps: (Marks & {title:string; start:number})[];
  note?: string;
  supplement?: Plate & {block:number};
};

export type Overlay = { guide: Plate; step: number };

export function PlateOverlay({guide,index}:{guide:Plate;index:number}){
  const id=useId();
  const step=guide.steps[index];
  if(!step) return null;
  return <svg className="solution-layer" viewBox={guide.viewBox.join(" ")} aria-hidden="true">
    <g key={index} fill="none" strokeLinejoin="round" strokeWidth="3">
      {step.axis && <path stroke="var(--blue)" d={step.axis}/>}
      {step.arms && <path stroke="var(--copper)" strokeDasharray="6 3" d={step.arms}/>}
      {[step.forces,step.reactions].map((arrows,i)=><g key={i} color={i?"var(--blue)":"var(--vermilion)"}>
        <defs><marker id={id+i} markerWidth="4" markerHeight="4" refX="4" refY="2" orient="auto">
          <path fill="currentColor" stroke="none" d="M0 0L4 2 0 4Z"/>
        </marker></defs>
        {arrows?.map(([x,y,u,v],j)=><path key={j} d={'M'+x+' '+y+'L'+u+' '+v} stroke="currentColor" markerEnd={"url(#"+id+i+")"}/>)}
      </g>)}
      {step.labels?.map(([x,y,label],i)=><text x={x} y={y} key={i} textAnchor="middle" fill="var(--ink)" stroke="var(--paper)" paintOrder="stroke">{label}</text>)}
    </g>
  </svg>;
}
