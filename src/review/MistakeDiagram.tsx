import { useId, type ReactNode } from "react";
import { designs, lookup } from "../chapters";
import { useFile } from "../course/useFile";
import "./mistake-diagram.css";

type Sketch = { label:string; hints:Record<string,string>; drawing:ReactNode };
export type Sketches = Record<string, (markers: { arrow: string; force: string; option?: string }) => Sketch>;

async function loadSketches(id: string) {
  return (await designs.get(id)?.mistakes())?.default;
}

// Begin loading at the start of the round, so changing questions does not
// briefly collapse the feedback. Text remains available if the image fails.
export function useSketch(path?: string) {
  const [, chapter, section] = path?.split("/") ?? [];
  const { value } = useFile(chapter, loadSketches);
  return lookup(value, section);
}

export function MistakeDiagram({draw, option}:{draw:Sketches[string]; option:string}) {
  const id=useId();
  const guide = draw({arrow:"url(#"+id+"line)", force:"url(#"+id+"force)", option});
  const hint=lookup(guide.hints, option);
  if (!hint) return null;
  return <figure className="mistake-diagram">
    <figcaption>{hint}</figcaption>
    <svg viewBox="0 0 340 106" role="img" aria-label={guide.label} fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        {["line","force"].map(kind=><marker id={id+kind} key={kind} markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto">
          <path d="M0 0 5 2.5 0 5Z" stroke="none" fill={kind==="line"?"var(--board)":"var(--vermilion)"}/>
        </marker>)}
      </defs>
      {guide.drawing}
    </svg>
  </figure>;
}
