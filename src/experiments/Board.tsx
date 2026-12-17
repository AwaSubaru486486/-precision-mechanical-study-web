import { createContext, useContext, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";

export const ink = "var(--ink)", blue = "var(--board)", hot = "var(--signal)", paper = "var(--paper)";
export const sequence = (n: number) => Array.from({length:n}, (_,i) => i);

// Reuse the drawing for the tracing. Only the live sheet defines markers and controls.
export const Layer = createContext<"solo" | "current" | "reference">("solo");

export function Board({ children, result, control, record = result }: {
  children: ReactNode; result: ReactNode; control: ReactNode; record?: ReactNode;
}) {
  const layer = useContext(Layer);
  if (layer === "reference") return <>
    <svg viewBox="0 0 440 212" fill="none" stroke={ink} aria-hidden="true">{children}</svg>
    <div className="tracing-value"><span>定格</span><div>{record}</div></div>
  </>;
  return <div className="principle" role="group" aria-label="动手验证">
    <svg viewBox="0 0 440 212" fill="none" stroke={ink} aria-hidden="true">
      <defs>
        <clipPath id="thread"><path d="M78 112H334V134H78Z"/></clipPath>
        <pattern id="section-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <path stroke={blue} d="M0 0v6" strokeWidth="2"/>
        </pattern>
        {[hot,ink].map((color,i)=><marker key={i} id={i?"axis-tip":"force-tip"} markerWidth="5" markerHeight="5" refX="4.85" refY="2.5" orient="auto-start-reverse">
          <path fill={color} stroke="none" d="M0 0 5 2.5 0 5Z"/>
        </marker>)}
      </defs>
      {children}
    </svg>
    <div className="experiment-line">{control}<output>{layer === "current" && <span className="live-label">当前 </span>}{result}</output></div>
  </div>;
}

export type Setting = { value: number; set: (n: number) => void };
export function Choices({names,active,choose}: {
  names:readonly string[]; active:(i:number)=>boolean; choose:(i:number)=>void;
}) {
  return <div className="mechanism-choices">{names.map((name,i)=>
    <button type="button" key={name} aria-pressed={active(i)} onClick={()=>choose(i)}>{name}</button>)}</div>;
}

type DialProps = Setting & { name: string; min: number; max: number; step?: number; unit: string };
export function Dial({ name, min, max, step=1, value, set, unit }: DialProps) {
  return <label className="dial">
    <span>{name}</span>
    <input type="range" min={min} max={max} step={step} value={value}
      aria-label={name} aria-valuetext={value+unit} onChange={e => set(e.target.valueAsNumber)}/>
  </label>;
}

export function Switch({ action, run }: { action: string; run: () => void }) {
  return <button className="switch-drawing" onClick={run}>{action}<ArrowRight size={17}/></button>;
}
