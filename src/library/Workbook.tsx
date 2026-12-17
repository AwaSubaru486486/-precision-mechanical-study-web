import type { ReadingPlace } from "../navigation/readingPlace";
import { observeViewport } from "../navigation/observeViewport";
import { ArrowUpRight, Check, GalleryHorizontalEnd, List } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { assetUrl, chapterLabel, type ChapterSummary, type Progress } from "../course/data";
import { useChapter } from "../course/useFile";
import { exercisePath } from "../course/courseIndex";
import { InlineMath } from "../reading/InlineMath";

type IndexProps = { chapters: ChapterSummary[]; progress: Progress; initial?: ReadingPlace["workbook"] };

const filters = ["全部", "待作答", "已有记录"] as const;
type Filter = typeof filters[number];
const answered = (progress: Progress, key: string) => !!progress.answers[key]?.trim();
function Sheet({ chapter, filter, progress, expanded }: { chapter: ChapterSummary; filter: Filter; progress: Progress; expanded:boolean }) {
  const sheet = useRef<HTMLElement>(null);
  const [nearby, setNearby] = useState(false);
  const exercises = chapter.questions.filter(q => filter === "全部" ||
    answered(progress, chapter.id + "/" + q.id) === (filter === "已有记录"));
  const shown = exercises.length > 0;
  useEffect(() => {
    if (nearby || !shown || !sheet.current) return;
    const stop = observeViewport([sheet.current], ([entry]) => {
      if (entry.isIntersecting) setNearby(true);
    }, { rootMargin: "240px 0px" });
    if (!stop) setNearby(true);
    return stop;
  }, [nearby, shown]);

  // Keep all links available to search and keyboard users before previews arrive.
  const data = useChapter(nearby && shown ? chapter : undefined);
  const questions = useMemo(() => new Map(data.value?.questions.map(q => [q.id, q])), [data.value]);
  const topics = useMemo(() => new Map(chapter.sections.map(s => [s.id, s.title])), [chapter]);
  if (!shown) return null;
  return <section className="sheet" ref={sheet}>
    <h2>{chapterLabel(chapter,true)}</h2>
    {data.error && <p className="sheet-error" role="alert">
      本章题目暂未加载。<button type="button" onClick={data.retry}>重新读取</button>
    </p>}
    <div className="sheet-grid" data-expanded={expanded || undefined} key={String(expanded)}>
      {exercises.map(q => {
        const full = questions.get(q.id);
        const statement = full?.publication === "authorized" ? full.statement : [];
        const figure = statement.find(block => block.type === "figure");
        const text = statement.find(block => block.type === "text");
        const done = answered(progress, chapter.id + "/" + q.id);
        const topic = topics.get(q.sectionId);
        return <a key={q.id} className="entry" href={"#"+exercisePath(chapter.id,q.id)}>
          <div><strong>习题 {q.number}</strong><small>{done && <Check size={14}/>}{done ? "已有记录" : "待作答"}</small></div>
          <div className="problem-preview" aria-busy={!full && !data.error}>
            {expanded && figure && text && <p><InlineMath text={text.text}/></p>}
            {figure ? <img src={assetUrl(figure.asset)} loading="lazy" alt={figure.alt}/> :
              text ? <p><InlineMath text={text.text}/></p> :
              full ? <p>请对照教材作答</p> :
              data.error ? <p>{topic}</p> : null}
          </div>
          <div>{data.error ? "打开习题" : topic}<ArrowUpRight size={20}/></div>
        </a>;
      })}
    </div>
  </section>;
}

export function Workbook({ chapters, progress, initial }: IndexProps) {
  const [filter, setFilter] = useState<Filter>(filters.find(f=>f===initial?.filter) ?? "全部");
  const [expanded,setExpanded]=useState(initial?.expanded ?? false);
  const keys = chapters.flatMap(ch => ch.questions.map(q => ch.id + "/" + q.id));
  const count = keys.filter(key => answered(progress, key)).length;
  const counts = [keys.length, keys.length-count, count];
  return <main id="main" className="wrap listing workbook" data-filter={filter} data-expanded={expanded || undefined}>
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
