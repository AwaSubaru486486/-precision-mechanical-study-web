import { ChapterPlate } from "./ChapterPlate";
import { ArrowUpRight, Check, Layers3, NotebookPen } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { observeViewport } from "../navigation/observeViewport";
import { chapterLabel, type ChapterSummary, type PlannedChapter, type Progress } from "../course/data";
import { readingPath } from "../course/courseIndex";
import "./library.css";

type IndexProps = { chapters: ChapterSummary[]; planned?: PlannedChapter[]; progress: Progress };

export function Directory({ chapters, planned, progress, home }: IndexProps & { home: boolean }) {
  const directory = useRef<HTMLElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rows = directory.current!.querySelectorAll(".volume");
    return observeViewport(rows, (entries, observer) => {
      let order = 0;
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting || !(target instanceof HTMLElement)) continue;
        observer.unobserve(target);
        target.style.setProperty("--stagger", ([0, 50, 90][order++] ?? 120) + "ms");
        target.dataset.arrived = "";
      }
    }, {rootMargin:"40px 0px"});
  }, [chapters, planned]);
  const [hover, setHover] = useState<string>();
  const [focus, setFocus] = useState<string>();
  const keys = chapters.flatMap(c => c.sections.map(s => c.id + "/" + s.id));
  const finished = keys.filter(key => progress.completed[key]).length;
  const entries: Array<
    | { kind: "ready"; order: number; chapter: ChapterSummary }
    | { kind: "planned"; order: number; chapter: PlannedChapter }
  > = [
    ...chapters.map((chapter, index) => ({ kind: "ready" as const, order: chapter.number ?? -1000 + index, chapter })),
    ...(planned ?? []).map(chapter => ({ kind: "planned" as const, order: chapter.number, chapter })),
  ].sort((a, b) => a.order - b.order);
  return <section className="directory" ref={directory}>
    <header className="collection-title">
      {home ? <h2>课程目录</h2> : <h1><span className="route-title">章节目录</span></h1>}
      <div className="progress-readout">
        <span>已学完 <b>{finished}</b> / {keys.length} 小节</span>
        <progress value={finished} max={keys.length || 1} style={{"--segments":keys.length || 1} as CSSProperties} aria-label="小节完成进度"/>
      </div>
    </header>
    {entries.map(entry => entry.kind === "ready" ? (() => {
      const c = entry.chapter;
      return <div className="volume" key={c.id}>
        <div className="jacket">
          <h3 aria-label={chapterLabel(c,true)}>
            {c.number !== null && <span>第 {c.number} 章</span>}{c.title}
          </h3>
          <div className="folio-print">
            <span aria-hidden="true">{String(c.number??0).padStart(2,"0")}</span>
            <div className="print-grid" aria-hidden="true"/>
            <ChapterPlate chapter={c.id} preview={hover ?? focus}/>
          </div>
        </div>
        <div className="contents">
          {c.sections.map((s, i) => {
            const done = progress.completed[c.id+"/"+s.id];
            const path = readingPath(c.id,s.id);
            return <a key={s.id} href={"#"+path}
              onPointerEnter={e=>{if(e.pointerType==="mouse")setHover(path);}}
              onPointerLeave={()=>setHover(undefined)}
              onFocus={e=>{if(e.currentTarget.matches(":focus-visible"))setFocus(path);}}
              onBlur={()=>setFocus(undefined)}>
              <span className="folio">{String(i+1).padStart(2,"0")}</span>
              <span><strong>{s.title}</strong>{s.goal && <small>{s.goal}</small>}</span>
              {done ? <Check aria-label="已学完"/> : <ArrowUpRight/>}
            </a>;
          })}
          {c.hasReview && <a className="review-entry" href={"#review/"+c.id}>
            <Layers3/><strong>章末复习</strong><ArrowUpRight/>
          </a>}
        </div>
      </div>;
    })() : (() => {
      const p = entry.chapter;
      return <div className="volume volume-planned" key={p.id}>
        <div className="jacket">
          <h3 aria-label={chapterLabel(p,true)}>
            <span>第 {p.number} 章</span>{p.title}
          </h3>
        </div>
        <div className="contents">
          <p className="planned-note">{p.note ?? "本章内容留空，待后续核对补充。"}</p>
        </div>
      </div>;
    })())}
    {!chapters.length && <p>章节将在教材与课件核对后加入。</p>}
    <a className="to-workbook" href="#exercises"><NotebookPen/>打开习题册<ArrowUpRight/></a>
  </section>;
}
