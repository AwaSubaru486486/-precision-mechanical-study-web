import type { Guide } from "../figures/solutionPlates";
import { Solution, solutionView, type GuideState } from "../figures/Solution";
import { useSectionTurn } from "./useSectionTurn";
import { Blocks } from "./Blocks";
import { exercisePath, readingPath, type Lesson } from "../course/courseIndex";
import { designs } from "../chapters";
import { Principle, type Experiment } from "../experiments/Principle";
import { ReadingSelection } from "./ReadingSelection";
import { ReadingMap } from "./ReadingMap";
import { LessonCheck } from "./LessonCheck";
import { InlineMath } from "./InlineMath";
import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Play, ArrowUpRight, PenLine, Bookmark, Check, ChevronDown, ChevronRight, ChevronLeft } from "lucide-react";
import { type UpdateProgress, chapterLabel, type ChapterData, type Progress } from "../course/data";
import { useRoundSession } from "../review/RoundSession";
import { Missing } from "../Missing";

// Exercises and focus mode have no desktop outline. Keep this readout
// separate from "已学完" and remeasure when a hint or solution unfolds.
function ReadingLine() {
  const line = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const bar = line.current!;
    let frame = 0;
    function read() {
      frame = 0;
      const distance = document.documentElement.scrollHeight - innerHeight;
      const ratio = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(read); };
    const size = new ResizeObserver(queue);
    size.observe(document.body);
    read();
    window.addEventListener("scroll", queue, {passive:true});
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);
  return <div ref={line} className="reading-line" aria-hidden="true"/>;
}

