import { useId, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Eye, EyeOff, Hand, MoveUpRight, Pencil, Undo2 } from "lucide-react";
import { assetUrl } from "../course/data";
import "./diagram-pad.css";

type Tool = "arrow" | "pen";
type Point = [number,number];
type Stroke = { tool: Tool; points: Point[] };

// A solution plate can also appear in the question pane. A localStorage
// write does not notify the other mounted copy in the same document.
const pads = new Set<(key:string, marks:Stroke[], stored:boolean)=>void>();

function read(key: string): Stroke[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(items) && items.every(item =>
      ["arrow","pen"].includes(item.tool) && Array.isArray(item.points) &&
      item.points.every((p: unknown) => Array.isArray(p) && p.length === 2 && p.every(n => Number.isFinite(n) && n >= 0 && n <= 1))
    )) return items;
  } catch { /* The figure remains usable without storage. */ }
  return [];
}

function point(e: PointerEvent<SVGSVGElement>): Point {
  const r = e.currentTarget.getBoundingClientRect();
  const unit = (x: number) => Math.round(Math.max(0,Math.min(x,1))*10000)/10000;
  return [unit((e.clientX-r.left)/r.width),unit((e.clientY-r.top)/r.height)];
}

export function DiagramPad({asset,alt}: {asset:string; alt:string}) {
  const key = ["precision-ink", "v1", import.meta.env.MODE, import.meta.env.BASE_URL, asset].join("/");
  const [marks, setMarks] = useState(()=>read(key));
  const [tool,setTool]=useState<Tool>("arrow");
  const [visible,show]=useState(true);
  const [scale,setScale]=useState(1);
  const zoom=scale>1;
  const touches=useRef(new Map<number,Point>());
  const pinch=useRef<{distance:number;scale:number;focus:Point;center:Point}>();
  const [pan,setPan]=useState(false);
  const frame=useRef<HTMLDivElement>(null);
  const grab=useRef<Point>();
  useLayoutEffect(()=>{
    const viewport=frame.current!;
    const gesture=pinch.current;
    if(gesture){
      const rect=viewport.getBoundingClientRect(), image=surface.current!.getBoundingClientRect();
      viewport.scrollTo(image.width*gesture.focus[0]-gesture.center[0]+rect.left,
        image.height*gesture.focus[1]-gesture.center[1]+rect.top);
    }else{
      viewport.scrollTo((viewport.scrollWidth-viewport.clientWidth)/2,(viewport.scrollHeight-viewport.clientHeight)/2);
    }
  },[scale]);
  const [stored,setStored]=useState(true);
  const persisted = useRef(true);
  useLayoutEffect(()=>{
    function update(changed:string, items:Stroke[], saved:boolean) {
      if (changed!==key) return;
      setMarks(items);
      setStored(saved);
      persisted.current = saved;
    }
    function receive(event: StorageEvent) {
      if (persisted.current && (event.key === key || event.key === null) &&
          (event.storageArea == null || event.storageArea === localStorage)) update(key, read(key), true);
    }
    update(key, read(key), true);
    pads.add(update);
    window.addEventListener("storage", receive);
    return ()=>{
      pads.delete(update);
      window.removeEventListener("storage", receive);
    };
  },[key]);
  const [draft,draw]=useState<Stroke>();
  const surface=useRef<SVGSVGElement>(null);
  const arrow=useId();
  const [size,resize]=useState({w:0,h:0});
  useLayoutEffect(()=>{
    const observer = new ResizeObserver(([{contentRect:r}]) => resize({w:r.width,h:r.height}));
    observer.observe(surface.current!);
    return ()=>observer.disconnect();
  },[]);
  function commit(items: Stroke[]) {
    let saved=true;
    try {
      if (items.length) localStorage.setItem(key,JSON.stringify(items));
      else localStorage.removeItem(key);
    } catch { saved=false; }
    for (const update of pads) update(key,items,saved);
  }
  function fingers(){
    const [p,q]=touches.current.values();
    const center:Point=[(p[0]+q[0])/2,(p[1]+q[1])/2];
    return {center,distance:Math.max(1,Math.hypot(p[0]-q[0],p[1]-q[1]))};
  }
  function release(e:PointerEvent<SVGSVGElement>){
    touches.current.delete(e.pointerId);
    if(touches.current.size<2) pinch.current=undefined;
    draw(undefined);
    grab.current=undefined;
  }
  function start(e:PointerEvent<SVGSVGElement>) {
    if(e.pointerType==="touch"){
      e.currentTarget.setPointerCapture(e.pointerId);
      touches.current.set(e.pointerId,[e.clientX,e.clientY]);
      if(touches.current.size===2){
        const {center,distance}=fingers();
        const r=e.currentTarget.getBoundingClientRect();
        pinch.current={center,distance,scale,focus:[(center[0]-r.left)/r.width,(center[1]-r.top)/r.height]};
        grab.current=undefined;
        draw(undefined);
        return;
      }
    }
    if (!e.isPrimary || e.button!==0) return;
    if (zoom && (pan || !visible)) {
      const view=frame.current!;
      grab.current=[view.scrollLeft+e.clientX,view.scrollTop+e.clientY];
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (!visible) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draw({tool,points:[point(e)]});
  }
  function trace(e:PointerEvent<SVGSVGElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    if(pinch.current && touches.current.has(e.pointerId)){
      touches.current.set(e.pointerId,[e.clientX,e.clientY]);
      const {center,distance}=fingers();
      pinch.current.center=center;
      const next=Math.max(1,Math.min(3,pinch.current.scale*distance/pinch.current.distance));
      setScale(next);
      setPan(next>1);
      return;
    }
    if(touches.current.has(e.pointerId)) touches.current.set(e.pointerId,[e.clientX,e.clientY]);
    if (grab.current) {
      frame.current!.scrollTo(grab.current[0]-e.clientX,grab.current[1]-e.clientY);
      return;
    }
    if (!draft) return;
    const pos=point(e);
    const points=draft.tool==="arrow" ? [draft.points[0],pos] : [...draft.points,pos];
    if (e.type==="pointerup") {
      const [x,y]=points[0];
      if (points.some(p=>Math.hypot((x-p[0])*size.w,(y-p[1])*size.h)>5))
        commit([...marks,{tool:draft.tool,points}]);
      draw(undefined);
    } else draw({...draft,points});
  }

  return <>
    <div className="ink-tools" role="group" aria-label="图上标记">
      {(["arrow","pen"] as const).map(mode=>(
        <button key={mode} aria-pressed={visible && !pan && mode===tool} onClick={()=>{show(true); setPan(false); setTool(mode);}}>
          {mode==="arrow"?<><MoveUpRight size={18} aria-hidden="true"/>箭头</>:<><Pencil size={16} aria-hidden="true"/>画笔</>}
        </button>
      ))}
      {zoom && <button aria-label="平移题图" aria-pressed={pan || !visible} onClick={()=>setPan(true)}><Hand size={18} aria-hidden="true"/></button>}
      <button disabled={!visible || !marks.length} onClick={()=>commit(marks.slice(0,-1))}><Undo2 size={17} aria-hidden="true"/>撤销</button>
      <button aria-pressed={zoom} aria-label={zoom?"恢复大小":"放大两倍"} onClick={()=>{setScale(zoom?1:2);setPan(!zoom);}}>{zoom?"1×":"2×"}</button>
      <button aria-pressed={!visible} onClick={()=>show(!visible)}>
        {visible?<><Eye size={18} aria-hidden="true"/>原图</>:<><EyeOff size={18} aria-hidden="true"/>标记</>}
      </button>
    </div>
    <div className="ink-frame" ref={frame} data-zoom={zoom || undefined}
      tabIndex={zoom ? 0 : undefined} role={zoom ? "region" : undefined} aria-label={zoom ? "放大的题图" : undefined}>
    <div className="ink-paper" style={{width:scale*100+"%"}}>
      <img src={assetUrl(asset)} alt={alt} draggable="false"/>
      <svg ref={surface} aria-hidden="true" data-visible={visible || undefined} data-pan={zoom && (pan || !visible) || undefined}
        onPointerDown={start} onPointerMove={trace} onPointerUp={trace} onLostPointerCapture={release} onPointerCancel={release}>
        <defs><marker id={arrow} markerWidth="6" markerHeight="6" orient="auto" refX="5.8" refY="3">
          <path d="M0 0L6 3L0 6L1.5 3Z" fill="var(--force-ink, #df4012)"/>
        </marker></defs>
        {visible && (draft ? [...marks,draft] : marks).map(({tool,points},i)=>
          <polyline key={i} points={points.map(([x,y])=>[x*size.w,y*size.h].join(",")).join(" ")}
            stroke={tool==="arrow"?"var(--force-ink, #df4012)":"var(--note-ink, #1643ef)"} fill="none" strokeLinecap="round" strokeLinejoin="round"
            strokeWidth={tool==="arrow"?3:2.5} markerEnd={tool==="arrow"?'url(#'+arrow+')':undefined}/>
        )}
      </svg>
    </div>
    </div>
    <div className="ink-help" aria-live="polite">
      {!stored?"浏览器无法保存，标记仅在本页保留":!visible?"正在查看原图":pan?"拖动平移，选箭头或画笔继续标记":marks.length?"标记已保存在此浏览器":"单指画"+(tool==="arrow"?"箭头":"标记")+"，双指缩放题图"}
    </div>
  </>;
}
