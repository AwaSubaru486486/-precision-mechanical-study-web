import { useRef, useState, type PointerEvent } from "react";
import { ScanLine } from "lucide-react";
import stage from "./plates/stage.webp";
import stageInk from "./plates/stage-ink.webp";
import beam from "./plates/beam.webp";
import beamInk from "./plates/beam-ink.webp";

const plates: Record<string, [string, string, string]> = {
  introduction: ["丝杠滑台", stage, stageInk],
  statics: ["简支梁", beam, beamInk],
};

// Both layers use the same camera. Move only the cut, so bores and shafts stay registered.
export function ChapterPlate({ chapter, ink = false }: { chapter: string; ink?: boolean }) {
  const [cut, setCut] = useState(ink ? 0 : 68);
  const start = useRef<number | null>(null);
  const dragged = useRef(false);
  if (!Object.hasOwn(plates, chapter)) return null;
  const [name, solid, lines] = plates[chapter];
  function compare(e: PointerEvent<HTMLButtonElement>) {
    if (start.current === null || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    if (!dragged.current && Math.abs(e.clientX - start.current) < 6) return;
    dragged.current = true;
    const bounds = e.currentTarget.getBoundingClientRect();
    setCut(Math.min(100, Math.max(0, (e.clientX - bounds.left) * 100 / bounds.width)));
  }
  return <button className="plate" aria-label={name + "，切换实物与线稿"}
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      dragged.current = false;
      start.current = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={compare}
    onLostPointerCapture={() => { start.current = null; }}
    onClick={e => { if (!dragged.current || e.detail === 0) setCut(cut >= 50 ? 0 : 100); }}>
    <span className="plate-art">
      <img src={lines} width="960" height="590" alt="" draggable="false" loading="lazy"/>
      <img src={solid} width="960" height="590" alt="" draggable="false" loading="lazy"
        style={{clipPath: "inset(0 " + (100-cut) + "% 0 0)"}}/>
      <i style={{left: cut+"%", opacity: Number(cut > 0 && cut < 100)}}/>
    </span>
    <span className="plate-label">{name}<span><ScanLine size={15}/>{cut >= 50 ? "看线稿" : "看实物"}</span></span>
  </button>;
}