// Native details owns keyboard, focus and open state. Move the following
// controls from their old positions without animating the solution's height.
function fold(event: MouseEvent<HTMLDivElement>) {
  const summary = event.target instanceof Element && event.target.closest("summary");
  const details = summary && summary.parentElement;
  if (!details || details.parentElement !== event.currentTarget || !event.detail ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const before = details.offsetHeight;
  requestAnimationFrame(() => {
    if (!details.isConnected) return;
    const shift = before - details.offsetHeight;
    if (!shift || Math.abs(shift) > innerHeight) return;
    for (let row = details.nextElementSibling; row; row = row.nextElementSibling) {
      row.animate([{transform:`translateY(${shift}px)`}, {transform:"none"}],
        {duration:180, easing:"cubic-bezier(.18,.82,.23,1)"});
    }
  });
}

// Give the title break opportunities between words, including in the mobile spread.
function LessonTitle({ text }: { text: string }) {
  if (!("Segmenter" in Intl)) return text;
  const words = new Intl.Segmenter("zh", {granularity: "word"}).segment(text);
  return <>{Array.from(words, ({segment, index}) => <span key={index} style={{whiteSpace:"nowrap"}}>{segment}</span>)}</>;
}

function LessonNavigation({data, current}: {data:ChapterData; current:number}) {
  const compact = data.sections.length > 9;
  return <>
    {!compact && <div className="lesson-tabs">
      {data.sections.map((s,i) => <a key={s.id} aria-label={s.title} title={s.title}
        aria-current={current === i ? "page" : undefined} href={"#" + readingPath(data.id, s.id)}>
        {String(i+1).padStart(2,"0")}
      </a>)}
      {data.review && <a href={"#review/" + data.id}>章末复习</a>}
    </div>}
    <label className="lesson-picker" data-compact={compact || undefined}>
      第 {current+1} / {data.sections.length} 节 <ChevronDown size={16}/>
      <select aria-label="切换小节" value={readingPath(data.id, data.sections[current].id)}
        onChange={e => location.hash = e.currentTarget.value}>
        {data.sections.map((s,i) => <option value={readingPath(data.id,s.id)} key={s.id}>
          {i+1}　{s.title}
        </option>)}
        {data.review && <option value={"review/"+data.id}>章末复习</option>}
      </select>
    </label>
  </>;
}

function LessonNotes({noteKey,progress,update}: {noteKey:string; progress:Progress; update:UpdateProgress}) {
  const saved = progress.notes?.[noteKey] ?? "";
  const copies = progress.noteCopies?.[noteKey];
  const previous = useRef(saved);
  const [draft,setDraft] = useState<string>();
  function edit(text:string) {
    update({type:"notes",key:noteKey,text,previous:previous.current});
    previous.current = text;
    setDraft(text);
  }
  function choose(text:string) {
    update({type:"notes",key:noteKey,text,previous:saved,resolved:copies});
    previous.current = text;
    setDraft(undefined);
  }
  return <details className="lesson-notes">
    <summary>{saved.trim() || copies ? "我的笔记" : "写一条笔记"}{copies && " · 有其他版本"}</summary>
    <textarea aria-label="小节笔记" placeholder="记下这节最容易忘的一点"
      value={draft ?? saved} onFocus={()=>{previous.current=saved;setDraft(saved);}}
      onBlur={()=>setDraft(undefined)} onChange={e=>edit(e.target.value)}/>
    {copies && <div className="note-copies">
      <p role="status">另一标签页也编辑了这条笔记。选择后只保留选中的版本。</p>
      <button onClick={()=>choose(saved)}>保留当前笔记</button>
      {copies.map((text,i)=><div key={i}>
        <p>{text}</p>
        <button onClick={()=>choose(text)}>使用此版本</button>
      </div>)}
    </div>}
  </details>;
}

export function Study({
  data,
  sections,
  id,
  exercise,
  experiment,
  plate,
  progress,
  update,
}: {
  data: ChapterData;
  sections: Lesson[];
  id: string;
  exercise: boolean;
  experiment?: Experiment;
  plate?: Guide;
  progress: Progress;
  update: UpdateProgress;
}) {
  const { saved } = useRoundSession();
  const pages = useRef<HTMLDivElement>(null);
  const [guide, setGuide] = useState<GuideState>();
  const [focus, setFocus] = useState(false);
  const question = exercise
    ? data.questions.find((q) => q.id === id)
    : undefined;
  const section = data.sections.find(
    (s) => s.id === (exercise ? question?.sectionId : id),
  );
  const pos=sections.findIndex(s=>s.path===readingPath(data.id,id));
  const swipe=useSectionTurn(sections[pos-1]?.path,sections[pos+1]?.path);
  if (!section || (exercise && !question)) return <Missing />;
  const textbookPages = question ? question.textbookPages : section.textbookPages;
  const key = data.id + "/" + id;
  const mistakeKey = exercise ? exercisePath(data.id,id) : readingPath(data.id,id);
  const marked=!!progress.mistakes?.[mistakeKey];
  function mark(wrong:boolean) {
    update({ type: "mistakes", key: mistakeKey, checked: wrong });
  }
  const questions = data.questions.filter((q) => q.sectionId === section.id);
  const questionIndex = data.questions.findIndex(q => q.id === id);
  const previous = data.questions[questionIndex - 1];
  const next = data.questions[questionIndex + 1];
  const current = data.sections.indexOf(section);
  const figure = question?.publication === "authorized"
    ? question.statement.find(b => b.type === "figure" && b.asset === plate?.asset)
    : undefined;
  const {alternate,overlay} = solutionView(plate,question?.solution ?? [],guide);
  const selected = guide?.supplement && alternate ? alternate : figure;
  const plan = designs.get(data.id)?.plan;
  return (
    <main id="main" className={"reading wrap " + (question ? "exercise-reading" : "lesson-reading")} data-focus={focus || undefined}>
      {(question || focus) && <ReadingLine/>}
      <article>
        <nav className="paper-bar" aria-label={question ? "习题导航" : "章节导航"}>
          {saved?.lesson === mistakeKey ? (
            <a className="return-round" href={saved.origin}>
              <ChevronLeft size={17}/>{saved.index === saved.deck.length
                ? "返回快测结果" : "返回快测 · " + (saved.index+1) + "/" + saved.deck.length}
            </a>
          ) : <a href={question ? "#exercises" : "#library"}>
            <ChevronLeft size={17}/>{question ? "返回习题册" : "返回章节目录"}
          </a>}
          {question ? <div>
            {previous && <a href={"#" + exercisePath(data.id, previous.id)}><ChevronLeft size={16}/>上一题</a>}
            {next && <a href={"#" + exercisePath(data.id, next.id)}>下一题<ChevronRight size={16}/></a>}
          </div> : <LessonNavigation data={data} current={current}/>}
        </nav>
        <div className="paper-title">
          <div className="paper-intro" {...(question?{}:swipe)}>
            <div className="source">
              {chapterLabel(data)}{textbookPages && "　·　" + textbookPages}
            </div>
            <h1><span className="route-title">{question ? "习题 " + question.number : <LessonTitle text={section.title}/>}</span></h1>
            {!question && section.learning && <>
              <p className="learning-goal"><InlineMath text={section.learning.goal}/></p>
              <div className="key-idea"><strong>核心理解</strong>
                <p><InlineMath text={section.learning.keyIdea}/></p>
              </div>
            </>}
          </div>
          {!question && (experiment || plan?.lesson === section.id) && <div className="principle-page">
            <div style={{viewTransitionName:plan?.lesson===section.id?"specimen-"+plan.model:undefined}}>
              {experiment && <Principle experiment={experiment}/>}
            </div>
            {plan?.lesson===section.id && <a className="play-lesson" href={"#lab/"+data.id}>
              <span><Play size={13} fill="currentColor"/></span>
              {plan.name}演示 · {plan.subtitle}
              <ArrowUpRight size={16}/>
            </a>}
          </div>}
        </div>
        {question ? (
          <div className="workpad">
            <div className="question-page">
            {question.publication === "authorized" ? (
              <>
                <section className="exercise-statement" aria-label="题目">
                  <div className="exercise-copy"><Blocks items={question.statement.filter(block => block.type !== "figure")} /></div>
                  <div className="exercise-figures"><Blocks key={selected?.type==="figure"?selected.asset:undefined}
                    overlay={overlay} items={question.statement.filter(block => block.type === "figure")
                      .map(block=>block===figure && selected ? selected : block)} /></div>
                </section>
                {question.given && (
                  <>
                    <h3>已知条件</h3>
                    <Blocks items={question.given} />
                  </>
                )}
              </>
            ) : (
              <p>
                请对照教材「{chapterLabel(data)}」第 {question.number} 题作答。
              </p>
            )}
            </div>
            <div className="answer-page" onClickCapture={fold}>
            <details className="answer">
              <summary>
                <span className="answer-title">
                  <PenLine size={19}/>我的解题记录
                  {progress.answers[key]?.trim() && <small>已记录</small>}
                </span>
              </summary>
              <textarea
                aria-label="我的解题记录"
                value={progress.answers[key] ?? ""}
                onChange={(e) =>
                  update({ type: "answers", key, text: e.target.value })
                }
                placeholder="写下思路、步骤或答案"
              />
            </details>
            <details>
              <summary>解题提示</summary>
              <Blocks items={question.hints} />
            </details>
            <Solution items={question.solution} state={guide} set={setGuide}
              plan={plate} figure={selected?.type === "figure" ? selected : undefined} alternate={alternate} overlay={overlay}/>
            <a className="action" href={"#" + readingPath(data.id, section.id)}>
              回到小节 <ChevronRight size={16} />
            </a>
            <button className="bookmark" aria-pressed={marked} onClick={()=>mark(!marked)}>
              <Bookmark size={17} fill={marked?"currentColor":"none"}/>{marked?"移出错题":"加入错题"}
            </button>
            </div>
          </div>
        ) : (
          <div className="reading-desk">
            <ReadingMap focus={focus} toggle={() => setFocus(value => !value)}/>
            <div className="lesson-pages" ref={pages}>
            <Blocks items={section.blocks} afterFirstEquation={experiment?.afterFirstEquation} />
            {section.learning && (
              <>
                <section className="lesson-recap" aria-label="本节小结">
                  <h2>本节小结</h2>
                  <ul>{section.learning.summary.map(line => <li key={line}><span><InlineMath text={line} /></span></li>)}</ul>
                </section>
                <LessonCheck path={mistakeKey} check={section.learning.check} answer={correct=>mark(!correct)} />
                {marked && <p className="flagged">已记入本机错题，答对后自动移出。</p>}
              </>
            )}
            <ReadingSelection key={key} pages={pages} noteKey={key} progress={progress} update={update}/>
            <LessonNotes noteKey={key} progress={progress} update={update}/>
            {questions.length > 0 && (
              <div className="related">
                <h2>配套练习</h2>
                {questions.map((q) => (
                  <a
                    className="entry"
                    href={"#" + exercisePath(data.id, q.id)}
                    key={q.id}
                  >
                    习题 {q.number}
                    <ChevronRight size={18} />
                  </a>
                ))}
              </div>
            )}
            <button
              className="action"
              aria-pressed={!!progress.completed[key]}
              onClick={() =>
                update({ type: "completed", key, checked: !progress.completed[key] })
              }
            >
              <Check size={16} />
              {progress.completed[key] ? "已学完" : "标记本节已学完"}
            </button>
            {data.review && section.id === data.sections.at(-1)?.id && (
              <a href={"#review/" + data.id} className="lesson-review-link">进入章末复习 <ChevronRight size={17}/></a>
            )}
            <nav className="adjacent">
              {sections[pos - 1] && (
                <a href={"#" + sections[pos - 1].path}>
                  <span className="prev-label"><ChevronLeft size={16}/>上一节</span>{sections[pos - 1].title}
                </a>
              )}
              {sections[pos + 1] && (
                <a href={"#" + sections[pos + 1].path}>
                  <span className="next-label">下一节<ChevronRight size={16}/></span>{sections[pos + 1].title}
                </a>
              )}
            </nav>
            </div>
          </div>
        )}
      </article>
    </main>
  );
}
