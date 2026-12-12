import { ChapterPlate } from "./ChapterPlate";
import { ArrowUpRight, Check, Layers3, NotebookPen, GalleryHorizontalEnd, List } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { assetUrl, chapterLabel, type ChapterSummary, type Progress } from "./data";
import { useFile } from "./useFile";
import type { ChapterData } from "./data";
import { readingPath, exercisePath } from "./Study";
import { InlineMath } from "./InlineMath";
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

const filters = ["全部", "待作答", "已有记录"] as const;
type Filter = typeof filters[number];
const answered = (progress: Progress, key: string) => !!progress.answers[key]?.trim();
function Sheet({ chapter, filter, progress, expanded }: { chapter: ChapterSummary; filter: Filter; progress: Progress; expanded:boolean }) {
  const data = useFile<ChapterData>(chapter.file);
  const exercises = chapter.questions.filter(q => filter === "全部" ||
    answered(progress, chapter.id + "/" + q.id) === (filter === "已有记录"));
  if (!exercises.length) return null;
  return <section className="sheet">
    <h2>{chapterLabel(chapter,true)}</h2>
    <div className="sheet-grid" data-expanded={expanded || undefined} key={String(expanded)}>
      {exercises.map(q => {
        const full = data?.value?.questions.find(item => item.id === q.id);
        const statement = full?.publication === "authorized" ? full.statement : [];
        const figure = statement.find(block => block.type === "figure");
        const text = statement.find(block => block.type === "text");
        const done = answered(progress, chapter.id + "/" + q.id);
        const topic = chapter.sections.find(s => s.id === q.sectionId)?.title;
        return <a key={q.id} className="entry" href={"#"+exercisePath(chapter.id,q.id)}>
          <div><strong>习题 {q.number}</strong><small>{done && <Check size={14}/>}{done ? "已有记录" : "待作答"}</small></div>
          <div className="problem-preview">
            {expanded && figure && text && <p><InlineMath text={text.text}/></p>}
            {figure ? <img src={assetUrl(figure.asset)} loading="lazy" alt={figure.alt}/> :
              <p><InlineMath text={text?.text ?? topic ?? ""}/></p>}
          </div>
          <div>{topic}<ArrowUpRight size={20}/></div>
        </a>;
      })}
    </div>
  </section>;
}

export function Workbook({ chapters, progress }: IndexProps) {
  const [filter, setFilter] = useState<Filter>("全部");
  const [expanded,setExpanded]=useState(false);
  const keys = chapters.flatMap(ch => ch.questions.map(q => ch.id + "/" + q.id));
  const count = keys.filter(key => answered(progress, key)).length;
  const counts = [keys.length, keys.length-count, count];
  return <main id="main" className="wrap listing workbook">
    <header className="collection-title">
      <h1><span className="route-title">习题册</span></h1>
      <button className="sheet-switch" aria-pressed={expanded} onClick={()=>setExpanded(!expanded)}>
        {expanded?<><GalleryHorizontalEnd size={18}/>按图浏览</>:<><List size={18}/>展开题干</>}
      </button>
      <div className="filter-switch" role="group" aria-label="按解题记录筛选">
        {filters.map((value,i) => <button key={value} aria-pressed={value===filter}
          onClick={() => setFilter(value)}>{value} <span>{counts[i]}</span></button>)}
      </div>
    </header>
    {chapters.filter(ch => ch.questions.length).map(chapter =>
      <Sheet key={chapter.id} chapter={chapter} progress={progress} expanded={expanded} filter={filter}/>)}
    {counts[filters.indexOf(filter)] === 0 && <p className="blank-sheet" role="status">
      {!keys.length ? "习题将在课程资料核对后加入。" :
        filter === "已有记录" ? "还没有解题记录。选一道题，写下你的第一步。" : "每道题都已有解题记录。"}
    </p>}
  </main>;
}
