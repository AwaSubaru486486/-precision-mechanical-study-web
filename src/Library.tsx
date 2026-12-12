import { ChapterPlate } from "./ChapterPlate";
import { ArrowUpRight, Check, Layers3, NotebookPen } from "lucide-react";
import type { CSSProperties } from "react";
import { chapterLabel, type ChapterSummary, type Progress } from "./data";
import { readingPath } from "./courseIndex";
import "./library.css";

type IndexProps = { chapters: ChapterSummary[]; progress: Progress };

export function Directory({ chapters, progress, home }: IndexProps & { home: boolean }) {
  const keys = chapters.flatMap(c => c.sections.map(s => c.id + "/" + s.id));
  const finished = keys.filter(key => progress.completed[key]).length;
  return <section className="directory">
    <header className="collection-title">
      {home ? <h2>课程目录</h2> : <h1><span className="route-title">章节目录</span></h1>}
      <div className="progress-readout">
        <span>已学完 <b>{finished}</b> / {keys.length} 小节</span>
        <progress value={finished} max={keys.length || 1} style={{"--segments":keys.length || 1} as CSSProperties} aria-label="小节完成进度"/>
      </div>
    </header>
    {chapters.map(c => <div className="volume" key={c.id}>
      <div className="jacket">
        <h3 aria-label={chapterLabel(c,true)}>
          {c.number !== null && <span>第 {c.number} 章</span>}{c.title}
        </h3>
        <div className="folio-print">
          <span aria-hidden="true">{String(c.number??0).padStart(2,"0")}</span>
          <div className="print-grid" aria-hidden="true"/>
          <ChapterPlate chapter={c.id}/>
        </div>
      </div>
      <div className="contents">
        {c.sections.map((s, i) => {
          const done = progress.completed[c.id+"/"+s.id];
          return <a key={s.id} href={"#"+readingPath(c.id,s.id)}>
            <span className="folio">{String(i+1).padStart(2,"0")}</span>
            <span><strong>{s.title}</strong>{s.goal && <small>{s.goal}</small>}</span>
            {done ? <Check aria-label="已学完"/> : <ArrowUpRight/>}
          </a>;
        })}
        {c.hasReview && <a className="review-entry" href={"#review/"+c.id}>
          <Layers3/><strong>章末复习</strong><ArrowUpRight/>
        </a>}
      </div>
    </div>)}
    {!chapters.length && <p>章节将在教材与课件核对后加入。</p>}
    <a className="to-workbook" href="#exercises"><NotebookPen/>打开习题册<ArrowUpRight/></a>
  </section>;
}
